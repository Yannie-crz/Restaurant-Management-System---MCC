from django.db import models
from django.contrib.auth.models import User
from django.core.validators import RegexValidator


# ABSTRACTION
# INHERITANCE
class UserProfile(models.Model):
    # ENCAPSULATION
    ROLES = [
        ("manager", "Admin/Manager"),
        ("waiter", "Waiter/Kitchen"),
    ]
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    # ENCAPSULATION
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

    # POLYMORPHISM
    def __str__(self):
        return f"{self.user.username} ({self.role})"


# INHERITANCE
class RestaurantMeta(models.Model):
    restaurant_name = models.CharField(max_length=120, default="TableOS Bistro")
    currency = models.CharField(max_length=5, default="₱")
    open_time = models.TimeField(default="10:00")
    close_time = models.TimeField(default="23:00")
    slot_duration = models.IntegerField(default=90)
    timezone = models.CharField(max_length=60, default="UTC")

    # ABSTRACTION
    class Meta:
        verbose_name = "Restaurant settings"

    # POLYMORPHISM
    def __str__(self):
        return self.restaurant_name


# INHERITANCE
class Zone(models.Model):
    label = models.CharField(max_length=80)
    color = models.CharField(max_length=7, default="#1D3A5F")
    x = models.IntegerField(default=80)
    y = models.IntegerField(default=80)
    width = models.IntegerField(default=300)
    height = models.IntegerField(default=200)

    # POLYMORPHISM
    def __str__(self):
        return self.label


# INHERITANCE
class Table(models.Model):
    # ENCAPSULATION
    TABLE_TYPES = [
        ("round2", "Round (2)"),
        ("round4", "Round (4)"),
        ("rect4", "Rectangle (4)"),
        ("rect8", "Rectangle (8)"),
        ("banquet12", "Banquet (12)"),
        ("cottage", "Cottage"),
    ]
    # ENCAPSULATION
    STATUS_CHOICES = [
        ("available", "Available"),
        ("reserved", "Reserved"),
        ("occupied", "Occupied"),
        ("blocked", "Blocked"),
    ]
    label = models.CharField(max_length=20)
    # ABSTRACTION
    type = models.CharField(max_length=20, choices=TABLE_TYPES)
    x = models.IntegerField(default=120)
    y = models.IntegerField(default=100)
    rotation = models.IntegerField(default=0)
    capacity = models.IntegerField(default=4)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="available")
    group_id = models.CharField(max_length=30, blank=True, null=True)
    # ABSTRACTION
    zone = models.ForeignKey(Zone, null=True, blank=True, on_delete=models.SET_NULL)
    notes = models.TextField(blank=True)

    # POLYMORPHISM
    def __str__(self):
        return self.label


# INHERITANCE
class Category(models.Model):
    name = models.CharField(max_length=80)
    icon = models.CharField(max_length=10, blank=True)
    visible = models.BooleanField(default=True)
    order = models.IntegerField(default=0)

    # ABSTRACTION
    class Meta:
        ordering = ["order"]

    # POLYMORPHISM
    def __str__(self):
        return self.name


# INHERITANCE
class MenuItem(models.Model):
    # ENCAPSULATION
    TAGS = [
        ("vegan", "Vegan"),
        ("gf", "Gluten-free"),
        ("spicy", "Spicy"),
        ("nuts", "Contains Nuts"),
        ("dairy", "Contains Dairy"),
        ("shellfish", "Contains Shellfish"),
    ]
    # ABSTRACTION
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name="items")
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True, max_length=200)
    price = models.IntegerField(default=0)
    tags = models.JSONField(default=list)
    available = models.BooleanField(default=True)
    image_url = models.URLField(blank=True)

    # POLYMORPHISM
    def __str__(self):
        return self.name


# INHERITANCE
class Reservation(models.Model):
    # ENCAPSULATION
    STATUS_CHOICES = [
        ("upcoming", "Upcoming"),
        ("seated", "Seated"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
        ("no-show", "No Show"),
    ]
    # ENCAPSULATION
    CANCEL_REASONS = [
        ("guest_called", "Guest called"),
        ("staff_error", "Staff error"),
        ("other", "Other"),
    ]
    guest_name = models.CharField(max_length=80)
    guest_phone = models.CharField(max_length=30, blank=True)
    party_size = models.IntegerField()
    # ABSTRACTION
    tables = models.ManyToManyField(Table, related_name="reservations")
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="upcoming")
    special_requests = models.TextField(blank=True, max_length=300)
    allergies = models.JSONField(default=list)
    add_ons = models.JSONField(default=list)
    cancel_reason = models.CharField(max_length=20, choices=CANCEL_REASONS, blank=True)
    deposit_amount = models.IntegerField(default=0)
    payment_status = models.CharField(
        max_length=20,
        choices=[
            ("unpaid", "Unpaid"),
            ("pending", "Pending"),
            ("paid", "Paid"),
            ("refunded", "Refunded"),
        ],
        default="unpaid",
    )
    payment_method = models.CharField(max_length=30, blank=True)
    payment_reference = models.CharField(max_length=60, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    # ABSTRACTION
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name="reservations_created")

    # POLYMORPHISM
    def __str__(self):
        return f"{self.guest_name} — {self.date} {self.start_time}"


# INHERITANCE
class Order(models.Model):
    # ENCAPSULATION
    STATUS_CHOICES = [
        ("open", "Open"),
        ("sent", "Sent"),
        ("preparing", "Preparing"),
        ("ready", "Ready"),
        ("served", "Served"),
        ("closed", "Closed"),
    ]
    # ABSTRACTION
    table = models.ForeignKey(Table, on_delete=models.PROTECT, related_name="orders")
    reservation = models.ForeignKey(Reservation, null=True, blank=True, on_delete=models.SET_NULL, related_name="orders")
    items = models.JSONField(default=list)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    total = models.IntegerField(default=0)
    allergy_alert = models.BooleanField(default=False)
    snapshot_prices = models.JSONField(default=dict)
    # ABSTRACTION
    created_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    served_at = models.DateTimeField(null=True, blank=True)

    # POLYMORPHISM
    def __str__(self):
        return f"Order #{self.id} — {self.table.label}"
