import { useState, useEffect } from "react";
import { CARD_COLORS } from "@/constants/cards";
import { Check } from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { generateId } from "@/utils/helpers";

export function CardModal({ open, onClose, onSave }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("primary");
  const [dueDay, setDueDay] = useState(10);
  const [closingDay, setClosingDay] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) {
      setName("");
      setColor("primary");
      setDueDay(10);
      setClosingDay("");
      setSaving(false);
    }
  }, [open]);
  if (!open) return null;
  const canSave = name.trim().length > 0 && !saving;

  const submit = async () => {
    if (!canSave) return;
    setSaving(true);
    await onSave({
      id: generateId(),
      name: name.trim(),
      color,
      dueDay,
      closingDay: closingDay === "" ? null : closingDay,
    });
    setSaving(false);
  };

  return (
    <ModalShell onClose={onClose} title="Novo cartão">
      <label
        className="mb-1 block text-[12px] font-medium"
        style={{ color: "var(--text2)" }}
      >
        Nome do cartão
      </label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ex.: Nubank, Inter, Itaú..."
        className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[var(--primary)]"
        style={{
          borderColor: "var(--border)",
          background: "var(--bg)",
          color: "var(--text)",
        }}
      />

      <label
        className="mb-1.5 block text-[12px] font-medium"
        style={{ color: "var(--text2)" }}
      >
        Cor
      </label>
      <div className="mb-4 flex gap-2.5">
        {CARD_COLORS.map((bank) => (
          <button
            key={bank.id}
            onClick={() => setColor(bank.color)}
            aria-label={bank.name}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform duration-150"
            style={{
              background: bank.color,
              borderColor: color === bank.color ? "var(--text)" : "transparent",
              transform: color === bank.color ? "scale(1.1)" : "scale(1)",
            }}
            title={bank.name}
          >
            {color === bank.color && (
              <Check size={15} color="white" strokeWidth={3} />
            )}
          </button>
        ))}
      </div>

      <div className="mb-1 grid grid-cols-2 gap-3">
        <div>
          <label
            className="mb-1 block text-[12px] font-medium"
            style={{ color: "var(--text2)" }}
          >
            Dia de vencimento
          </label>
          <input
            type="number"
            min={1}
            max={31}
            value={dueDay}
            onChange={(e) =>
              setDueDay(Math.min(31, Math.max(1, Number(e.target.value) || 1)))
            }
            className="w-full rounded-xl border px-3.5 py-3 text-center text-[14px] outline-none"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg)",
              color: "var(--text)",
            }}
          />
        </div>
        <div>
          <label
            className="mb-1 block text-[12px] font-medium"
            style={{ color: "var(--text2)" }}
          >
            Dia de fechamento
          </label>
          <input
            type="number"
            min={1}
            max={31}
            placeholder="opcional"
            value={closingDay}
            onChange={(e) => {
              const v = e.target.value;
              setClosingDay(
                v === "" ? "" : Math.min(31, Math.max(1, Number(v) || 1)),
              );
            }}
            className="w-full rounded-xl border px-3.5 py-3 text-center text-[14px] outline-none"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg)",
              color: "var(--text)",
            }}
          />
        </div>
      </div>
      <p
        className="mb-5 text-[11.5px] leading-snug"
        style={{ color: "var(--text2)" }}
      >
        Sem o dia de fechamento, o valor mostrado em "Próximos vencimentos" é
        uma estimativa (soma das despesas do cartão no mês). Com ele, o cálculo
        respeita o ciclo real da fatura.
      </p>

      <button
        disabled={!canSave}
        onClick={submit}
        className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:opacity-40"
        style={{ background: "var(--primary)" }}
      >
        {saving ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          "Salvar cartão"
        )}
      </button>
    </ModalShell>
  );
}
