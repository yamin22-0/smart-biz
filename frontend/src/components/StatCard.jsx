export default function StatCard({ label, value, delta, tooltip, tone = "neutral" }) {
  const deltaPositive = typeof delta === "number" ? delta >= 0 : null;
  return (
    <div className="card card-tight stat-card">
      <div className="stat-card-label">
        {tooltip ? (
          <span className="tip" data-tip={tooltip}>
            {label}
          </span>
        ) : (
          label
        )}
      </div>
      <div className={`stat-card-value ${tone === "loss" ? "text-loss" : tone === "profit" ? "text-profit" : ""}`}>
        {value}
      </div>
      {typeof delta === "number" && (
        <div className={`stat-card-delta ${deltaPositive ? "text-profit" : "text-loss"}`}>
          {deltaPositive ? "▲" : "▼"} {Math.abs(delta)}% vs last month
        </div>
      )}
    </div>
  );
}
