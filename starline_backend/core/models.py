from django.conf import settings
from django.db import models


class Facility(models.Model):
    name = models.CharField(max_length=160, unique=True)
    kind = models.CharField(max_length=40, default="Outdoor")
    hourly_price = models.PositiveIntegerField(default=0)
    is_open = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Booking(models.Model):
    STATUS_CHOICES = [(value, value) for value in ("Pending", "Confirmed", "Completed", "Cancelled")]
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="starline_bookings")
    customer_name = models.CharField(max_length=160)
    email = models.EmailField(blank=True)
    facility = models.ForeignKey(Facility, on_delete=models.PROTECT, related_name="bookings")
    date = models.DateField()
    start_time = models.TimeField()
    duration_hours = models.PositiveSmallIntegerField(default=1)
    amount = models.PositiveIntegerField(default=0)
    payment_method = models.CharField(max_length=30, default="Pay at venue")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending")
    paid = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.customer_name} · {self.facility} · {self.date}"


class Equipment(models.Model):
    name = models.CharField(max_length=160)
    category = models.CharField(max_length=50)
    stock = models.PositiveIntegerField(default=0)
    price = models.PositiveIntegerField(default=0)
    is_available = models.BooleanField(default=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["category", "name"], name="unique_equipment_per_category")]

    def __str__(self):
        return self.name


class EquipmentOrder(models.Model):
    STATUS_CHOICES = [(value, value) for value in ("Pending", "Ready", "Completed", "Cancelled")]
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="equipment_orders")
    equipment = models.ForeignKey(Equipment, on_delete=models.PROTECT, related_name="orders")
    quantity = models.PositiveSmallIntegerField(default=1)
    amount = models.PositiveIntegerField(default=0)
    payment_method = models.CharField(max_length=30, default="Pay at venue")
    paid = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.customer} · {self.equipment} × {self.quantity}"
