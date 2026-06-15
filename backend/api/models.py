from django.db import models
from django.contrib.auth.models import User
from django.core.validators import RegexValidator


class UserProfile(models.Model):
    ROLES = [
        ("manager", "Admin/Manager"),
        ("waiter", "Waiter/Kitchen"),
    ]
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    pin = models.CharField(
        max_length=10,
        unique=True,
        null=True,
        blank=True,
        validators=[RegexValidator(r'^\d{4,6}$', 'PIN must be 4-6 digits')]
    )
    role = models.CharField(max_length=20, choices=ROLES)
    failed_login_attempts = models.IntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} ({self.role})"


class RestaurantMeta(models.Model):
    restaurant_name = models.CharField(max_length=120, default="MCC Restaurant")
    currency = models.CharField(max_length=5, default="₱")
    open_time = models.TimeField(default="10:00")
    close_time = models.TimeField(default="23:00")
    slot_duration = models.IntegerField(default=90)
    timezone = models.CharField(max_length=60, default="UTC")

    class Meta:
        verbose_name = "Restaurant settings"

    def __str__(self):
        return self.restaurant_name


class Zone(models.Model):
    label = models.CharField(max_length=80)
    color = models.CharField(max_length=7, default="#1D3A5F")
    x = models.IntegerField(default=80)
    y = models.IntegerField(default=80)
    width = models.IntegerField(default=300)
    height = models.IntegerField(default=200)

    def __str__(self):
        return self.label


class Table(models.Model):
    TABLE_TYPES = [
        ("round2", "Round (2)"),
        ("round4", "Round (4)"),
        ("rect4", "Rectangle (4)"),
        ("rect8", "Rectangle (8)"),
        ("banquet12", "Banquet (12)"),
        ("cottage", "Cottage"),
    ]
    STATUS_CHOICES = [
        ("available", "Available"),
        ("reserved", "Reserved"),
        ("occupied", "Occupied"),
        ("blocked", "Blocked"),
    ]
    label = models.CharField(max_length=20)
    type = models.CharField(max_length=20, choices=TABLE_TYPES)
    x = models.IntegerField(default=120)
    y = models.IntegerField(default=100)
    rotation = models.IntegerField(default=0)
    capacity = models.IntegerField(default=4)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="available")
    group_id = models.CharField(max_length=30, blank=True, null=True)
    zone = models.ForeignKey(Zone, null=True, blank=True, on_delete=models.SET_NULL)
    notes = models.TextField(blank=True)

    def __str__(self):
        return self.label


class Category(models.Model):
    name = models.CharField(max_length=80)
    icon = models.CharField(max_length=10, blank=True)
    visible = models.BooleanField(default=True)
    order = models.IntegerField(default=0)

    class Meta:
        ordering = ["order"]

    def __str__(self):
        return self.name


class MenuItem(models.Model):
    TAGS = [
        ("vegan", "Vegan"),
        ("gf", "Gluten-free"),
        ("spicy", "Spicy"),
        ("nuts", "Contains Nuts"),
        ("dairy", "Contains Dairy"),
        ("shellfish", "Contains Shellfish"),
    ]
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name="items")
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True, max_length=200)
    price = models.IntegerField(default=0)
    tags = models.JSONField(default=list)
    available = models.BooleanField(default=True)
    image_url = models.URLField(blank=True)

    def __str__(self):
        return self.name


class Reservation(models.Model):
    STATUS_CHOICES = [
        ("upcoming", "Upcoming"),
        ("seated", "Seated"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
        ("no-show", "No Show"),
    ]
    CANCEL_REASONS = [
        ("guest_called", "Guest called"),
        ("staff_error", "Staff error"),
        ("other", "Other"),
    ]
    guest_name = models.CharField(max_length=80)
    guest_phone = models.CharField(max_length=30, blank=True)
    party_size = models.IntegerField()
    tables = models.ManyToManyField(Table, related_name="reservations")
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="upcoming")
    special_requests = models.TextField(blank=True, max_length=300)
    allergies = models.JSONField(default=list)
    add_ons = models.JSONField(default=list)
    cancel_reason = models.CharField(max_length=20, choices=CANCEL_REASONS, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name="reservations_created")

    def __str__(self):
        return f"{self.guest_name} — {self.date} {self.start_time}"


class Order(models.Model):
    STATUS_CHOICES = [
        ("open", "Open"),
        ("sent", "Sent"),
        ("preparing", "Preparing"),
        ("ready", "Ready"),
        ("served", "Served"),
        ("closed", "Closed"),
    ]
    table = models.ForeignKey(Table, on_delete=models.PROTECT, related_name="orders")
    reservation = models.ForeignKey(Reservation, null=True, blank=True, on_delete=models.SET_NULL, related_name="orders")
    items = models.JSONField(default=list)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    total = models.IntegerField(default=0)
    allergy_alert = models.BooleanField(default=False)
    snapshot_prices = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    served_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Order #{self.id} — {self.table.label}"
