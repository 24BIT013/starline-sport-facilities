from django.contrib import admin
from django.urls import path, re_path
from django.views.static import serve
from starline_backend.settings import BASE_DIR

from starline_backend.core import views

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("", views.home, name="home"),
    path("account/", views.account, name="account"),
    path("logout/", views.logout_view, name="logout"),
    path("admin-panel/", views.admin_panel, name="admin_panel"),
    path("api/bookings/", views.booking_collection, name="booking_collection"),
    path("api/equipment/", views.equipment_collection, name="equipment_collection"),
    path("api/equipment-orders/", views.equipment_orders, name="equipment_orders"),
    path("api/session/", views.session_status, name="session_status"),
    re_path(r"^css/(?P<path>.+)$", serve, {"document_root": BASE_DIR / "css"}),
    re_path(r"^js/(?P<path>.+)$", serve, {"document_root": BASE_DIR / "js"}),
]
