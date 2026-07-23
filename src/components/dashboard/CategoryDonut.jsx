import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { Inbox } from "lucide-react";
import { Card } from "../cards/Card";
import { SectionHeader } from "../common/SectionHeader";
import { EmptyState } from "../common/EmptyState";
import { fmt, fmtShort } from "../../utils/format";

export function CategoryDonut({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!data.length) return (
    <Card><SectionHeader title="Gastos por categoria" /><EmptyState Icon={Inbox} title="Sem despesas neste período" /></Card>
  );
  return (
    <Card>
      <SectionHeader title="Gastos por categoria" />
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="relative h-44 w-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="label" innerRadius={54} outerRadius={78} paddingAngle={3} strokeWidth={0} isAnimationActive animationDuration={600}>
                {data.map((d, i) => <Cell key={i} fill={`var(--${d.tone})`} />)}
              </Pie>
              <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 13, color: "var(--text)" }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[11px]" style={{ color: "var(--text2)" }}>Total</span>
            <span className="text-[15px] font-semibold" style={{ color: "var(--text)" }}>{fmtShort(total)}</span>
          </div>
        </div>
        <div className="w-full flex-1 space-y-2.5">
          {data.map((d) => (
            <div key={d.label} className="flex items-center gap-2.5 text-[13px]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: `var(--${d.tone})` }} />
              <span className="flex-1 truncate" style={{ color: "var(--text)" }}>{d.label}</span>
              <span className="tabular-nums" style={{ color: "var(--text2)" }}>{fmt(d.value)}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
