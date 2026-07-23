import { TrendingDown, TrendingUp, PiggyBank } from "lucide-react";
import { Card } from "../cards/Card";
import { fmt } from "../../utils/format";
import { Eye, EyeOff } from "lucide-react";
export function BalanceCard({ hidden, onToggle, saldo, delta }) {
  return (
    <Card pad="p-6" className="relative overflow-hidden border-0" style={{ background: "linear-gradient(135deg, var(--primary) 0%, #1D4ED8 100%)", boxShadow: "0 8px 24px -8px color-mix(in srgb, var(--primary) 55%, transparent)" }}>
      <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-white/5" />
      <div className="relative flex items-center justify-between">
        <span className="text-[13px] font-medium text-white/80">Saldo atual</span>
        <button onClick={onToggle} aria-label={hidden ? "Mostrar saldo" : "Ocultar saldo"} className="rounded-lg p-1.5 text-white/80 transition-colors duration-150 hover:bg-white/15 hover:text-white">
          {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <p className="relative mt-2 text-[34px] font-bold tracking-tight text-white">{hidden ? "R$ • • • • • •" : fmt(saldo)}</p>
      <div className="relative mt-5 flex items-center gap-4 text-[13px] text-white/90">
        <TrendingUp size={14} /> {hidden ? "••••" : `${delta >= 0 ? "+" : "−"}${fmt(Math.abs(delta)).replace("R$", "")}`} este mês
      </div>
    </Card>
  );
}