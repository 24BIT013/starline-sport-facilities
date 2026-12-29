from django.contrib import admin
from .models import Booking, Equipment, EquipmentOrder, Facility


@admin.register(Facility)
class FacilityAdmin(admin.ModelAdmin):
    list_display = ("name", "kind", "hourly_price", "is_open")
    list_filter = ("kind", "is_open")
    search_fields = ("name",)


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("customer_name", "facility", "date", "start_time", "duration_hours", "amount", "status", "paid")
    list_filter = ("status", "paid", "date", "facility")
    search_fields = ("customer_name", "email", "facility__name")


@admin.register(Equipment)
class EquipmentAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "stock", "price", "is_available")
    list_filter = ("category", "is_available")
    search_fields = ("name",)


@admin.register(EquipmentOrder)
class EquipmentOrderAdmin(admin.ModelAdmin):
    list_display = ("id", "customer", "equipment", "quantity", "amount", "payment_method", "paid", "status", "created_at")
    list_filter = ("status", "paid", "created_at")
    search_fields = ("customer__email", "customer__first_name", "equipment__name")
