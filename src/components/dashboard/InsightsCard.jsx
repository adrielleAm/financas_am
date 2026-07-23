
import { Sparkles } from "lucide-react";
import { Card } from "../cards/Card";
import { IconBadge } from "../common/IconBadge";
export function InsightsCard({ insights }) {
  if (!insights.length) return null;
  return (
    <Card>
      <div className="mb-3 flex items-center gap-2">
        <Sparkles size={16} style={{ color: "var(--primary)" }} />
        <h2 className="text-[15px] font-semibold" style={{ color: "var(--text)" }}>Insights do mês</h2>
      </div>
      <div className="space-y-2.5">
        {insights.map((ins) => (
          <div key={ins.id} className="flex items-start gap-3 rounded-xl p-2.5" style={{ background: "var(--bg)" }}>
            <IconBadge Icon={ins.Icon} tone={ins.tone} size={32} />
            <p className="pt-1.5 text-[13.5px] leading-snug" style={{ color: "var(--text)" }}>{ins.text}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}