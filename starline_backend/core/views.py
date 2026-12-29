import json
from datetime import date, time
from pathlib import Path

from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib.auth.models import User
from django.http import FileResponse, JsonResponse
from django.core.exceptions import ValidationError
from django.contrib.auth.password_validation import validate_password
from django.shortcuts import redirect, render
from django.db import transaction
from django.views.decorators.csrf import ensure_csrf_cookie

from .models import Booking, Equipment, EquipmentOrder, Facility


@ensure_csrf_cookie
def home(request):
    return FileResponse(open(Path(__file__).resolve().parents[2] / "index.html", "rb"), content_type="text/html")


def account(request):
    if request.user.is_authenticated:
        if request.user.is_staff:
            return redirect("admin_panel")
        next_url = request.GET.get("next") or request.POST.get("next")
        if next_url and next_url.startswith("/") and not next_url.startswith("//"):
            return redirect(next_url)
        return render(request, "accounts/account.html", {"mode": "profile"})

    if request.method == "POST":
        action = request.POST.get("action")
        email = request.POST.get("email", "").strip().lower()
        password = request.POST.get("password", "")
        if action == "register":
            name = request.POST.get("name", "").strip()
            confirm = request.POST.get("confirm_password", "")
            if not name or not email or not password:
                messages.error(request, "Please complete all required fields.")
            elif password != confirm:
                messages.error(request, "Those passwords do not match.")
            elif User.objects.filter(email__iexact=email).exists() or User.objects.filter(username=email).exists():
                messages.error(request, "An account with that email already exists.")
            else:
                try:
                    validate_password(password)
                    user = User.objects.create_user(username=email, email=email, password=password, first_name=name[:150])
                    login(request, user)
                    next_url = request.POST.get("next", "")
                    return redirect(next_url if next_url.startswith("/") and not next_url.startswith("//") else "account")
                except ValidationError as error:
                    messages.error(request, " ".join(error.messages))
        elif action == "login":
            account_user = User.objects.filter(email__iexact=email).first()
            user = authenticate(request, username=account_user.username, password=password) if account_user else None
            if user is not None:
                login(request, user)
                next_url = request.POST.get("next", "")
                return redirect("admin_panel" if user.is_staff else (next_url if next_url.startswith("/") and not next_url.startswith("//") else "account"))
            messages.error(request, "Email or password is incorrect.")
    return render(request, "accounts/account.html", {"mode": "login"})


def logout_view(request):
    if request.method == "POST":
        logout(request)
        return redirect("account")
    return render(request, "accounts/logout.html")


@login_required
@user_passes_test(lambda user: user.is_staff, login_url="account")
@ensure_csrf_cookie
def admin_panel(request):
    return FileResponse(open(Path(__file__).resolve().parents[2] / "admin.html", "rb"), content_type="text/html")


def booking_collection(request):
    if request.method == "GET":
        if not request.user.is_authenticated or not request.user.is_staff:
            return JsonResponse({"error": "Admin login required."}, status=403)
        rows = Booking.objects.select_related("facility", "customer")
        return JsonResponse({"bookings": [{
            "id": f"BK-{booking.pk:06d}", "customer": booking.customer_name, "email": booking.email,
            "facility": booking.facility.name, "date": booking.date.isoformat(),
            "time": booking.start_time.strftime("%H:%M"), "duration": booking.duration_hours,
            "amount": booking.amount, "status": booking.status, "paid": booking.paid,
            "payment_method": booking.payment_method,
        } for booking in rows]})
    if request.method == "PATCH":
        if not request.user.is_authenticated or not request.user.is_staff:
            return JsonResponse({"error": "Admin login required."}, status=403)
        try:
            payload = json.loads(request.body)
            booking_id = int(payload["id"])
            booking = Booking.objects.get(pk=booking_id)
            if "status" in payload and payload["status"] in dict(Booking.STATUS_CHOICES):
                booking.status = payload["status"]
            if "paid" in payload:
                booking.paid = bool(payload["paid"])
            booking.save(update_fields=["status", "paid"])
        except (KeyError, TypeError, ValueError, Booking.DoesNotExist):
            return JsonResponse({"error": "Booking could not be updated."}, status=400)
        return JsonResponse({"ok": True})
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed."}, status=405)
    if request.content_type != "application/json":
        return JsonResponse({"error": "Expected JSON."}, status=400)
    try:
        payload = json.loads(request.body)
        facility = Facility.objects.get(name=payload["facility"], is_open=True)
        booking_date = date.fromisoformat(payload["date"])
        duration = int(payload["duration"])
        start_time = time.fromisoformat(payload["time"])
        if booking_date < date.today() or not 1 <= duration <= 12:
            raise ValueError
        customer_name = request.user.get_full_name() if request.user.is_authenticated else payload["name"].strip()
        email = request.user.email if request.user.is_authenticated else payload["email"].strip().lower()
        payment_method = payload.get("paymentMethod", "Pay at venue")
        if payment_method not in {"Pay at venue", "Demo card", "Demo mobile money"}:
            raise ValueError
        if not customer_name or not email:
            raise ValueError
    except (KeyError, TypeError, ValueError, Facility.DoesNotExist):
        return JsonResponse({"error": "Check your details, date, duration, and facility."}, status=400)
    booking = Booking.objects.create(
        customer=request.user if request.user.is_authenticated else None,
        customer_name=customer_name, email=email, facility=facility,
        date=booking_date, start_time=start_time, duration_hours=duration,
        amount=facility.hourly_price * duration, payment_method=payment_method,
        paid=payment_method in {"Demo card", "Demo mobile money"},
    )
    return JsonResponse({"ok": True, "reference": f"BK-{booking.pk:06d}", "status": booking.status, "amount": booking.amount, "paid": booking.paid}, status=201)


@ensure_csrf_cookie
def equipment_collection(request):
    if request.method == "GET":
        items = Equipment.objects.filter(is_available=True).order_by("category", "name")
        return JsonResponse({"equipment": [{"id": item.pk, "name": item.name, "category": item.category, "stock": item.stock, "price": item.price} for item in items]})
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed."}, status=405)
    if not request.user.is_authenticated or request.user.is_staff:
        return JsonResponse({"error": "Please sign in with a customer account to order equipment.", "login": "/account/"}, status=401)
    try:
        payload = json.loads(request.body)
        equipment_id = int(payload["equipmentId"])
        quantity = int(payload["quantity"])
        payment_method = payload.get("paymentMethod", "Pay at venue")
        if not 1 <= quantity <= 20 or payment_method not in {"Pay at venue", "Demo card", "Demo mobile money"}:
            raise ValueError
        with transaction.atomic():
            item = Equipment.objects.select_for_update().get(pk=equipment_id, is_available=True)
            if item.stock < quantity:
                return JsonResponse({"error": "There is not enough stock for that quantity."}, status=409)
            item.stock -= quantity
            item.save(update_fields=["stock"])
            order = EquipmentOrder.objects.create(
                customer=request.user, equipment=item, quantity=quantity,
                amount=item.price * quantity, payment_method=payment_method,
                paid=payment_method in {"Demo card", "Demo mobile money"},
            )
    except (KeyError, TypeError, ValueError, Equipment.DoesNotExist):
        return JsonResponse({"error": "Check the equipment and quantity, then try again."}, status=400)
    return JsonResponse({"ok": True, "reference": f"EQ-{order.pk:06d}", "amount": order.amount, "paid": order.paid, "status": order.status}, status=201)


def equipment_orders(request):
    if not request.user.is_authenticated or not request.user.is_staff:
        return JsonResponse({"error": "Admin login required."}, status=403)
    orders = EquipmentOrder.objects.select_related("customer", "equipment")
    return JsonResponse({"orders": [{
        "id": f"EQ-{order.pk:06d}", "customer": order.customer.get_full_name() or order.customer.email,
        "email": order.customer.email, "equipment": order.equipment.name, "quantity": order.quantity,
        "amount": order.amount, "payment_method": order.payment_method, "paid": order.paid,
        "status": order.status, "created_at": order.created_at.isoformat(),
    } for order in orders]})


def session_status(request):
    is_customer = request.user.is_authenticated and not request.user.is_staff
    return JsonResponse({"authenticated": bool(request.user.is_authenticated), "customer": bool(is_customer)})
