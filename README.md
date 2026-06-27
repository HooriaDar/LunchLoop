# LunchLoop

A mobile-first office lunch management system focused on transparent attendance and billing. An employee's `IN` or `OUT` choice persists until changed; every change is retained in an audit trail and monthly bills include the exact dates charged.

## Features

- Separate employee and admin dashboards
- Persistent lunch IN/OUT status with immutable change history
- Per-day monthly calendar visible to employees
- Automatic bills at 12:05 AM on the 1st for the previous month
- Manual bill generation for testing and recovery
- Admin-only payment confirmation for non-zero bills (no payment gateway)
- Monthly Excel export with employee totals and PKR amounts
- Full bill history and exact billed-date records
- bcrypt password hashing, JWT authentication and role authorization
- Responsive, phone-first interface

## Run locally

1. Install and start MongoDB.
2. Copy `.env.example` to `.env` and adjust values if needed.
3. Run:

```powershell
npm install
npm run seed
npm start
```

Open `http://localhost:3000`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@lunchloop.com | Lunch@123 |
| Employee | employee@lunchloop.com | Lunch@123 |

The default lunch price is PKR 350 and can be changed with `LUNCH_PRICE` in `.env`.

## Billing rule

Each calendar date inherits the employee's most recent status change. A date is billed when that inherited status is `IN`. Bills preserve `billedDates`, lunch count, price, and amount so a later status change cannot rewrite old bills silently.

The admin billing dashboard and monthly Excel export sort bills by amount from highest to lowest. Zero-amount bills stay visible as PKR 0 for transparency, but they do not show a `Mark paid` action because there is nothing to collect.
