export function ProgressBar({ pct, tone }) {
  const clamped = Math.min(pct, 1);
  const finalTone = tone || (pct >= 1 ? "danger" : pct >= 0.8 ? "warning" : "success");
  return (
    <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "var(--bg)" }}>
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{ width: `${clamped * 100}%`, background: `var(--${finalTone})` }}
      />
    </div>
  );
}