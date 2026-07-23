import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card } from "@/components/cards/Card";
import { SectionHeader } from "@/components/common/SectionHeader";
import { fmtShort, fmt } from "@/utils/format";
export function EvolutionChart({ data }) {
  return (
    <Card>
      <SectionHeader title="Evolução financeira" />
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="m" tick={{ fontSize: 12, fill: "var(--text2)" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "var(--text2)" }} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={44} />
            <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 13, color: "var(--text)" }} />
            <Line type="monotone" dataKey="receita" stroke="var(--success)" strokeWidth={2.5} dot={false} isAnimationActive animationDuration={700} name="Receita" />
            <Line type="monotone" dataKey="despesa" stroke="var(--danger)" strokeWidth={2.5} dot={false} isAnimationActive animationDuration={700} name="Despesa" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex items-center gap-4 text-[12px]" style={{ color: "var(--text2)" }}>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: "var(--success)" }} />Receita</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: "var(--danger)" }} />Despesa</span>
      </div>
    </Card>
  );
}