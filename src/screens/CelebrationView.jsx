import { useEffect, useMemo } from "react";
import { Check } from "lucide-react";
const CONFETTI_COLORS = ["primary", "secondary", "success", "warning", "danger"];

export function CelebrationView({ name, onDone }) {
  const pieces = useMemo(() => Array.from({ length: 18 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.35,
    duration: 1.1 + Math.random() * 0.7,
    size: 6 + Math.random() * 6,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  })), []);

  useEffect(() => {
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden text-center">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48">
        {pieces.map((p) => (
          <span
            key={p.id}
            className="absolute rounded-sm"
            style={{
              left: `${p.left}%`, top: 0, width: p.size, height: p.size, background: `var(--${p.color})`,
              animation: `confettiFall ${p.duration}s ease-in ${p.delay}s forwards`,
            }}
          />
        ))}
      </div>
      <div className="mb-5 flex h-24 w-24 animate-[fadeSlideIn_.35s_ease] items-center justify-center rounded-full" style={{ background: "var(--primarySoft)" }}>
        <Check size={44} strokeWidth={3} style={{ color: "var(--primary)" }} />
      </div>
      <h2 className="mb-2 text-[22px] font-bold" style={{ color: "var(--text)" }}>Tudo pronto{name ? `, ${name}` : ""}!</h2>
      <p className="max-w-xs text-[14.5px] leading-relaxed" style={{ color: "var(--text2)" }}>Sua conta está pronta. Bora organizar suas finanças?</p>
      <button onClick={onDone} className="mt-6 rounded-xl px-6 py-3 text-[14px] font-semibold text-white transition-transform duration-150 active:scale-[.98]" style={{ background: "var(--primary)" }}>
        Começar
      </button>
    </div>
  );
}