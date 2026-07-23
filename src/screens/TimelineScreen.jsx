import { useMemo } from "react";
import { CalendarRange } from "lucide-react";
import { fmt } from "@/utils/format";
import { Card } from "@/components/cards/Card";
import { TxRow } from "@/components/table/TxRow";
import { EmptyState } from "@/components/common/EmptyState";

export function TimelineScreen({ txs, cards }) {
  const grouped = useMemo(() => {
    const byDay = {};
    [...txs].sort((a, b) => (a.date < b.date ? 1 : -1)).forEach((t) => { (byDay[t.date] ||= []).push(t); });
    return Object.entries(byDay);
  }, [txs]);

  if (!grouped.length) return <Card><EmptyState Icon={CalendarRange} title="Sem lançamentos para exibir" /></Card>;

  return (
    <div className="relative pl-5">
      <div className="absolute bottom-2 left-[7px] top-2 w-px" style={{ background: "var(--border)" }} />
      <div className="space-y-6">
        {grouped.map(([date, list]) => {
          const net = list.reduce((s, t) => s + (t.type === "receita" ? t.amount : -t.amount), 0);
          return (
            <div key={date} className="relative">
              <span className="absolute -left-5 top-1.5 h-3.5 w-3.5 rounded-full border-2" style={{ borderColor: "var(--primary)", background: "var(--bg)" }} />
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[13px] font-semibold" style={{ color: "var(--text)" }}>{new Date(date + "T00:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "short" })}</p>
                <span className="text-[12.5px] font-semibold tabular-nums" style={{ color: net >= 0 ? "var(--success)" : "var(--danger)" }}>{net >= 0 ? "+" : "−"} {fmt(Math.abs(net))}</span>
              </div>
              <Card pad="p-2">
                <div className="space-y-0.5">
                  {list.map((tx) => <TxRow key={tx.id} tx={tx} cards={cards} />)}
                </div>
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}
