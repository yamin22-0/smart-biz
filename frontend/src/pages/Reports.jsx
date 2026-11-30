import { useEffect, useState } from "react";
import AppShell from "../components/AppShell.jsx";
import TrendChart from "../components/TrendChart.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";

const fmt = (n) => `KES ${Number(n || 0).toLocaleString()}`;
const RANGES = [
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
  { label: "6 months", days: 182 },
  { label: "This year", days: 365 },
];
const monthDay = (iso) => new Date(iso).toLocaleDateString("en-KE", { month: "short", day: "numeric" });

export default function Reports() {
  const { push } = useToast();
  const { user } = useAuth();
  const isWholesaler = user?.role === "wholesaler";
  const [range, setRange] = useState(RANGES[2]);
  const [pl, setPl] = useState(null);
  const [products, setProducts] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [plData, productData, ledgerData] = await Promise.all([
          api.get(`/reports/profit-loss?days=${range.days}`),
          api.get("/products?per_page=200"),
          api.get("/ledger?per_page=200"),
        ]);
        if (cancelled) return;
        setPl(plData);
        setProducts(productData.items || []);
        setLedger(ledgerData.items || []);
      } catch (err) {
        push(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [range, push]);

  const chartData = (pl?.series || []).map((d) => ({ label: monthDay(d.date), revenue: d.sales, profit: d.profit }));
  const topByMargin = [...products].sort((a, b) => (b.margin ?? 0) - (a.margin ?? 0)).slice(0, 5);
  const lowStockWatch = products.filter((p) => p.status !== "in_stock").slice(0, 6);

  const debtByCustomer = Object.values(
    ledger
      .filter((l) => l.status !== "paid")
      .reduce((acc, l) => {
        const key = l.counterparty_name;
        const signed = l.entry_type === "purchase" ? -l.amount : l.amount;
        acc[key] = acc[key] || { name: key, balance: 0 };
        acc[key].balance += signed;
        return acc;
      }, {})
  )
    .filter((c) => c.balance > 0)
    .sort((a, b) => b.balance - a.balance);
  const totalDebt = debtByCustomer.reduce((s, c) => s + c.balance, 0);

  return (
    <AppShell title="Reports & Analytics" subtitle="Revenue, margin and debt, at a glance.">
      {/* Section 1: custom date range */}
      <section className="dash-section">
        <div className="pill-select">
          {RANGES.map((r) => (
            <button key={r.label} className={range.label === r.label ? "active" : ""} onClick={() => setRange(r)}>{r.label}</button>
          ))}
        </div>
      </section>

      {/* Section 2: revenue trend */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Revenue trend — {range.label}</h2></div>
        {loading ? <div className="skel" style={{ height: 180 }} /> : chartData.length ? <TrendChart data={chartData} /> : <p className="text-muted">No sales recorded in this period yet.</p>}
      </section>

      {/* Section 3: profit margin trend */}
      <section className="dash-section card">
        <div className="dash-section-head">
          <h2><span className="tip" data-tip="Profit divided by sales, per day">Profit margin trend</span></h2>
        </div>
        {(pl?.series || []).length === 0 ? (
          <p className="text-muted">Not enough data yet for this period.</p>
        ) : (
          <div className="margin-bars">
            {pl.series.slice(-14).map((d) => {
              const margin = d.sales > 0 ? Math.round((d.profit / d.sales) * 100) : 0;
              return (
                <div className="margin-row" key={d.date}>
                  <span className="margin-label">{monthDay(d.date)}</span>
                  <div className="margin-track"><div className="margin-fill" style={{ width: `${Math.max(0, Math.min(100, margin))}%` }} /></div>
                  <span className="num margin-value">{margin}%</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="dash-grid-2">
        {/* Section 4: best sellers by margin (wholesaler) / low stock watch */}
        {isWholesaler && (
          <>
            <section className="dash-section card">
              <div className="dash-section-head"><h2>Top products by margin</h2></div>
              {topByMargin.length === 0 ? (
                <p className="text-muted">Add products to see them ranked here.</p>
              ) : (
                <ul className="rank-list">
                  {topByMargin.map((p, i) => (
                    <li key={p.id}>
                      <span className="rank-index">{i + 1}</span>
                      <span className="rank-name">{p.name}</span>
                      <span className="num text-muted">{fmt(p.margin)} margin</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="dash-section card">
              <div className="dash-section-head"><h2>Low stock watch</h2></div>
              {lowStockWatch.length === 0 ? (
                <p className="text-muted">Nothing low on stock right now.</p>
              ) : (
                <ul className="rank-list">
                  {lowStockWatch.map((p) => (
                    <li key={p.id}>
                      <span className="rank-name">{p.name}</span>
                      <span className="num text-muted">{p.quantity} left</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>

      {/* Section 5: customer debt summary */}
      <section className="dash-section card">
        <div className="dash-section-head">
          <h2>Customer debt summary</h2>
          <span className="num text-loss" style={{ fontWeight: 700 }}>{fmt(totalDebt)} total</span>
        </div>
        {debtByCustomer.length === 0 ? (
          <p className="text-muted">No outstanding customer balances.</p>
        ) : (
          <ul className="alert-list">
            {debtByCustomer.map((c) => (
              <li key={c.name}>
                <strong>{c.name}</strong>
                <span className="num text-loss">{fmt(c.balance)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Section 6: daily breakdown */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Daily breakdown</h2></div>
        {(pl?.series || []).length === 0 ? (
          <p className="text-muted">No activity recorded in this period.</p>
        ) : (
          <div className="table-wrap" style={{ border: "none" }}>
            <table>
              <thead><tr><th>Date</th><th>Sales</th><th>Purchases</th><th>Profit</th></tr></thead>
              <tbody>
                {pl.series.slice().reverse().slice(0, 14).map((d) => (
                  <tr key={d.date}>
                    <td>{monthDay(d.date)}</td>
                    <td className="num">{fmt(d.sales)}</td>
                    <td className="num">{fmt(d.purchases)}</td>
                    <td className={`num ${d.profit >= 0 ? "text-profit" : "text-loss"}`}>{fmt(d.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}
