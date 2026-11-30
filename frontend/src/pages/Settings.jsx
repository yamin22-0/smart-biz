import { useEffect, useState } from "react";
import AppShell from "../components/AppShell.jsx";
import Badge from "../components/Badge.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";

export default function Settings() {
  const { theme, toggle } = useTheme();
  const { push } = useToast();
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.business_name || "");
  const [error, setError] = useState("");
  const [notif, setNotif] = useState({ overdue: true, lowStock: true, orders: true });
  const [branches, setBranches] = useState([]);
  const [newBranch, setNewBranch] = useState("");
  const [passwords, setPasswords] = useState({ current: "", next: "" });
  const [passError, setPassError] = useState("");

  useEffect(() => {
    api.get("/branches").then(setBranches).catch(() => {});
  }, []);

  async function saveProfile() {
    if (!name.trim()) {
      setError("Business name can't be empty");
      return;
    }
    setError("");
    try {
      const updated = await api.put("/auth/me", { business_name: name });
      updateUser(updated);
      push("Business profile saved");
    } catch (err) {
      push(err.message);
    }
  }

  async function addBranch() {
    if (!newBranch.trim()) return;
    try {
      const branch = await api.post("/branches", { name: newBranch });
      setBranches((prev) => [...prev, branch]);
      setNewBranch("");
      push(`${branch.name} added`);
    } catch (err) {
      push(err.message);
    }
  }

  async function changePassword() {
    setPassError("");
    if (passwords.next.length < 6) {
      setPassError("New password must be at least 6 characters.");
      return;
    }
    try {
      await api.post("/auth/change-password", { current_password: passwords.current, new_password: passwords.next });
      push("Password updated");
      setPasswords({ current: "", next: "" });
    } catch (err) {
      setPassError(err.message);
    }
  }

  return (
    <AppShell title="Settings" subtitle="Business profile, branches and preferences.">
      {/* Section 1: business profile */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Business profile</h2></div>
        <div className="form-stack" style={{ maxWidth: 420 }}>
          <div className={`field ${error ? "field-error" : ""}`}>
            <label htmlFor="biz-name">Business name</label>
            <input id="biz-name" value={name} onChange={(e) => setName(e.target.value)} />
            {error && <span className="field-error-msg">{error}</span>}
          </div>
          <div className="field">
            <label htmlFor="biz-email">Email</label>
            <input id="biz-email" value={user?.email || ""} disabled />
          </div>
          <div className="field">
            <label htmlFor="biz-role">Role</label>
            <input id="biz-role" value={user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : ""} disabled />
          </div>
          <button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} onClick={saveProfile}>Save changes</button>
        </div>
      </section>

      {/* Section 2: account */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Your account</h2></div>
        <div className="table-wrap" style={{ border: "none" }}>
          <table>
            <thead><tr><th>Name</th><th>Role</th><th>Status</th></tr></thead>
            <tbody>
              <tr>
                <td>{user?.name}</td>
                <td className="text-muted">{user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : ""}</td>
                <td><Badge status={user?.status || "active"} /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: notification preferences */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Notification preferences</h2></div>
        <ul className="toggle-list">
          <li>
            <div><strong>Overdue debt reminders</strong><p className="text-muted">Get notified when a customer balance goes overdue.</p></div>
            <input type="checkbox" checked={notif.overdue} onChange={(e) => setNotif({ ...notif, overdue: e.target.checked })} />
          </li>
          <li>
            <div><strong>Low stock alerts</strong><p className="text-muted">Get notified when a product drops to its reorder point.</p></div>
            <input type="checkbox" checked={notif.lowStock} onChange={(e) => setNotif({ ...notif, lowStock: e.target.checked })} />
          </li>
          <li>
            <div><strong>New order notifications</strong><p className="text-muted">Get notified the moment an order comes in.</p></div>
            <input type="checkbox" checked={notif.orders} onChange={(e) => setNotif({ ...notif, orders: e.target.checked })} />
          </li>
        </ul>
      </section>

      {/* Section 4: theme toggle */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Appearance</h2></div>
        <ul className="toggle-list">
          <li>
            <div><strong>Theme</strong><p className="text-muted">Switch between light and dark mode.</p></div>
            <button className="btn btn-secondary btn-sm" onClick={toggle}>
              {theme === "light" ? "Switch to dark" : "Switch to light"}
            </button>
          </li>
        </ul>
      </section>

      {/* Section 5: branch management */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Branch management</h2></div>
        {branches.length === 0 ? (
          <p className="text-muted" style={{ marginBottom: 14 }}>No branches yet — add your first location below.</p>
        ) : (
          <div className="table-wrap" style={{ border: "none", marginBottom: 14 }}>
            <table>
              <thead><tr><th>Branch</th><th>Location</th></tr></thead>
              <tbody>
                {branches.map((b) => (
                  <tr key={b.id}><td>{b.name}</td><td className="text-muted">{b.location || "—"}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <input placeholder="New branch name" value={newBranch} onChange={(e) => setNewBranch(e.target.value)} style={{ flex: 1 }} />
          <button className="btn btn-secondary btn-sm" onClick={addBranch}>+ Add branch</button>
        </div>
      </section>

      {/* Section 6: security */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Security</h2></div>
        <div className="form-stack" style={{ maxWidth: 340 }}>
          {passError && <div className="form-banner form-banner-error">{passError}</div>}
          <div className="field">
            <label htmlFor="cur-pass">Current password</label>
            <input id="cur-pass" type="password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} placeholder="••••••••" />
          </div>
          <div className="field">
            <label htmlFor="new-pass">New password</label>
            <input id="new-pass" type="password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} placeholder="••••••••" />
          </div>
          <button className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} onClick={changePassword}>Update password</button>
        </div>
      </section>

      {/* Section 7: help & support */}
      <section className="dash-section card">
        <div className="dash-section-head"><h2>Help &amp; support</h2></div>
        <p className="text-muted" style={{ marginBottom: 14 }}>Reach the Smart Biz team directly, or browse setup guides.</p>
        <div style={{ display: "flex", gap: 8 }}>
          <a href="mailto:support@smartbiz.app" className="btn btn-secondary btn-sm">Email support</a>
        </div>
      </section>
    </AppShell>
  );
}
