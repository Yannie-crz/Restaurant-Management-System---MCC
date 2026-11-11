from django.utils import timezone
from rest_framework import viewsets, status, views
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
import csv
from django.http import HttpResponse
from rest_framework_simplejwt.tokens import RefreshToken
from django.db import transaction
from rest_framework.exceptions import ValidationError
from django.core.cache import cache


def _csv_safe(value):
    """Prevent CSV injection by prefixing formula-triggering characters."""
    if value is None:
        return ''
    s = str(value)
    if s and s[0] in ('=', '+', '-', '@', '|', '%'):
        return "'" + s
    return s

from .models import Zone, Table, Category, MenuItem, Reservation, Order, RestaurantMeta, UserProfile
from .serializers import (
    ZoneSerializer,
    TableSerializer,
    CategorySerializer,
    MenuItemSerializer,
    ReservationSerializer,
    OrderSerializer,
    RestaurantMetaSerializer,
)
from .permissions import IsManagerOrAbove, IsAdmin, IsWaiterOrAbove, role_group
from .throttles import ReservationCreateThrottle, OrderCreateThrottle


class PINLoginView(views.APIView):
    permission_classes = [AllowAny]
    
    def post(self, request):
        pin = request.data.get("pin", "").strip()
        if not pin:
            return Response(
                {"detail": "Invalid PIN"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Rate-limit failed attempts by PIN (prevents brute-force)
        cache_key = f"pin_fail:{pin}"
        attempts = cache.get(cache_key, 0)
        if attempts >= 5:
            return Response(
                {"detail": "Too many failed attempts. Try again in 5 minutes."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        try:
            profile = UserProfile.objects.select_related("user").get(pin=pin)
        except UserProfile.DoesNotExist:
            cache.set(cache_key, attempts + 1, timeout=300)
            return Response(
                {"detail": "Invalid PIN"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Check per-profile lockout (legacy / admin-set)
        if profile.locked_until and timezone.now() < profile.locked_until:
            cache.set(cache_key, attempts + 1, timeout=300)
            remaining = (profile.locked_until - timezone.now()).seconds
            return Response(
                {"detail": f"Account locked. Try again in {remaining} seconds"},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        # Reset on successful login
        cache.delete(cache_key)
        profile.failed_login_attempts = 0
        profile.locked_until = None
        profile.save()
        
        user = profile.user
        role_name = role_group(profile.role)
        
        refresh = RefreshToken.for_user(user)
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": {
                "id": user.id,
                "username": user.username,
                "role": role_name,
            }
        })


class HealthView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"status": "ok"})


class RestaurantMetaViewSet(viewsets.ModelViewSet):
    queryset = RestaurantMeta.objects.all()
    serializer_class = RestaurantMetaSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsAdmin()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        if RestaurantMeta.objects.exists():
            raise ValidationError("Restaurant settings already exist. Use PATCH to update.")
        serializer.save()

    def perform_destroy(self, instance):
        raise ValidationError("Restaurant settings cannot be deleted. Use PATCH to update.")


class ZoneViewSet(viewsets.ModelViewSet):
    queryset = Zone.objects.all()
    serializer_class = ZoneSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsManagerOrAbove()]
        return [IsAuthenticated()]


class TableViewSet(viewsets.ModelViewSet):
    queryset = Table.objects.select_related("zone").all()
    serializer_class = TableSerializer

    def get_permissions(self):
        if self.action == "destroy":
            return [IsAdmin()]
        if self.action in ["create", "update", "partial_update"]:
            return [IsManagerOrAbove()]
        return [IsAuthenticated()]

    def perform_destroy(self, instance):
        # Check for active orders
        active_orders = Order.objects.filter(
            table=instance,
            status__in=['open', 'sent', 'preparing', 'ready']
        )
        # Check for active reservations
        active_reservations = instance.reservations.filter(status__in=['upcoming', 'seated'])
        
        if active_orders.exists():
            raise ValidationError("Cannot delete table with active orders")
        if active_reservations.exists():
            raise ValidationError("Cannot delete table with active reservations")
        
        instance.delete()

    @action(detail=True, methods=["post"], permission_classes=[IsManagerOrAbove])
    def clear(self, request, pk=None):
        table = self.get_object()
        Order.objects.filter(table=table, status__in=["open", "sent", "preparing", "ready"]).update(
            status="closed", served_at=timezone.now()
        )
        Reservation.objects.filter(tables=table, status="seated").update(status="completed")
        table.status = "available"
        table.save()
        return Response({"status": "cleared"})


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsManagerOrAbove()]
        return [IsAuthenticated()]


class MenuItemViewSet(viewsets.ModelViewSet):
    queryset = MenuItem.objects.select_related("category").all()
    serializer_class = MenuItemSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update"]:
            return [IsManagerOrAbove()]
        if self.action == "destroy":
            return [IsAdmin()]
        return [IsAuthenticated()]


class ReservationViewSet(viewsets.ModelViewSet):
    queryset = Reservation.objects.prefetch_related("tables").all()
    serializer_class = ReservationSerializer

    def get_throttles(self):
        if self.action == "create":
            return [ReservationCreateThrottle()]
        return super().get_throttles()

    def get_permissions(self):
        if self.action in ["destroy", "cancel"]:
            return [IsManagerOrAbove()]
        if self.action in ["create", "update", "partial_update", "seat", "no_show", "pay"]:
            return [IsWaiterOrAbove()]
        return [IsAuthenticated()]

    def perform_update(self, serializer):
        new_status = serializer.validated_data.get("status")
        # Prevent status=cancelled via PATCH — use the cancel action instead
        if new_status == "cancelled":
            raise ValidationError("Use the /cancel/ action to cancel a reservation.")
        # Prevent waiters from changing status directly (use /seat/ or /no_show/ actions)
        if new_status is not None and not IsManagerOrAbove().has_permission(self.request, self):
            raise ValidationError("Only managers can change reservation status via PATCH.")
        serializer.save()

    def get_queryset(self):
        qs = super().get_queryset()
        date = self.request.query_params.get("date")
        status_filter = self.request.query_params.get("status")
        table_id = self.request.query_params.get("table")
        if date:
            qs = qs.filter(date=date)
        if status_filter:
            qs = qs.filter(status=status_filter)
        if table_id:
            qs = qs.filter(tables__id=table_id)
        return qs

    def perform_create(self, serializer):
        req_status = serializer.validated_data.get('status', 'upcoming')
        if req_status not in ('upcoming', 'seated'):
            raise ValidationError("Reservations can only be created with status 'upcoming' or 'seated'.")
        serializer.save(created_by=self.request.user)

    @transaction.atomic
    @action(detail=True, methods=["post"])
    def seat(self, request, pk=None):
        reservation = self.get_object()
        if reservation.status != "upcoming":
            return Response(
                {"error": f"Only upcoming reservations can be seated. Current status: {reservation.status}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reservation.status = "seated"
        reservation.save()
        reservation.tables.update(status="occupied")
        return Response(ReservationSerializer(reservation).data)

    @transaction.atomic
    @action(detail=True, methods=["post"])
    def no_show(self, request, pk=None):
        reservation = self.get_object()
        if reservation.status != "upcoming":
            return Response(
                {"error": f"Only upcoming reservations can be marked no-show. Current status: {reservation.status}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reservation.status = "no-show"
        reservation.save()
        reservation.tables.update(status="available")
        return Response(ReservationSerializer(reservation).data)

    @transaction.atomic
    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        reservation = self.get_object()
        if reservation.status not in ["upcoming", "seated"]:
            return Response(
                {"error": f"Cannot cancel reservation with status: {reservation.status}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        cancel_reason = request.data.get("cancel_reason", "other")
        if cancel_reason not in ["guest_called", "staff_error", "other"]:
            cancel_reason = "other"
        reservation.status = "cancelled"
        reservation.cancel_reason = cancel_reason
        reservation.save()
        reservation.tables.filter(status__in=["reserved", "occupied"]).update(status="available")
        return Response(ReservationSerializer(reservation).data)

    @transaction.atomic
    @action(detail=True, methods=["post"])
    def pay(self, request, pk=None):
        reservation = self.get_object()
        amount = request.data.get("deposit_amount") or request.data.get("amount") or reservation.deposit_amount or 200
        method = request.data.get("payment_method", "gcash")
        ref = request.data.get("payment_reference") or f"PAY-{timezone.now().strftime('%Y%m%d%H%M%S')}"

        try:
            deposit_val = int(amount)
        except (ValueError, TypeError):
            deposit_val = 200

        reservation.deposit_amount = deposit_val
        reservation.payment_status = "paid"
        reservation.payment_method = method
        reservation.payment_reference = ref
        reservation.paid_at = timezone.now()
        reservation.save()
        return Response(ReservationSerializer(reservation).data)

    @action(detail=False, methods=["get"], permission_classes=[IsManagerOrAbove])
    def export_csv(self, request):
        start = request.query_params.get("start")
        end = request.query_params.get("end")
        qs = self.get_queryset()
        if start:
            qs = qs.filter(date__gte=start)
        if end:
            qs = qs.filter(date__lte=end)

        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="reservations.csv"'
        writer = csv.writer(response)
        writer.writerow(
            ["ID", "Guest", "Phone", "Party", "Tables", "Date", "Start", "End", "Status", "Allergies", "Notes"]
        )
        for r in qs:
            allergies_str = '; '.join(r.allergies) if r.allergies else ''
            special_requests = (r.special_requests or '').replace('\n', ' ')
            writer.writerow(
                [
                    r.id,
                    _csv_safe(r.guest_name),
                    _csv_safe(r.guest_phone),
                    r.party_size,
                    _csv_safe(",".join(t.label for t in r.tables.all())),
                    r.date,
                    r.start_time,
                    r.end_time,
                    r.status,
                    _csv_safe(allergies_str),
                    _csv_safe(special_requests),
                ]
            )
        return response


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.select_related("table", "reservation").all()
    serializer_class = OrderSerializer

    def get_throttles(self):
        if self.action == "create":
            return [OrderCreateThrottle()]
        return super().get_throttles()

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "send_to_kitchen", "advance_status"]:
            return [IsWaiterOrAbove()]
        if self.action == "destroy":
            return [IsManagerOrAbove()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        table = serializer.validated_data.get("table")
        if table and Order.objects.filter(
            table=table, status__in=["open", "sent", "preparing", "ready"]
        ).exists():
            raise ValidationError("This table already has an active order. Close the existing order first.")
        serializer.save()

    def get_queryset(self):
        qs = super().get_queryset()
        status_filter = self.request.query_params.get("status")
        if status_filter:
            statuses = [s.strip() for s in status_filter.split(",") if s.strip()]
            qs = qs.filter(status__in=statuses)
        return qs

    @action(detail=True, methods=["post"])
    def send_to_kitchen(self, request, pk=None):
        order = self.get_object()
        if order.status != "open":
            return Response(
                {"error": "Only open orders can be sent to kitchen."}, status=status.HTTP_400_BAD_REQUEST
            )
        if not order.items:
            return Response(
                {"error": "Cannot send an empty order to the kitchen."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        item_ids = [i.get("menuItemId") for i in order.items if i.get("menuItemId") is not None]
        menu_items = MenuItem.objects.filter(id__in=item_ids, available=True)
        menu_item_map = {str(m.id): m.price for m in menu_items}
        unavailable = [str(i) for i in item_ids if str(i) not in menu_item_map]
        if unavailable:
            return Response(
                {"error": f"Some items are no longer available: {', '.join(unavailable)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.snapshot_prices = menu_item_map
        order.status = "sent"
        order.sent_at = timezone.now()
        order.save()
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def advance_status(self, request, pk=None):
        order = self.get_object()
        transitions = {
            "sent": "preparing",
            "preparing": "ready",
            "ready": "served",
            "served": "closed",
        }
        next_status = transitions.get(order.status)
        if not next_status:
            return Response(
                {"error": f"Cannot advance from status: {order.status}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if next_status == "served":
            order.served_at = timezone.now()
        order.status = next_status
        order.save()
        return Response(OrderSerializer(order).data)


class LogoutView(views.APIView):
    """Blacklists the provided refresh token to invalidate the session."""
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_str = request.data.get("refresh", "")
        if refresh_str:
            try:
                token = RefreshToken(refresh_str)
                token.blacklist()
            except Exception:
                pass
        return Response(status=status.HTTP_204_NO_CONTENT)
