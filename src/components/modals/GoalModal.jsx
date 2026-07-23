import { sanitizeAmountInput, generateId } from "@/utils/helpers";
import { useState, useEffect } from "react";


export function GoalModal({ open, onClose, onSave }) {
  const [name, setName] = useState(""); const [target, setTarget] = useState(""); const [deadline, setDeadline] = useState("");
  useEffect(() => { if (open) { setName(""); setTarget(""); setDeadline(""); } }, [open]);
  if (!open) return null;
  const canSave = name.trim() && Number(target.replace(",", ".")) > 0;
  return (
    <ModalShell onClose={onClose} title="Nova meta">
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Nome da meta</label>
      <input placeholder="Ex.: Viagem para o Nordeste" value={name} onChange={(e) => setName(e.target.value)}
        className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Valor alvo</label>
      <div className="mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-3" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
        <span className="text-[15px] font-medium" style={{ color: "var(--text2)" }}>R$</span>
        <input inputMode="decimal" placeholder="0,00" value={target} onChange={(e) => setTarget(sanitizeAmountInput(e.target.value))}
          className="w-full bg-transparent text-[18px] font-semibold outline-none" style={{ color: "var(--text)" }} />
      </div>
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Prazo (opcional)</label>
      <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)}
        className="mb-5 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />
      <button disabled={!canSave} onClick={() => canSave && onSave({ id: generateId(), name: name.trim(), target: Number(target.replace(",", ".")), saved: 0, deadline: deadline || null })}
        className="w-full rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:opacity-40" style={{ background: "var(--primary)" }}>
        Criar meta
      </button>
    </ModalShell>
  );
}
