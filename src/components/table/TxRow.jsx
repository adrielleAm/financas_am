import { Layers, Repeat, CreditCard, Copy, Trash2 } from "lucide-react";
import { IconBadge } from "../common/IconBadge";
import { fmt } from "../../utils/format";
import {catById} from "../../constants/categories";
import { fmtDate } from "../../utils/dates";
import { MiniTag } from "../common/MiniTag";

export function TxRow({ tx, onDelete, onDuplicate, cards }) {
  const cat = catById(tx.category);
  const Icon = cat.icon;
  const isIncome = tx.type === "receita";
  const installmentLabel = tx.installmentTotal ? `Parcela ${tx.installmentIndex}/${tx.installmentTotal}` : null;
  const card = tx.cardId ? cards?.find((c) => c.id === tx.cardId) : null;
  return (
    <div className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors duration-150 hover:bg-[var(--bg)]">
      <IconBadge Icon={Icon} tone={isIncome ? "success" : cat.color} size={40} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-[15px] font-medium" style={{ color: "var(--text)" }}>{tx.desc}</p>
          {tx.installmentTotal && <MiniTag Icon={Layers} tone="primary" title={installmentLabel} />}
          {tx.recurringId && <MiniTag Icon={Repeat} tone="secondary" title="Recorrente" />}
          {card && <MiniTag Icon={CreditCard} tone={card.color} title={card.name} />}
        </div>
        <p className="truncate text-[13px]" style={{ color: "var(--text2)" }}>
          {cat.label} · {fmtDate(tx.date)}{installmentLabel ? ` · ${installmentLabel}` : ""}{tx.recurringId ? " · Recorrente" : ""}{card ? ` · ${card.name}` : ""}
        </p>
      </div>
      <span className="text-[15px] font-semibold tabular-nums" style={{ color: isIncome ? "var(--success)" : "var(--text)" }}>
        {isIncome ? "+" : "−"} {fmt(tx.amount)}
      </span>
      <div className="ml-1 flex items-center opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
        {onDuplicate && (
          <button onClick={() => onDuplicate(tx)} aria-label={`Duplicar ${tx.desc}`} className="rounded-lg p-1.5 hover:bg-[var(--primary)]/10">
            <Copy size={14} style={{ color: "var(--text2)" }} />
          </button>
        )}
        {onDelete && (
          <button onClick={() => onDelete(tx)} aria-label={`Excluir ${tx.desc}`} className="rounded-lg p-1.5 hover:bg-[var(--danger)]/10">
            <Trash2 size={14} style={{ color: "var(--danger)" }} />
          </button>
        )}
      </div>
    </div>
  );
}
