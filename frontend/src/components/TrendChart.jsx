export default function TrendChart({ data, primaryKey = "revenue", secondaryKey = "profit" }) {
  const max = Math.max(...data.map((d) => d[primaryKey]));
  return (
    <div className="trend-chart">
      <div className="trend-chart-legend">
        <span><i className="dot dot-accent" /> Revenue</span>
        <span><i className="dot dot-faint" /> Profit</span>
      </div>
      <div className="trend-chart-bars">
        {data.map((d) => (
          <div className="trend-chart-col" key={d.label}>
            <div className="trend-chart-bar-track">
              <div
                className="trend-chart-bar trend-chart-bar-profit"
                style={{ height: `${(d[secondaryKey] / max) * 100}%` }}
                title={`Profit: KES ${d[secondaryKey].toLocaleString()}`}
              />
              <div
                className="trend-chart-bar trend-chart-bar-revenue"
                style={{ height: `${(d[primaryKey] / max) * 100}%` }}
                title={`Revenue: KES ${d[primaryKey].toLocaleString()}`}
              />
            </div>
            <span className="trend-chart-label">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
