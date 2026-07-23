import { PlusCircle, Trash2, AlertTriangle, Target } from "lucide-react";
import { fmt } from "@/utils/format";
import { catById } from "@/constants/categories";
import { Card } from "@/components/cards/Card";
import { BudgetModal } from "@/components/modals/BudgetModal";
import { IconBadge } from "@/components/common/IconBadge";
import { ProgressBar } from "@/components/common/ProgressBar";
import { Tag } from "@/components/common/Tag";
import { EmptyState } from "@/components/common/EmptyState";

export function BudgetsScreen({ progress, onAdd, onDelete }) {
  return (
    <div className="space-y-3">
      <button onClick={onAdd} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-[13.5px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--primary)" }}>
        <PlusCircle size={16} /> Novo orçamento
      </button>
      {progress.length === 0 ? (
        <Card><EmptyState Icon={Target} title="Nenhum orçamento ainda" sub="Defina limites mensais por categoria para manter o controle." /></Card>
      ) : progress.map((b) => {
        const cat = catById(b.category);
        return (
          <Card key={b.id} pad="p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2.5"><IconBadge Icon={cat.icon} tone={cat.color} size={32} /><span className="text-[14px] font-medium" style={{ color: "var(--text)" }}>{cat.label}</span></div>
              <div className="flex items-center gap-2">
                {b.pct >= 1 && <Tag tone="danger"><AlertTriangle size={10} />Estourou</Tag>}
                <button onClick={() => onDelete(b)} aria-label="Remover orçamento" className="rounded-lg p-1.5 hover:bg-[var(--danger)]/10"><Trash2 size={14} style={{ color: "var(--text2)" }} /></button>
              </div>
            </div>
            <ProgressBar pct={b.pct} />
            <div className="mt-1.5 flex justify-between text-[12.5px]" style={{ color: "var(--text2)" }}>
              <span>{fmt(b.spent)} gastos</span><span>limite {fmt(b.limit)}</span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}