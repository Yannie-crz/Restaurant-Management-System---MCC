from rest_framework import serializers
from django.contrib.auth.models import User
from .models import (
    UserProfile,
    RestaurantMeta,
    Zone,
    Table,
    Category,
    MenuItem,
    Reservation,
    Order,
)


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ["role"]


class RestaurantMetaSerializer(serializers.ModelSerializer):
    class Meta:
        model = RestaurantMeta
        fields = "__all__"


class ZoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = Zone
        fields = "__all__"


class TableSerializer(serializers.ModelSerializer):
    zone_id = serializers.PrimaryKeyRelatedField(source="zone", queryset=Zone.objects.all(), allow_null=True)

    class Meta:
        model = Table
        fields = [
            "id",
            "label",
            "type",
            "x",
            "y",
            "rotation",
            "capacity",
            "status",
            "group_id",
            "zone_id",
            "notes",
        ]


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "icon", "visible", "order"]


class MenuItemSerializer(serializers.ModelSerializer):
    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative")
        return value

    class Meta:
        model = MenuItem
        fields = [
            "id",
            "category",
            "name",
            "description",
            "price",
            "tags",
            "available",
            "image_url",
        ]


class ReservationSerializer(serializers.ModelSerializer):
    table_ids = serializers.PrimaryKeyRelatedField(source="tables", many=True, queryset=Table.objects.all())

    class Meta:
        model = Reservation
        fields = [
            "id",
            "guest_name",
            "guest_phone",
            "party_size",
            "table_ids",
            "date",
            "start_time",
            "end_time",
            "status",
            "special_requests",
            "allergies",
            "add_ons",
            "cancel_reason",
            "deposit_amount",
            "payment_status",
            "payment_method",
            "payment_reference",
            "paid_at",
            "created_at",
        ]
        read_only_fields = ["created_at", "paid_at"]

    def validate_party_size(self, value):
        if value < 1 or value > 999:
            raise serializers.ValidationError("Party size must be between 1 and 999")
        return value

    def validate(self, data):
        # On partial PATCH fall back to existing instance values so conflict checks
        # still run even when only one field (e.g. party_size) is being changed.
        if self.instance and self.partial:
            table_objs = data.get("tables", list(self.instance.tables.all()))
            date = data.get("date", self.instance.date)
            start_time = data.get("start_time", self.instance.start_time)
            end_time = data.get("end_time", self.instance.end_time)
        else:
            table_objs = data.get("tables", [])
            date = data.get("date")
            start_time = data.get("start_time")
            end_time = data.get("end_time")

        table_ids = [t.id for t in table_objs]
        exclude_id = self.instance.id if self.instance else None

        if not self.instance and not self.partial and not table_ids:
            raise serializers.ValidationError("At least one table must be selected.")

        if start_time and end_time and end_time <= start_time:
            raise serializers.ValidationError("End time must be after start time.")

        if not table_ids or not date or not start_time or not end_time:
            return data

        conflicts = (
            Reservation.objects.filter(
                tables__id__in=table_ids,
                date=date,
                status__in=["upcoming", "seated"],
            )
            .exclude(id=exclude_id)
            .filter(start_time__lt=end_time, end_time__gt=start_time)
            .distinct()
        )

        if conflicts.exists():
            conflict = conflicts.first()
            raise serializers.ValidationError(
                f"Conflict with reservation #{conflict.id} for {conflict.guest_name} "
                f"({conflict.start_time}–{conflict.end_time})"
            )
        return data


class OrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = [
            "id",
            "table",
            "reservation",
            "items",
            "status",
            "total",
            "allergy_alert",
            "snapshot_prices",
            "created_at",
            "sent_at",
            "served_at",
        ]
        read_only_fields = ["created_at", "sent_at", "served_at", "snapshot_prices"]
