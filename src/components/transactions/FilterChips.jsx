const RANGES = [
  { id: "today", label: "Hoje" }, { id: "week", label: "Esta semana" },
  { id: "month", label: "Este mês" }, { id: "custom", label: "Personalizado" },
];

export function FilterChips({ range, setRange, customFrom, customTo, setCustomFrom, setCustomTo }) {
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {RANGES.map((r) => {
          const active = range === r.id;
          return (
            <button
              key={r.id} onClick={() => setRange(r.id)}
              className="rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-150"
              style={{
                borderColor: active ? "var(--primary)" : "var(--border)",
                background: active ? "var(--primarySoft)" : "var(--surface)",
                color: active ? "var(--primary)" : "var(--text2)",
              }}
            >
              {r.label}
            </button>
          );
        })}
      </div>
      {range === "custom" && (
        <div className="mt-2.5 flex items-center gap-2">
          <input type="date" value={customFrom || ""} onChange={(e) => setCustomFrom(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-[12.5px] outline-none" style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }} />
          <span className="text-[12px]" style={{ color: "var(--text2)" }}>até</span>
          <input type="date" value={customTo || ""} onChange={(e) => setCustomTo(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-[12.5px] outline-none" style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }} />
        </div>
      )}
    </div>
  );
}
