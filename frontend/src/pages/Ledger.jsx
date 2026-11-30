import { useEffect, useState } from "react";
import AppShell from "../components/AppShell.jsx";
import Badge from "../components/Badge.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { api } from "../lib/api.js";

const fmt = (n) => `KES ${Number(n || 0).toLocaleString()}`;
const STATUS_MAP = { unpaid: "unpaid", partially_paid: "partial", paid: "paid", overdue: "overdue" };
const STATUS_OPTIONS = ["unpaid", "partially_paid", "paid", "overdue"];

export default function Ledger() {
  const { push } = useToast();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showInvoice, setShowInvoice] = useState(false);
  const [invoice, setInvoice] = useState({ counterparty_name: "", entry_type: "sale", amount: "", due_date: "", reference: "" });
  const [autosaved, setAutosaved] = useState(false);
  const [reassigning, setReassigning] = useState(null);
  const [rescheduling, setRescheduling] = useState(null);

  async function loadLedger() {
    setLoading(true);
    try {
      const data = await api.get("/ledger?per_page=200");
      setEntries(data.items || []);
    } catch (err) {
      push(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadLedger(); }, []);

  const owedToYou = entries.filter((e) => e.entry_type === "sale" && e.status !== "paid").reduce((s, e) => s + e.amount, 0);
  const youOwe = entries.filter((e) => e.entry_type === "purchase" && e.status !== "paid").reduce((s, e) => s + e.amount, 0);
  const overdue = entries.filter((e) => e.status === "overdue");

  const counterparties = [...new Set(entries.map((e) => e.counterparty_name))];

  useEffect(() => {
    if (!invoice.amount && !invoice.counterparty_name) return;
    setAutosaved(false);
    const t = setTimeout(() => setAutosaved(true), 600);
    return () => clearTimeout(t);
  }, [invoice.amount, invoice.counterparty_name, invoice.reference]);

  async function setStatus(entry, status) {
    try {
      await api.post(`/ledger/${entry.id}/status`, { status });
      push(status === "paid" ? `Payment recorded for ${entry.counterparty_name}` : "Status updated.");
      loadLedger();
    } catch (err) {
      push(err.message);
    }
  }

  async function createInvoice() {
    if (!invoice.amount || !invoice.counterparty_name) return;
    try {
      await api.post("/ledger", {
        counterparty_name: invoice.counterparty_name,
        entry_type: invoice.entry_type,
        amount: Number(invoice.amount),
        due_date: invoice.due_date ? new Date(invoice.due_date).toISOString() : null,
        reference: invoice.reference || undefined,
      });
      push(`Invoice created for ${invoice.counterparty_name}`);
      setShowInvoice(false);
      setInvoice({ counterparty_name: "", entry_type: "sale", amount: "", due_date: "", reference: "" });
      loadLedger();
    } catch (err) {
      push(err.message);
    }
  }

  async function reassign(entryId, newParty) {
    try {
      await api.put(`/ledger/${entryId}`, { counterparty_name: newParty });
      setReassigning(null);
      push(`Entry reassigned to ${newParty}`);
      loadLedger();
    } catch (err) {
      push(err.message);
    }
  }

  async function reschedule(entryId, newDate) {
    try {
      await api.post(`/ledger/${entryId}/reschedule`, { due_date: new Date(newDate).toISOString() });
      setRescheduling(null);
      push(`Due date rescheduled to ${newDate}`);
      loadLedger();
    } catch (err) {
      push(err.message);
    }
  }

  return (
    <AppShell
      title="Ledger & Invoicing"
      subtitle="Every sale, purchase and payment, per customer or supplier."
      actions={
        <button className="btn btn-primary btn-sm" onClick={() => setShowInvoice(true)}>+ New invoice</button>
      }
    >
      {/* Section 1: overview balance */}
      <section className="dash-section">
        <div className="stat-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          <div className="card card-tight stat-card">
            <span className="stat-card-label">Owed to you</span>
            <span className="stat-card-value text-profit">{fmt(owedToYou)}</span>
          </div>
          <div className="card card-tight stat-card">
            <span className="stat-card-label">You owe suppliers</span>
            <span className="stat-card-value text-loss">{fmt(youOwe)}</span>
          </div>
          <div className="card card-tight stat-card">
            <span className="stat-card-label">Overdue entries</span>
            <span className="stat-card-value">{overdue.length}</span>
          </div>
        </div>
      </section>

      {/* Section 2: customer / supplier list */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Customers &amp; suppliers</h2></div>
        {counterparties.length === 0 ? (
          <p className="text-muted">No customers or suppliers recorded yet.</p>
        ) : (
          <div className="table-wrap" style={{ border: "none" }}>
            <table>
              <thead><tr><th>Name</th><th>Entries</th><th>Balance</th></tr></thead>
              <tbody>
                {counterparties.map((name) => {
                  const rows = entries.filter((e) => e.counterparty_name === name);
                  const balance = rows.reduce((s, e) => s + (e.status === "paid" ? 0 : e.entry_type === "purchase" ? -e.amount : e.amount), 0);
                  return (
                    <tr key={name}>
                      <td><strong>{name}</strong></td>
                      <td className="text-muted">{rows.length}</td>
                      <td className={`num ${balance > 0 ? "text-loss" : balance < 0 ? "text-profit" : "text-muted"}`}>
                        {balance === 0 ? "Settled" : `${balance > 0 ? "Owes " : "You owe "}${fmt(Math.abs(balance))}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 3: transaction history */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Transaction history</h2></div>
        {loading ? (
          <div className="skel" style={{ height: 160 }} />
        ) : entries.length === 0 ? (
          <p className="text-muted">No entries yet — create your first invoice.</p>
        ) : (
          <div className="table-wrap" style={{ border: "none" }}>
            <table>
              <thead><tr><th>Due</th><th>Party</th><th>Type</th><th>Amount</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {entries.map((l) => (
                  <tr key={l.id}>
                    <td className="text-muted">{l.due_date ? new Date(l.due_date).toLocaleDateString() : "—"}</td>
                    <td>
                      {reassigning === l.id ? (
                        <input
                          autoFocus
                          defaultValue={l.counterparty_name}
                          onBlur={(e) => reassign(l.id, e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && reassign(l.id, e.target.value)}
                        />
                      ) : (
                        <button className="link-btn" onClick={() => setReassigning(l.id)}>{l.counterparty_name}</button>
                      )}
                    </td>
                    <td className="text-muted">{l.entry_type}</td>
                    <td className="num">{fmt(l.amount)}</td>
                    <td>
                      <select value={l.status} onChange={(e) => setStatus(l, e.target.value)} style={{ fontSize: 12.5, padding: "4px 8px" }}>
                        {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                      </select>
                    </td>
                    <td>
                      {rescheduling === l.id ? (
                        <input
                          type="date"
                          autoFocus
                          defaultValue={l.due_date ? l.due_date.slice(0, 10) : ""}
                          onBlur={() => setRescheduling(null)}
                          onChange={(e) => reschedule(l.id, e.target.value)}
                        />
                      ) : (
                        <button className="btn btn-ghost btn-sm" onClick={() => setRescheduling(l.id)}>Reschedule</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="dash-grid-2">
        {/* Section 4: overdue debts */}
        <section className="dash-section card">
          <div className="dash-section-head"><h2>Overdue debts</h2></div>
          {overdue.length === 0 ? (
            <p className="text-muted">Nothing overdue right now.</p>
          ) : (
            <ul className="alert-list">
              {overdue.map((l) => (
                <li key={l.id}>
                  <div><strong>{l.counterparty_name}</strong>{l.due_date && <span className="text-muted"> · since {new Date(l.due_date).toLocaleDateString()}</span>}</div>
                  <span className="num text-loss">{fmt(l.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Section 5: export / reports */}
        <section className="dash-section card">
          <div className="dash-section-head"><h2>Export &amp; reports</h2></div>
          <p className="text-muted" style={{ marginBottom: 14 }}>See the full profit &amp; loss breakdown, including this ledger, on the Reports page.</p>
          <a href="/reports" className="btn btn-secondary btn-sm">Go to reports</a>
        </section>
      </div>

      {showInvoice && (
        <div className="modal-overlay" onClick={() => setShowInvoice(false)}>
          <div className="modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3>New invoice</h3>
            <div className="form-stack">
              <div className="field">
                <label htmlFor="inv-customer">Customer / supplier</label>
                <input id="inv-customer" value={invoice.counterparty_name} onChange={(e) => setInvoice({ ...invoice, counterparty_name: e.target.value })} placeholder="e.g. Fatuma Retail Shop" />
              </div>
              <div className="field">
                <label htmlFor="inv-type">Type</label>
                <select id="inv-type" value={invoice.entry_type} onChange={(e) => setInvoice({ ...invoice, entry_type: e.target.value })}>
                  <option value="sale">Sale</option>
                  <option value="purchase">Purchase</option>
                  <option value="payment">Payment</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="inv-amount">Amount (KES)</label>
                <input id="inv-amount" type="number" value={invoice.amount} onChange={(e) => setInvoice({ ...invoice, amount: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="inv-due">Due date</label>
                <input id="inv-due" type="date" value={invoice.due_date} onChange={(e) => setInvoice({ ...invoice, due_date: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="inv-ref">Reference (optional)</label>
                <input id="inv-ref" value={invoice.reference} onChange={(e) => setInvoice({ ...invoice, reference: e.target.value })} />
              </div>
              <span className="field-hint">{autosaved ? "Draft saved" : "Saving draft…"}</span>
            </div>
            <div className="modal-actions" style={{ marginTop: 20 }}>
              <button className="btn btn-secondary" onClick={() => setShowInvoice(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={createInvoice}>Create invoice</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
