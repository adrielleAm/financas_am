
export function ToggleRow({ label, sub, checked, onChange }) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-medium" style={{ color: "var(--text)" }}>{label}</p>
        {sub && <p className="text-[12px]" style={{ color: "var(--text2)" }}>{sub}</p>}
      </div>
      <button
        role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className="relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200"
        style={{ background: checked ? "var(--primary)" : "var(--border)" }}
      >
        <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200" style={{ left: checked ? 22 : 2 }} />
      </button>
    </div>
  );
}
