import { Calendar, CreditCard } from "lucide-react";
import { fmt } from "@/utils/format";
import { Card } from "@/components/cards/Card";
import { IconBadge } from "@/components/common/IconBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { SectionHeader } from "@/components/common/SectionHeader";
export function UpcomingCard({ items }) {
  return (
    <Card>
      <SectionHeader title="Próximos vencimentos" />
      {items.length === 0 ? (
        <EmptyState Icon={Calendar} title="Nenhum vencimento próximo" sub="Contas recorrentes e faturas de cartão aparecem aqui automaticamente." />
      ) : (
        <div className="space-y-1">
          {items.map((u) => (
            <div key={u.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors duration-150 hover:bg-[var(--bg)]">
              <IconBadge Icon={u.kind === "card" ? CreditCard : Calendar} tone={u.kind === "card" ? u.color : "warning"} size={38} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium" style={{ color: "var(--text)" }}>{u.name}</p>
                <p className="truncate text-[12px]" style={{ color: "var(--text2)" }}>Vence em {u.due}{u.estimated ? " · estimativa" : ""}</p>
              </div>
              <span className="text-[14px] font-semibold tabular-nums" style={{ color: "var(--text)" }}>{fmt(u.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
