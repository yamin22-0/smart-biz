import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/AppShell.jsx";
import StatCard from "../components/StatCard.jsx";
import Badge from "../components/Badge.jsx";
import TrendChart from "../components/TrendChart.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { api } from "../lib/api.js";

const fmt = (n) => `KES ${Number(n || 0).toLocaleString()}`;
const monthDay = (iso) => new Date(iso).toLocaleDateString("en-KE", { month: "short", day: "numeric" });
const timeAgo = (iso) => {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
};

export default function Dashboard() {
  const { user } = useAuth();
  const { push } = useToast();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [pl, setPl] = useState(null);
  const [recentLedger, setRecentLedger] = useState([]);
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [summaryData, plData, ledgerData, notifData] = await Promise.all([
          api.get("/reports/dashboard-summary"),
          api.get("/reports/profit-loss?days=30"),
          api.get("/ledger?per_page=4"),
          api.get("/notifications?unread_only=false"),
        ]);
        if (cancelled) return;
        setSummary(summaryData);
        setPl(plData);
        setRecentLedger(ledgerData.items || []);
        setActivity((notifData || []).slice(0, 5));
      } catch (err) {
        push(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [push]);

  const chartData = (pl?.series || []).map((d) => ({ label: monthDay(d.date), revenue: d.sales, profit: d.profit }));
  const recentOrders = summary?.recent_orders || [];
  const topProducts = summary?.top_products_by_stock || [];
  const recentOrderLedger = summary?.recent_order_ledger || [];
  const isWholesaler = user?.role === "wholesaler";

  return (
    <AppShell
      title={`Welcome back${user ? `, ${user.name.split(" ")[0]}` : ""}`}
      subtitle={`Here's how ${user?.business_name || "your business"} is doing right now.`}
      actions={
        <>
          <Link to="/inventory" className="btn btn-secondary btn-sm">Add product</Link>
          <Link to="/orders" className="btn btn-primary btn-sm">New order</Link>
        </>
      }
    >
      {/* Section 1: summary cards */}
      <section className="dash-section">
        <div className="stat-grid">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <div className="card card-tight skel" style={{ height: 84 }} key={i} />)
          ) : (
            <>
              <StatCard label={isWholesaler ? "Products tracked" : "Orders placed"} value={isWholesaler ? (summary?.product_count ?? 0) : (summary?.orders_count ?? 0)} />
              <StatCard
                label="30-day profit"
                value={fmt(pl?.profit)}
                tone={pl?.profit >= 0 ? "profit" : "loss"}
                tooltip="Total sales minus total purchases recorded in the last 30 days"
              />
              <StatCard label="Outstanding debt" value={fmt(summary?.total_outstanding_debt)} tone="loss" tooltip="Total unpaid, partially paid and overdue ledger balances" />
              <StatCard label={isWholesaler ? "Products needing attention" : "Unpaid orders"} value={isWholesaler ? (summary?.low_stock_count ?? 0) + (summary?.out_of_stock_count ?? 0) : (summary?.unpaid_order_count ?? 0)} tone={(isWholesaler ? (summary?.low_stock_count ?? 0) + (summary?.out_of_stock_count ?? 0) : (summary?.unpaid_order_count ?? 0)) > 0 ? "loss" : "neutral"} />
            </>
          )}
        </div>
      </section>

      {/* Section 2: profit/loss chart */}
      <section className="dash-section card">
        <div className="dash-section-head">
          <h2>Profit &amp; loss trend — last 30 days</h2>
          <Link to="/reports" className="btn btn-ghost btn-sm">Full report →</Link>
        </div>
        {loading ? <div className="skel" style={{ height: 180 }} /> : chartData.length ? <TrendChart data={chartData} /> : <p className="text-muted">No sales or purchases recorded yet.</p>}
      </section>

      <div className="dash-grid-2">
        {/* Section 3: stock alerts (wholesaler) / recent purchases (retailer) */}
        <section className="dash-section card">
          <div className="dash-section-head">
            <h2>{isWholesaler ? "Stock alerts" : "Recent purchases"}</h2>
            <Link to={isWholesaler ? "/inventory" : "/ledger"} className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {isWholesaler ? (
            topProducts.filter((p) => p.status !== "in_stock").length === 0 ? (
              <p className="text-muted">All products are above their reorder point.</p>
            ) : (
              <ul className="alert-list">
                {topProducts.filter((p) => p.status !== "in_stock").map((p) => (
                  <li key={p.id}>
                    <div>
                      <strong>{p.name}</strong>
                      <span className="text-muted"> · {p.quantity} left</span>
                    </div>
                    <Badge status={p.status === "low_stock" ? "lowstock" : "outofstock"} />
                  </li>
                ))}
              </ul>
            )
          ) : recentOrderLedger.length === 0 ? (
            <p className="text-muted">Nothing bought yet — orders show up here once a wholesaler delivers them.</p>
          ) : (
            <ul className="alert-list">
              {recentOrderLedger.map((l) => (
                <li key={l.id}>
                  <div>
                    <strong>{l.counterparty_name}</strong>
                    <span className="text-muted"> · {fmt(l.amount)}</span>
                  </div>
                  <Badge status={l.status === "paid" ? "paid" : "unpaid"} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Section 4: recent orders */}
        <section className="dash-section card">
          <div className="dash-section-head">
            <h2>Recent orders</h2>
            <Link to="/orders" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-muted">No orders yet.</p>
          ) : (
            <ul className="alert-list">
              {recentOrders.map((o) => (
                <li key={o.id}>
                  <div>
                    <strong>Order #{o.id}</strong>
                    <span className="text-muted"> · {o.retailer_id === user?.id ? o.wholesaler_name : o.retailer_name}</span>
                  </div>
                  <Badge status={o.status === "in_transit" ? "intransit" : o.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="dash-grid-2">
        {/* Section 5: top products by stock (wholesaler-only concept) */}
        <section className="dash-section card">
          <div className="dash-section-head"><h2>{isWholesaler ? "Top products by stock on hand" : "Your business"}</h2></div>
          {isWholesaler ? (
            topProducts.length === 0 ? (
              <p className="text-muted">Add products to see them ranked here.</p>
            ) : (
              <ul className="rank-list">
                {topProducts.map((p, i) => (
                  <li key={p.id}>
                    <span className="rank-index">{i + 1}</span>
                    <span className="rank-name">{p.name}</span>
                    <span className="num text-muted">{p.quantity} on hand</span>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <ul className="rank-list">
              <li><span className="rank-name">Orders placed</span><span className="num text-muted">{summary?.orders_count ?? 0}</span></li>
              <li><span className="rank-name">Owing to wholesalers</span><span className="num text-loss">{fmt(summary?.total_outstanding_debt)}</span></li>
            </ul>
          )}
        </section>

        {/* Section 6: recent ledger activity */}
        <section className="dash-section card">
          <div className="dash-section-head">
            <h2>Recent ledger activity</h2>
            <Link to="/ledger" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {recentLedger.length === 0 ? (
            <p className="text-muted">No ledger entries yet.</p>
          ) : (
            <ul className="alert-list">
              {recentLedger.map((l) => (
                <li key={l.id}>
                  <div>
                    <strong>{l.counterparty_name}</strong>
                    <span className="text-muted"> · {l.entry_type}</span>
                  </div>
                  <span className={`num ${l.entry_type === "payment" ? "text-profit" : ""}`}>{fmt(l.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Section 7: activity feed */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Activity feed</h2></div>
        {activity.length === 0 ? (
          <p className="text-muted">Nothing new — activity will show up here as it happens.</p>
        ) : (
          <ul className="activity-feed">
            {activity.map((a) => (
              <li key={a.id}>
                <span className="activity-dot" aria-hidden="true" />
                <span>{a.message}</span>
                <span className="text-faint">{timeAgo(a.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
