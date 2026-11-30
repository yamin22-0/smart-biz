import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, BookOpen, ArrowLeftRight, LineChart, Settings as SettingsIcon, Moon, Sun, LogOut } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext.jsx";

const NAV = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard, roles: ["retailer", "wholesaler", "admin"] },
  { to: "/inventory", label: "Inventory", Icon: Package, roles: ["wholesaler", "admin"] },
  { to: "/orders", label: "Orders", Icon: ArrowLeftRight, roles: ["retailer", "wholesaler", "admin"] },
  { to: "/ledger", label: "Ledger", Icon: BookOpen, roles: ["retailer", "wholesaler", "admin"] },
  { to: "/reports", label: "Reports", Icon: LineChart, roles: ["retailer", "wholesaler", "admin"] },
  { to: "/settings", label: "Settings", Icon: SettingsIcon, roles: ["retailer", "wholesaler", "admin"] },
];

export default function AppShell({ children, title, subtitle, actions }) {
  const { theme, toggle } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const businessName = user?.business_name || "Your business";
  const roleLabel = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : "";
  const visibleNav = NAV.filter((item) => !user?.role || item.roles.includes(user.role));

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-sidebar-brand">
          <span className="marketing-logo-mark" aria-hidden="true" />
          Smart Biz
        </div>
        <nav className="app-sidebar-nav">
          {visibleNav.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "active" : "")}>
              <span className="app-sidebar-icon" aria-hidden="true"><Icon size={17} /></span>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="app-sidebar-footer">
          <div className="app-sidebar-business">
            <strong>{businessName}</strong>
            <span>{roleLabel}</span>
          </div>
          <button className="btn btn-ghost btn-sm app-sidebar-logout" onClick={handleLogout}>
            <LogOut size={15} /> Log out
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div>
            <h1 className="app-topbar-title">{title}</h1>
            {subtitle && <p className="app-topbar-subtitle">{subtitle}</p>}
          </div>
          <div className="app-topbar-actions">
            {actions}
            <button className="btn btn-ghost btn-sm icon-btn" onClick={toggle} aria-label="Toggle color theme">
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <div className="app-avatar" title={businessName}>
              {businessName.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
