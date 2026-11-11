from datetime import date, time
from django.test import TestCase, Client
from django.contrib.auth.models import User
from api.models import UserProfile, Zone, Table, Category, MenuItem, Reservation, Order, RestaurantMeta


class PINLoginTests(TestCase):
    def setUp(self):
        self.client = Client(HTTP_HOST="localhost")
        self.user = User.objects.create_user(username="manager_test", password="password123")
        self.profile = UserProfile.objects.create(user=self.user, role="manager", pin="5678")

    def test_successful_login(self):
        res = self.client.post("/api/auth/login/", {"pin": "5678"}, content_type="application/json")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("access", data)
        self.assertIn("refresh", data)
        self.assertEqual(data["user"]["role"], "manager")

    def test_invalid_pin(self):
        res = self.client.post("/api/auth/login/", {"pin": "99999"}, content_type="application/json")
        self.assertEqual(res.status_code, 401)

    def test_empty_pin(self):
        res = self.client.post("/api/auth/login/", {"pin": ""}, content_type="application/json")
        self.assertEqual(res.status_code, 401)


class ReservationAndTableTests(TestCase):
    def setUp(self):
        self.client = Client(HTTP_HOST="localhost")
        self.user = User.objects.create_user(username="admin_test", password="password123")
        self.profile = UserProfile.objects.create(user=self.user, role="manager", pin="1234")
        login_res = self.client.post("/api/auth/login/", {"pin": "1234"}, content_type="application/json")
        self.token = login_res.json()["access"]
        self.auth_headers = {"HTTP_AUTHORIZATION": f"Bearer {self.token}"}

        self.zone = Zone.objects.create(label="Main Dining", color="#1D3A5F")
        self.table = Table.objects.create(label="T1", type="round4", capacity=4, zone=self.zone, status="available")

    def test_list_tables(self):
        res = self.client.get("/api/tables/", **self.auth_headers)
        self.assertEqual(res.status_code, 200)
        self.assertGreaterEqual(len(res.json()), 1)

    def test_create_and_seat_reservation(self):
        # Create upcoming reservation
        res_data = {
            "guest_name": "John Doe",
            "guest_phone": "09123456789",
            "party_size": 2,
            "table_ids": [self.table.id],
            "date": "2026-12-01",
            "start_time": "18:00",
            "end_time": "19:30",
            "status": "upcoming",
        }
        create_res = self.client.post("/api/reservations/", res_data, content_type="application/json", **self.auth_headers)
        self.assertEqual(create_res.status_code, 201)
        res_id = create_res.json()["id"]

        # Seat the reservation
        seat_res = self.client.post(f"/api/reservations/{res_id}/seat/", {}, content_type="application/json", **self.auth_headers)
        self.assertEqual(seat_res.status_code, 200)
        self.table.refresh_from_db()
        self.assertEqual(self.table.status, "occupied")

    def test_reservation_online_payment(self):
        # Create upcoming reservation with unpaid deposit
        res_data = {
            "guest_name": "Payment Test Guest",
            "party_size": 2,
            "table_ids": [self.table.id],
            "date": "2026-12-02",
            "start_time": "19:00",
            "end_time": "20:30",
            "status": "upcoming",
            "deposit_amount": 250,
            "payment_status": "unpaid",
        }
        create_res = self.client.post("/api/reservations/", res_data, content_type="application/json", **self.auth_headers)
        self.assertEqual(create_res.status_code, 201)
        res_id = create_res.json()["id"]
        self.assertEqual(create_res.json()["payment_status"], "unpaid")

        # Process online deposit payment via GCash
        pay_res = self.client.post(
            f"/api/reservations/{res_id}/pay/",
            {"deposit_amount": 250, "payment_method": "gcash", "payment_reference": "GCASH-TEST123"},
            content_type="application/json",
            **self.auth_headers
        )
        self.assertEqual(pay_res.status_code, 200)
        paid_data = pay_res.json()
        self.assertEqual(paid_data["payment_status"], "paid")
        self.assertEqual(paid_data["payment_method"], "gcash")
        self.assertEqual(paid_data["payment_reference"], "GCASH-TEST123")
        self.assertIsNotNone(paid_data["paid_at"])

    def test_reservation_conflict_detection(self):
        # First reservation 18:00 to 19:30
        res1_data = {
            "guest_name": "First Guest",
            "party_size": 2,
            "table_ids": [self.table.id],
            "date": "2026-12-01",
            "start_time": "18:00",
            "end_time": "19:30",
            "status": "upcoming",
        }
        r1 = self.client.post("/api/reservations/", res1_data, content_type="application/json", **self.auth_headers)
        self.assertEqual(r1.status_code, 201)

        # Overlapping reservation on the same table: 19:00 to 20:30
        res2_data = {
            "guest_name": "Conflicting Guest",
            "party_size": 2,
            "table_ids": [self.table.id],
            "date": "2026-12-01",
            "start_time": "19:00",
            "end_time": "20:30",
            "status": "upcoming",
        }
        r2 = self.client.post("/api/reservations/", res2_data, content_type="application/json", **self.auth_headers)
        self.assertEqual(r2.status_code, 400)
        self.assertIn("Conflict", str(r2.json()))


class OrderWorkflowTests(TestCase):
    def setUp(self):
        self.client = Client(HTTP_HOST="localhost")
        self.user = User.objects.create_user(username="waiter_test", password="password123")
        self.profile = UserProfile.objects.create(user=self.user, role="waiter", pin="0000")
        login_res = self.client.post("/api/auth/login/", {"pin": "0000"}, content_type="application/json")
        self.token = login_res.json()["access"]
        self.auth_headers = {"HTTP_AUTHORIZATION": f"Bearer {self.token}"}

        self.table = Table.objects.create(label="T2", type="rect4", capacity=4, status="occupied")
        self.cat = Category.objects.create(name="Mains", order=1)
        self.item = MenuItem.objects.create(name="Adobo", price=32000, category=self.cat, available=True)

    def test_order_lifecycle(self):
        # 1. Create open order
        order_data = {
            "table": self.table.id,
            "items": [{"menuItemId": self.item.id, "quantity": 2, "priceAtOrder": 32000}],
            "total": 64000,
            "status": "open",
        }
        create_res = self.client.post("/api/orders/", order_data, content_type="application/json", **self.auth_headers)
        self.assertEqual(create_res.status_code, 201)
        order_id = create_res.json()["id"]

        # 2. Send to kitchen
        send_res = self.client.post(f"/api/orders/{order_id}/send_to_kitchen/", {}, content_type="application/json", **self.auth_headers)
        self.assertEqual(send_res.status_code, 200)
        self.assertEqual(send_res.json()["status"], "sent")

        # 3. Advance to preparing
        adv1 = self.client.post(f"/api/orders/{order_id}/advance_status/", {}, content_type="application/json", **self.auth_headers)
        self.assertEqual(adv1.status_code, 200)
        self.assertEqual(adv1.json()["status"], "preparing")

        # 4. Advance to ready
        adv2 = self.client.post(f"/api/orders/{order_id}/advance_status/", {}, content_type="application/json", **self.auth_headers)
        self.assertEqual(adv2.status_code, 200)
        self.assertEqual(adv2.json()["status"], "ready")

        # 5. Advance to served
        adv3 = self.client.post(f"/api/orders/{order_id}/advance_status/", {}, content_type="application/json", **self.auth_headers)
        self.assertEqual(adv3.status_code, 200)
        self.assertEqual(adv3.json()["status"], "served")

