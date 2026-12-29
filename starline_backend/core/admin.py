from django.contrib import admin
from .models import Booking, Facility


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
