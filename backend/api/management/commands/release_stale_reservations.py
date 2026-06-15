"""
Management command: release_stale_reservations

- upcoming reservations 30+ min past end_time → no-show, tables freed
- seated reservations 30+ min past end_time   → completed, tables freed

Run on a schedule (every 15 min via Render Cron Job):
  python manage.py release_stale_reservations
"""

from datetime import datetime, timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from api.models import Reservation


class Command(BaseCommand):
    help = "Auto-release overdue upcoming and seated reservations"

    def add_arguments(self, parser):
        parser.add_argument(
            "--grace",
            type=int,
            default=30,
            help="Minutes past end_time before a reservation is auto-released (default: 30)",
        )

    def handle(self, *args, **options):
        grace = timedelta(minutes=options["grace"])
        now = timezone.now()
        tz = timezone.get_current_timezone()

        stale = (
            Reservation.objects.filter(
                status__in=["upcoming", "seated"],
                date__lte=now.date(),
            )
            .prefetch_related("tables")
        )

        released = 0
        for res in stale:
            try:
                end_dt = timezone.make_aware(
                    datetime.combine(res.date, res.end_time), tz
                )
            except Exception:
                continue
            if now <= end_dt + grace:
                continue

            if res.status == "upcoming":
                res.status = "no-show"
                label = "no-show"
            else:
                res.status = "completed"
                label = "completed"

            res.save(update_fields=["status"])
            res.tables.filter(status__in=["reserved", "occupied"]).update(status="available")
            released += 1
            self.stdout.write(
                f"  {label}: #{res.id} {res.guest_name} ({res.date} {res.start_time}–{res.end_time})"
            )

        self.stdout.write(
            self.style.SUCCESS(f"Done — {released} reservation(s) auto-released.")
        )
