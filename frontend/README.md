# Smart Biz — Frontend

React + Vite frontend for **Smart Biz**, a business management platform for wholesalers and
retailers — ledger, stock, orders, and profit & loss in one place. Vanilla CSS design system
(no Tailwind), connected to the Flask API in `../backend`.

## Run it

```bash
npm install
cp .env.example .env   # points the app at your Flask backend
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`). Make sure the Flask backend
(`../backend`) is running on `http://127.0.0.1:5000` first — see the root `README.md` for setup.

For a production build:

```bash
npm run build
npm run preview
```

## Demo accounts

Seeded by the backend's `seed.py`:

- **Retailer** — `aisha@dukastore.co.ke` / `pass123`
- **Wholesaler** — `james@wholesalehub.co.ke` / `pass123`

The login page has one-click buttons to fill these in.

## Pages

1. **Home** — marketing hero, problem statement, how it works, feature highlights, testimonials, CTA
2. **About** — mission, local problem, team, timeline, values, tech stack, contact
3. **Login / Register** — JWT auth against the Flask API, role selection (retailer/wholesaler)
4. **Dashboard** — live KPI cards, 30-day profit/loss trend, stock alerts, recent orders, top products, recent ledger activity, notification feed
5. **Inventory** — search + category filter, full CRUD, **restock** and **reprice** (with history), bulk restock, delete with a 5-second undo window
6. **Ledger & Invoicing** — balances, transaction history, inline **reassign** and **reschedule**, status changes (paid/partially paid/unpaid/overdue), new-invoice modal
7. **Orders** — status filters, order detail with a live timeline, **reassign** to a different wholesaler, **reschedule** delivery, create multi-item orders
8. **Reports** — date-range profit/loss, margin trend, top products by margin, low-stock watch, customer debt summary, daily breakdown
9. **Settings** — business profile, branches (multi-branch stretch feature), notification preferences, theme, password change

## Architecture notes

- `src/lib/api.js` — fetch wrapper that attaches the JWT and normalizes errors
- `src/context/AuthContext.jsx` — login/register/logout, persists the session, validates the token on load
- `src/context/ThemeContext.jsx` — light/dark mode (~85% neutral / ~15% accent green in both)
- `src/context/ToastContext.jsx` — toast notifications, including the undo pattern
- `src/components/RequireAuth.jsx` — route guard; unauthenticated visits redirect to `/login`
- `src/styles/tokens.css` — design tokens (colors, radii, shadows, fonts) for both themes
- `src/styles/global.css` — the rest of the design system (buttons, badges, cards, tables, modals…)

All data on the protected pages is live from the Flask API — nothing is mocked.
