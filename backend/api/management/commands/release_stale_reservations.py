"""
Management command: release_stale_reservations

Marks overdue 'upcoming' reservations as 'no-show' and frees their tables.
Run this on a schedule (e.g. every 15 minutes via Render Cron Job):

  python manage.py release_stale_reservations

or with a custom grace period in minutes:

  python manage.py release_stale_reservations --grace 20
"""

from datetime import datetime, timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from api.models import Reservation


class Command(BaseCommand):
    help = "Mark overdue upcoming reservations as no-show and free their tables"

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

        stale = (
            Reservation.objects.filter(status="upcoming", date__lte=now.date())
            .prefetch_related("tables")
        )

        released = 0
        for res in stale:
            try:
                end_dt = timezone.make_aware(
                    datetime.combine(res.date, res.end_time),
                    timezone.get_current_timezone(),
                )
            except Exception:
                # Ambiguous or non-existent time during DST transition — skip and retry next cycle
                continue
            if now > end_dt + grace:
                res.status = "no-show"
                res.save(update_fields=["status"])
                res.tables.filter(status__in=["reserved", "occupied"]).update(status="available")
                released += 1
                self.stdout.write(
                    f"  Released: #{res.id} {res.guest_name} ({res.date} {res.start_time}–{res.end_time})"
                )

        self.stdout.write(
            self.style.SUCCESS(f"Done — {released} stale reservation(s) released.")
        )
