import { useState } from "react";
import { X } from "lucide-react";
import { useEscapeClose } from "@/hooks/useEscapeClose";
import { sanitizeAmountInput } from "@/utils/helpers";
export function ContributePopover({ goal, onContribute, onClose }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  useEscapeClose(true, onClose);

  const submit = () => {
    const n = Number(value.replace(",", "."));
    if (!(n > 0)) { setError(true); return; }
    onContribute(goal.id, n);
    onClose();
  };

  return (
    <div className="mt-3 rounded-xl border p-2.5" style={{ borderColor: error ? "var(--danger)" : "var(--border)", background: "var(--bg)" }}>
      <div className="flex items-center gap-2">
        <span className="pl-1 text-[13px] font-medium" style={{ color: "var(--text2)" }}>R$</span>
        <input
          autoFocus inputMode="decimal" placeholder="0,00" value={value}
          onChange={(e) => { setValue(sanitizeAmountInput(e.target.value)); setError(false); }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          className="w-full bg-transparent text-[14px] font-semibold outline-none" style={{ color: "var(--text)" }}
        />
        <button onClick={submit} className="rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-white" style={{ background: "var(--secondary)" }}>Adicionar</button>
        <button onClick={onClose} aria-label="Cancelar" className="rounded-lg p-1.5"><X size={15} style={{ color: "var(--text2)" }} /></button>
      </div>
      {error && <p className="mt-1.5 pl-1 text-[12px]" style={{ color: "var(--danger)" }}>Digite um valor válido maior que zero.</p>}
    </div>
  );
}