export default function ProgressSteps({ steps, current }) {
  return (
    <div className="progress-steps">
      {steps.map((label, i) => (
        <div className="progress-steps-item" key={label} style={{ display: "flex", alignItems: "center" }}>
          <div className={`progress-step ${i < current ? "done" : i === current ? "current" : ""}`}>
            <span className="progress-step-dot">{i < current ? "✓" : i + 1}</span>
            <span className="progress-step-label">{label}</span>
          </div>
          {i < steps.length - 1 && <span className="progress-step-line" />}
        </div>
      ))}
    </div>
  );
}
