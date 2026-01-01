# POS System

simple pos system built with django + react. customizable for any store.

built with help from [Cursor](https://cursor.sh) - thanks for the assist! 🙏

## tech stack

- backend: django 4.2 + django rest framework
- database: sqlite (default, no setup needed)
- auth: jwt tokens
- frontend: react 18 + vite
- pdf: reportlab
- charts: chart.js

## features

- pos interface with cart management
- product & category management
- customer management
- order history & tracking
- sales analytics dashboard
- pdf receipt generation
- customizable branding (store name, colors, currency)
- refunds & discounts support

## quick setup

### backend

```bash
cd backend
python -m venv venv
# windows: venv\Scripts\activate
# linux/mac: source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

backend runs at `http://localhost:8000`

### frontend

```bash
cd frontend
npm install
npm run dev
```

frontend runs at `http://localhost:5173`

## populate dummy data

```bash
# products
python manage.py populate_products

# customers
python manage.py populate_customers

# orders
python manage.py populate_orders
```

## customization

go to settings page to customize:
- store name
- colors (primary & secondary)
- currency (php, usd, eur, gbp, jpy, aud)
- tax rate
- contact info

## default login

use the superuser credentials you created during setup.

## notes

- uses sqlite by default (no db server needed)
- can switch to postgresql/mysql if needed (see settings.py)
- all changes reflect immediately in ui & receipts

## license

open source, customize as needed.
