
export function Stepper({ value, setValue, min = 2, max = 24 }) {
  return (
    <div className="flex items-center gap-3">
      <button onClick={() => setValue(Math.max(min, value - 1))} className="flex h-9 w-9 items-center justify-center rounded-lg border text-[16px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>−</button>
      <span className="w-10 text-center text-[15px] font-semibold tabular-nums" style={{ color: "var(--text)" }}>{value}x</span>
      <button onClick={() => setValue(Math.min(max, value + 1))} className="flex h-9 w-9 items-center justify-center rounded-lg border text-[16px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>+</button>
    </div>
  );
}
