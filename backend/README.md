# Smart Biz — Backend (Flask API)

Flask + SQLAlchemy + SQLite API for Smart Biz, with JWT auth and CORS enabled for the React frontend.

## Setup

```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python seed.py                  # creates smartbiz.db with demo data
python run.py                   # starts on http://127.0.0.1:5000
```

## Demo accounts (created by seed.py)

- Retailer: `aisha@dukastore.co.ke` / `pass123`
- Wholesaler: `james@wholesalehub.co.ke` / `pass123`

## API overview

All routes are prefixed `/api`. Protected routes require `Authorization: Bearer <token>`.

| Area | Routes |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET/PATCH /auth/me`, `POST /auth/change-password`, `GET /auth/businesses?role=` |
| Products | `GET/POST /products`, `GET/PUT/DELETE /products/:id`, `GET /products/by-owner/:id`, `POST /products/:id/restock`, `POST /products/:id/reprice`, `GET /products/:id/price-history`, `GET /products/:id/stock-history` |
| Orders | `GET/POST /orders`, `GET/DELETE /orders/:id`, `POST /orders/:id/status`, `POST /orders/:id/reassign`, `POST /orders/:id/reschedule` |
| Ledger | `GET/POST /ledger`, `GET/PUT/DELETE /ledger/:id`, `POST /ledger/:id/status`, `POST /ledger/:id/reschedule` |
| Reports | `GET /reports/dashboard-summary`, `GET /reports/profit-loss?days=N` |
| Branches | `GET/POST /branches`, `PUT/DELETE /branches/:id` |
| Notifications | `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all` |

Full CRUD update actions beyond a plain edit: **restock** (adjust quantity, logged), **reprice**
(keeps price history so past profit/loss stays accurate), **reassign** (orders/ledger to a
different party), **reschedule** (delivery or due dates), and **status change** (order/ledger
status badges).

## Notes

- SQLite file (`smartbiz.db`) is created automatically on first run; delete it and re-run
  `seed.py` to reset demo data.
- `SECRET_KEY` / `JWT_SECRET_KEY` in `config.py` are dev defaults — set real values via
  environment variables before deploying anywhere public.
