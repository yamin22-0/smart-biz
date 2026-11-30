# Smart Biz

A business management platform for wholesalers and retailers — online ledger, profit & loss,
stock tracking, order management, and more — built as a competition capstone project.

- **Backend** — `backend/` — Flask, SQLAlchemy, SQLite, JWT auth, CORS. See `backend/README.md`.
- **Frontend** — `frontend/` — React + Vite, vanilla CSS design system. See `frontend/README.md`.

## Quick start

**1. Start the backend**

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python seed.py
python run.py
```

Backend runs on `http://127.0.0.1:5000`. (A pre-seeded `smartbiz.db` is included, so this works
immediately — re-run `seed.py` any time to reset it.)

**2. Start the frontend** (in a second terminal)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

**3. Log in**

- Retailer: `aisha@dukastore.co.ke` / `pass123`
- Wholesaler: `james@wholesalehub.co.ke` / `pass123`

Or register a new business from the Register page.

## What's implemented

**Core features:** online ledger, profit & loss reporting, stock tracking, order management
(wholesaler ↔ retailer), quick invoicing, analytics dashboard, plus the multi-branch and
notifications stretch features.

**Full CRUD with 5 update action types:** restock (adjust quantity, logged), reprice (keeps
price history), reassign (orders/ledger to a different party), reschedule (dates), and status
change (badges).

**UX patterns:** confirm-before-delete, undo-on-delete (5-second grace window), debounced
search, optimistic updates, empty states, skeleton loaders, multi-step forms with a progress
indicator, bulk actions, autosave indicator, and more.

**Design:** light mode ≈85% neutral / ≈15% accent green, dark mode reversed but same accent hue,
8 pages (Home, About, Dashboard, Inventory, Ledger, Orders, Reports, Settings) plus Login/Register.
