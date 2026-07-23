import { PlusCircle, Trash2, CreditCard } from "lucide-react";
import { Card } from "@/components/cards/Card";
import { EmptyState } from "@/components/common/EmptyState";
import { IconBadge } from "@/components/common/IconBadge";
import { computeCardInvoice } from "@/utils/finances";
import { fmt } from  "@/utils/format";

export function CardsScreen({ cards, txs, onAdd, onDelete }) {
  return (
    <div className="space-y-3">
      <button onClick={onAdd} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-[13.5px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--primary)" }}>
        <PlusCircle size={16} /> Novo cartão
      </button>
      {cards.length === 0 ? (
        <Card><EmptyState Icon={CreditCard} title="Nenhum cartão cadastrado" sub="Cadastre um cartão para vincular despesas a ele e ver a fatura em Próximos vencimentos." /></Card>
      ) : cards.map((c) => {
        const invoice = computeCardInvoice(c, txs);
        return (
          <Card key={c.id} pad="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <IconBadge Icon={CreditCard} tone={c.color} size={38} />
                <div>
                  <p className="text-[14px] font-medium" style={{ color: "var(--text)" }}>{c.name}</p>
                  <p className="text-[12px]" style={{ color: "var(--text2)" }}>
                    Vence dia {c.dueDay}{c.closingDay ? ` · fecha dia ${c.closingDay}` : ""}
                  </p>
                </div>
              </div>
              <button onClick={() => onDelete(c)} aria-label="Remover cartão" className="rounded-lg p-1.5 hover:bg-[var(--danger)]/10"><Trash2 size={14} style={{ color: "var(--text2)" }} /></button>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl p-3" style={{ background: "var(--bg)" }}>
              <span className="text-[12.5px]" style={{ color: "var(--text2)" }}>Próxima fatura {invoice.estimated && "(estimativa)"}</span>
              <span className="text-[15px] font-semibold tabular-nums" style={{ color: "var(--text)" }}>{fmt(invoice.amount)}</span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}