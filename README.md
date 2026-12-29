# Starline Sports Facilities

Starline now includes a Django backend for customer accounts, staff sign-in, facility booking requests, and admin booking management.

## Run locally

From this folder:

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Open `http://127.0.0.1:8000/`. Customer registration and login are at `/account/`. The superuser/staff account created with `createsuperuser` can sign in there and access `/admin-panel/`. Use an email address for the admin account; the login form authenticates by the account email.

The dashboard booking list, public booking requests, customer accounts, and sessions use the Django backend and SQLite database (`starline.sqlite3`). Signed-in customers can buy equipment from the equipment section; stock is deducted when an order is placed, and customers can see their orders on their account page. Staff can review and update equipment purchase orders in the dashboard link or Django’s built-in editor at `/django-admin/`. Facilities and equipment are seeded by migrations.

This setup is intended for local development. Before putting it on the public internet, set a private `DJANGO_SECRET_KEY`, set `DJANGO_DEBUG=0`, configure `DJANGO_ALLOWED_HOSTS`, enable HTTPS cookie settings, and use a production server/database. The current sales and inventory screens are still browser-local demo data; payment providers and shared sales/inventory persistence are not configured.
