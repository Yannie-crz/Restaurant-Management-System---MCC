from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import UserProfile, Zone, Table, Category, MenuItem, Reservation, Order, RestaurantMeta
import datetime


class Command(BaseCommand):
    help = "Seed TableOS with demo data"

    def handle(self, *args, **kwargs):
        for username, role, password, pin in [
            ("admin", "manager", "admin1234", "1234"),
            ("manager", "manager", "mgr5678", "5678"),
            ("waiter", "waiter", "wait0000", "0000"),
            ("kitchen", "waiter", "kitch999", "9999"),
        ]:
            user, created = User.objects.get_or_create(username=username)
            if created:
                user.set_password(password)
                user.save()
            profile, _ = UserProfile.objects.get_or_create(user=user, defaults={"role": role, "pin": pin})
            if profile.role != role or profile.pin != pin:
                profile.role = role
                profile.pin = pin
                profile.save(update_fields=["role", "pin"])

        RestaurantMeta.objects.get_or_create(
            restaurant_name="TableOS Demo",
            defaults={
                "currency": "₱",
                "open_time": "10:00",
                "close_time": "23:00",
                "slot_duration": 90,
                "timezone": "Asia/Manila",
            },
        )

        indoor, _ = Zone.objects.get_or_create(
            label="Indoor", defaults={"color": "#1D3A5F", "x": 80, "y": 80, "width": 400, "height": 380}
        )
        outdoor, _ = Zone.objects.get_or_create(
            label="Outdoor (Terrace)", defaults={"color": "#1D3A2A", "x": 460, "y": 80, "width": 180, "height": 200}
        )
        cottage_zone, _ = Zone.objects.get_or_create(
            label="Cottage Area", defaults={"color": "#3A2A1D", "x": 460, "y": 300, "width": 200, "height": 220}
        )

        tables_data = [
            ("T1", "round4", 120, 100, 4, "available", indoor),
            ("T2", "round4", 240, 100, 4, "reserved", indoor),
            ("T3", "rect4", 380, 100, 4, "occupied", indoor),
            ("T4", "rect4", 120, 240, 4, "available", indoor),
            ("T5", "rect8", 280, 220, 8, "available", indoor),
            ("T6", "banquet12", 100, 380, 12, "available", indoor),
            ("T7", "round2", 480, 200, 2, "available", outdoor),
            ("T8", "cottage", 500, 340, 8, "reserved", cottage_zone),
        ]
        tables = {}
        for label, ttype, x, y, cap, stat, zone in tables_data:
            t, _ = Table.objects.get_or_create(
                label=label,
                defaults={"type": ttype, "x": x, "y": y, "capacity": cap, "status": stat, "zone": zone},
            )
            tables[label] = t

        menu = {
            "Starters": [
                ("Lumpia Shanghai", 180, []),
                ("Kare-kare Bites", 220, ["nuts"]),
                ("Sinigang Soup", 160, []),
            ],
            "Mains": [
                ("Crispy Pata", 680, []),
                ("Lechon Kawali", 450, []),
                ("Sinigang na Baboy", 380, []),
                ("Kare-kare", 520, ["nuts"]),
                ("Chicken Adobo", 320, []),
            ],
            "Seafood": [
                ("Grilled Tanigue", 480, ["shellfish"]),
                ("Sugpo sa Gata", 580, ["shellfish", "dairy"]),
                ("Pinangat", 360, ["shellfish"]),
            ],
            "Desserts": [
                ("Halo-halo", 180, ["dairy"]),
                ("Leche Flan", 120, ["dairy"]),
                ("Buko Pandan", 140, ["dairy"]),
            ],
            "Drinks": [
                ("San Miguel Beer", 85, []),
                ("Calamansi Juice", 65, []),
                ("Iced Tea", 55, []),
                ("Bottled Water", 45, []),
            ],
        }
        menu_items = {}
        for i, (cat_name, items) in enumerate(menu.items()):
            cat, _ = Category.objects.get_or_create(name=cat_name, defaults={"order": i})
            for name, price, tags in items:
                item, _ = MenuItem.objects.get_or_create(
                    name=name,
                    defaults={"category": cat, "price": price * 100, "tags": tags},
                )
                menu_items[name] = item

        today = datetime.date.today()
        waiter_user = User.objects.get(username="waiter")

        res1, _ = Reservation.objects.get_or_create(
            guest_name="Santos, Maria",
            date=today,
            defaults={
                "guest_phone": "",
                "party_size": 3,
                "start_time": "19:00",
                "end_time": "20:30",
                "status": "upcoming",
                "allergies": ["shellfish"],
                "created_by": waiter_user,
            },
        )
        res1.tables.set([tables["T2"]])

        res2, _ = Reservation.objects.get_or_create(
            guest_name="Cruz, Roberto",
            date=today,
            defaults={
                "guest_phone": "",
                "party_size": 6,
                "start_time": "20:00",
                "end_time": "21:30",
                "status": "upcoming",
                "allergies": [],
                "add_ons": ["Birthday", "Cake"],
                "created_by": waiter_user,
            },
        )
        res2.tables.set([tables["T8"]])

        res3, _ = Reservation.objects.get_or_create(
            guest_name="Reyes, Ana",
            date=today,
            defaults={
                "guest_phone": "",
                "party_size": 2,
                "start_time": "18:00",
                "end_time": "19:30",
                "status": "seated",
                "created_by": waiter_user,
            },
        )
        res3.tables.set([tables["T3"]])

        if not Order.objects.filter(table=tables["T3"]).exists():
            sinigang = menu_items["Sinigang na Baboy"]
            adobo = menu_items["Chicken Adobo"]
            juice = menu_items["Calamansi Juice"]
            Order.objects.create(
                table=tables["T3"],
                reservation=res3,
                status="sent",
                items=[
                    {"menuItemId": sinigang.id, "quantity": 1, "notes": "extra soup please", "priceAtOrder": sinigang.price},
                    {"menuItemId": adobo.id, "quantity": 2, "notes": "", "priceAtOrder": adobo.price},
                    {"menuItemId": juice.id, "quantity": 2, "notes": "", "priceAtOrder": juice.price},
                ],
                total=sinigang.price + adobo.price * 2 + juice.price * 2,
                snapshot_prices={
                    str(sinigang.id): sinigang.price,
                    str(adobo.id): adobo.price,
                    str(juice.id): juice.price,
                },
            )

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully."))
