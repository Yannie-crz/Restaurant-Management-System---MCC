from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import UserProfile, Zone, Table, Category, MenuItem, RestaurantMeta, Reservation, Order


class Command(BaseCommand):
    help = "Seed TableOS with initial setup data (users, menu, layout). Safe to re-run."

    def handle(self, *args, **kwargs):
        # Remove legacy hardcoded demo reservations and their orders.
        DEMO_NAMES = ["Santos, Maria", "Cruz, Roberto", "Reyes, Ana"]
        demo_qs = Reservation.objects.filter(guest_name__in=DEMO_NAMES)
        if demo_qs.exists():
            Table.objects.filter(
                reservations__in=demo_qs,
                status__in=["reserved", "occupied"],
            ).update(status="available")
            Order.objects.filter(reservation__in=demo_qs).delete()
            deleted, _ = demo_qs.delete()
            self.stdout.write(f"  Removed {deleted} legacy demo reservation(s).")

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
            # Ensure the admin account can always access Django admin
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
        RestaurantMeta.objects.get_or_create(
            pk=1,
            defaults={
                "restaurant_name": "MCC Restaurant",
                "currency": "₱",
                "open_time": "10:00",
                "close_time": "23:00",
                "slot_duration": 90,
                "timezone": "Asia/Manila",
            },
        )
        # Remove any duplicate rows created by the old lookup-by-name approach.
        RestaurantMeta.objects.exclude(pk=1).delete()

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
            ("T1", "round4", 120, 100, 4, indoor),
            ("T2", "round4", 240, 100, 4, indoor),
            ("T3", "rect4", 380, 100, 4, indoor),
            ("T4", "rect4", 120, 240, 4, indoor),
            ("T5", "rect8", 280, 220, 8, indoor),
            ("T6", "banquet12", 100, 380, 12, indoor),
            ("T7", "round2", 480, 200, 2, outdoor),
            ("T8", "cottage", 500, 340, 8, cottage_zone),
        ]
        for label, ttype, x, y, cap, zone in tables_data:
            Table.objects.get_or_create(
                label=label,
                defaults={"type": ttype, "x": x, "y": y, "capacity": cap, "status": "available", "zone": zone},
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

        self.stdout.write(self.style.SUCCESS("Setup data seeded successfully."))
