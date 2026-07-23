import { useState } from "react";
import { PlusCircle, Trash2, Compass, Target } from "lucide-react";
import { fmt } from "@/utils/format";
import { ContributePopover } from "@/components/common/ContributePopover";
import { Card } from "@/components/cards/Card";
import { IconBadge } from "@/components/common/IconBadge";
import { ProgressBar } from "@/components/common/ProgressBar";
import { EmptyState } from "@/components/common/EmptyState";

export function GoalsScreen({ goals, onAdd, onDelete, onContribute }) {
  const [openId, setOpenId] = useState(null);
  return (
    <div className="space-y-3">
      <button onClick={onAdd} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-[13.5px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--primary)" }}>
        <PlusCircle size={16} /> Nova meta
      </button>
      {goals.length === 0 ? (
        <Card><EmptyState Icon={Compass} title="Nenhuma meta ainda" sub="Que tal começar juntando dinheiro para algo especial?" /></Card>
      ) : goals.map((g) => {
        const pct = g.target > 0 ? Math.min(g.saved / g.target, 1) : 0;
        return (
          <Card key={g.id} pad="p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <IconBadge Icon={Target} tone="secondary" size={32} />
                <div>
                  <p className="text-[14px] font-medium" style={{ color: "var(--text)" }}>{g.name}</p>
                  {g.deadline && <p className="text-[12px]" style={{ color: "var(--text2)" }}>até {new Date(g.deadline + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}</p>}
                </div>
              </div>
              <button onClick={() => onDelete(g)} aria-label="Remover meta" className="rounded-lg p-1.5 hover:bg-[var(--danger)]/10"><Trash2 size={14} style={{ color: "var(--text2)" }} /></button>
            </div>
            <ProgressBar pct={pct} tone="secondary" />
            <div className="mt-1.5 flex items-center justify-between text-[12.5px]" style={{ color: "var(--text2)" }}>
              <span>{fmt(g.saved)} de {fmt(g.target)}</span>
              <button onClick={() => setOpenId(openId === g.id ? null : g.id)} className="font-semibold" style={{ color: "var(--primary)" }}>+ Adicionar valor</button>
            </div>
            {openId === g.id && <ContributePopover goal={g} onContribute={onContribute} onClose={() => setOpenId(null)} />}
          </Card>
        );
      })}
    </div>
  );
}