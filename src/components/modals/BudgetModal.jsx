import { sanitizeAmountInput, generateId } from "@/utils/helpers";
import { useState, useEffect } from "react";
import { CATEGORIES } from "@/constants/categories";
import { ModalShell } from "@/components/modals/ModalShell";


export function BudgetModal({ open, onClose, onSave, existingCategories }) {
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState("");
  useEffect(() => { if (open) { setCategory(CATEGORIES.find((c) => !existingCategories.includes(c.id))?.id || ""); setLimit(""); } }, [open]);
  if (!open) return null;
  const canSave = category && Number(limit.replace(",", ".")) > 0;
  return (
    <ModalShell onClose={onClose} title="Novo orçamento">
      <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Categoria</label>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {CATEGORIES.map((c) => {
          const Icon = c.icon, active = category === c.id, taken = existingCategories.includes(c.id);
          return (
            <button key={c.id} disabled={taken} onClick={() => setCategory(c.id)}
              className="flex min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-1 py-2.5 transition-all duration-150 disabled:opacity-30"
              style={{ borderColor: active ? `var(--${c.color})` : "var(--border)", background: active ? `color-mix(in srgb, var(--${c.color}) 12%, transparent)` : "var(--bg)" }}>
              <Icon size={17} className="shrink-0" style={{ color: active ? `var(--${c.color})` : "var(--text2)" }} />
              <span className="w-full truncate text-center text-[11px] font-medium leading-tight" style={{ color: active ? `var(--${c.color})` : "var(--text2)" }}>{c.label}</span>
            </button>
          );
        })}
      </div>
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Limite mensal</label>
      <div className="mb-5 flex items-center gap-2 rounded-xl border px-3.5 py-3" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
        <span className="text-[15px] font-medium" style={{ color: "var(--text2)" }}>R$</span>
        <input inputMode="decimal" placeholder="0,00" value={limit} onChange={(e) => setLimit(sanitizeAmountInput(e.target.value))}
          className="w-full bg-transparent text-[18px] font-semibold outline-none" style={{ color: "var(--text)" }} />
      </div>
      <button disabled={!canSave} onClick={() => canSave && onSave({ id: generateId(), category, limit: Number(limit.replace(",", ".")) })}
        className="w-full rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:opacity-40" style={{ background: "var(--primary)" }}>
        Salvar orçamento
      </button>
    </ModalShell>
  );
}
