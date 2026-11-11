import datetime
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from django.utils import timezone
from api.models import UserProfile, Zone, Table, Category, MenuItem, RestaurantMeta, Reservation, Order


class Command(BaseCommand):
    help = "Seed TableOS with initial setup data (users, menu, layout, active operations). Safe to re-run."

    def handle(self, *args, **kwargs):
        for username, role, password, pin in [
            ("admin", "manager", "admin1234", "1234"),
            ("manager", "manager", "mgr5678", "5678"),
            ("waiter", "waiter", "wait0000", "0000"),
            ("kitchen", "waiter", "kitch999", "9999"),
        ]:
            user, created = User.objects.get_or_create(username=username)
            needs_save = created
            if created:
                user.set_password(password)
            if username == "admin" and not (user.is_staff and user.is_superuser):
                user.is_staff = True
                user.is_superuser = True
                needs_save = True
            if needs_save:
                user.save()
            profile, _ = UserProfile.objects.get_or_create(user=user, defaults={"role": role, "pin": pin})
            if profile.role != role or profile.pin != pin:
                profile.role = role
                profile.pin = pin
                profile.save(update_fields=["role", "pin"])

        # Use pk=1 so re-runs never create a second row regardless of the restaurant name.
        meta, _ = RestaurantMeta.objects.get_or_create(
            pk=1,
            defaults={
                "restaurant_name": "TableOS",
                "currency": "₱",
                "open_time": "10:00",
                "close_time": "23:00",
                "slot_duration": 90,
                "timezone": "Asia/Manila",
            },
        )
        RestaurantMeta.objects.exclude(pk=1).delete()

        # Ensure zones have spacious, non-overlapping coordinates across wide screens
        indoor, _ = Zone.objects.update_or_create(
            label="Indoor",
            defaults={"color": "#1D3A5F", "x": 60, "y": 60, "width": 490, "height": 440},
        )
        outdoor, _ = Zone.objects.update_or_create(
            label="Outdoor (Terrace)",
            defaults={"color": "#1D3A2A", "x": 580, "y": 60, "width": 340, "height": 200},
        )
        cottage_zone, _ = Zone.objects.update_or_create(
            label="Cottage Area",
            defaults={"color": "#3A2A1D", "x": 580, "y": 280, "width": 340, "height": 220},
        )

        tables_data = [
            ("T1", "round4", 110, 110, 4, indoor),
            ("T2", "round4", 250, 110, 4, indoor),
            ("T3", "rect4", 390, 110, 4, indoor),
            ("T4", "rect4", 110, 230, 4, indoor),
            ("T5", "rect8", 260, 230, 8, indoor),
            ("T6", "banquet12", 130, 360, 12, indoor),
            ("T7", "round2", 710, 110, 2, outdoor),
            ("T8", "cottage", 630, 310, 8, cottage_zone),
        ]
        for label, ttype, x, y, cap, zone in tables_data:
            Table.objects.update_or_create(
                label=label,
                defaults={"type": ttype, "x": x, "y": y, "capacity": cap, "zone": zone},
            )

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
        for i, (cat_name, items) in enumerate(menu.items()):
            cat, _ = Category.objects.get_or_create(name=cat_name, defaults={"order": i})
            for name, price, tags in items:
                MenuItem.objects.get_or_create(
                    name=name,
                    defaults={"category": cat, "price": price * 100, "tags": tags},
                )

        # Seed realistic active reservations and kitchen orders for today
        today = timezone.localdate()
        admin_user = User.objects.filter(username="admin").first()

        t1 = Table.objects.get(label="T1")
        t2 = Table.objects.get(label="T2")
        t3 = Table.objects.get(label="T3")
        t4 = Table.objects.get(label="T4")
        t5 = Table.objects.get(label="T5")
        t6 = Table.objects.get(label="T6")
        t7 = Table.objects.get(label="T7")
        t8 = Table.objects.get(label="T8")

        # Table T4: Seated Walk-in Guest
        res_t4, _ = Reservation.objects.update_or_create(
            guest_name="Walk-in Guest",
            date=today,
            defaults={
                "guest_phone": "0917-555-0192",
                "party_size": 3,
                "start_time": "12:00",
                "end_time": "14:00",
                "status": "seated",
                "special_requests": "High chair requested",
                "created_by": admin_user,
            },
        )
        res_t4.tables.set([t4])
        t4.status = "occupied"
        t4.save()

        # Table T2: Seated Guest with nut allergy
        res_t2, _ = Reservation.objects.update_or_create(
            guest_name="Ramon Bautista",
            date=today,
            defaults={
                "guest_phone": "0918-777-4432",
                "party_size": 2,
                "start_time": "12:30",
                "end_time": "14:00",
                "status": "seated",
                "allergies": ["nuts"],
                "created_by": admin_user,
            },
        )
        res_t2.tables.set([t2])
        t2.status = "occupied"
        t2.save()

        # Table T5: Upcoming dinner party
        res_t5, _ = Reservation.objects.update_or_create(
            guest_name="Elena Santos",
            date=today,
            defaults={
                "guest_phone": "0920-333-8811",
                "party_size": 6,
                "start_time": "18:30",
                "end_time": "20:00",
                "status": "upcoming",
                "special_requests": "Window area, anniversary celebration",
                "created_by": admin_user,
            },
        )
        res_t5.tables.set([t5])
        t5.status = "reserved"
        t5.save()

        # Table T7: Upcoming outdoor table
        res_t7, _ = Reservation.objects.update_or_create(
            guest_name="Marco Valenzuela",
            date=today,
            defaults={
                "guest_phone": "0919-444-2200",
                "party_size": 2,
                "start_time": "19:00",
                "end_time": "20:30",
                "status": "upcoming",
                "created_by": admin_user,
            },
        )
        res_t7.tables.set([t7])
        t7.status = "reserved"
        t7.save()

        # Tables T1, T3, T6, T8 available
        for t in [t1, t3, t6, t8]:
            if t.status not in ["occupied", "reserved"]:
                t.status = "available"
                t.save()

        # Kitchen Orders
        sinigang = MenuItem.objects.filter(name="Sinigang na Baboy").first()
        lumpia = MenuItem.objects.filter(name="Lumpia Shanghai").first()
        iced_tea = MenuItem.objects.filter(name="Iced Tea").first()
        crispy_pata = MenuItem.objects.filter(name="Crispy Pata").first()
        calamansi = MenuItem.objects.filter(name="Calamansi Juice").first()

        Order.objects.update_or_create(
            table=t4,
            reservation=res_t4,
            defaults={
                "status": "preparing",
                "sent_at": timezone.now() - datetime.timedelta(minutes=14),
                "items": [
                    {"menuItemId": sinigang.id if sinigang else 1, "name": "Sinigang na Baboy", "price": 38000, "qty": 1, "notes": "Mild sour"},
                    {"menuItemId": lumpia.id if lumpia else 2, "name": "Lumpia Shanghai", "price": 18000, "qty": 2, "notes": ""},
                    {"menuItemId": iced_tea.id if iced_tea else 3, "name": "Iced Tea", "price": 5500, "qty": 3, "notes": "Less ice"},
                ],
                "total": 85000,
            },
        )

        Order.objects.update_or_create(
            table=t2,
            reservation=res_t2,
            defaults={
                "status": "sent",
                "sent_at": timezone.now() - datetime.timedelta(minutes=5),
                "allergy_alert": True,
                "items": [
                    {"menuItemId": crispy_pata.id if crispy_pata else 4, "name": "Crispy Pata", "price": 68000, "qty": 1, "notes": "Extra crispy, severe nut allergy"},
                    {"menuItemId": calamansi.id if calamansi else 5, "name": "Calamansi Juice", "price": 6500, "qty": 2, "notes": ""},
                ],
                "total": 81000,
            },
        )

        self.stdout.write(self.style.SUCCESS("Setup data seeded successfully with live operational data."))
