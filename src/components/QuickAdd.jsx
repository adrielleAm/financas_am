import { useEffect, useState, useRef } from "react";
import { Check, Layers, Plus, Repeat } from "lucide-react";
import { ModalShell } from "../components/modals/ModalShell";
import { Stepper } from "../components/common/Stepper";
import { fmt } from "../utils/format";
import { CATEGORIES } from "../constants/categories";
import { generateInstallments } from "../utils/finances";
import {
  resolveColor,
  generateId,
  monthKey,
  sanitizeAmountInput,
} from "../utils/helpers";
import { todayISO } from "../utils/dates";

export function QuickAdd({ open, onClose, onSave, defaultType, cards }) {
  const [type, setType] = useState(defaultType || "despesa");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("alimentacao");
  const [mode, setMode] = useState("unico"); // unico | parcelado | recorrente
  const [installments, setInstallments] = useState(2);
  const [dayOfMonth, setDayOfMonth] = useState(new Date().getDate());
  const [cardId, setCardId] = useState(null);
  const [date, setDate] = useState(todayISO());
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setType(defaultType || "despesa");
      setAmount("");
      setDesc("");
      setCategory("alimentacao");
      setMode("unico");
      setInstallments(2);
      setDayOfMonth(new Date().getDate());
      setCardId(null);
      setDate(todayISO()); setMode("unico"); setInstallments(2); setDayOfMonth(new Date().getDate()); setCardId(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open, defaultType]);

  if (!open) return null;
  const canSave =
    amount && Number(amount.replace(",", ".")) > 0 && desc.trim().length > 0;

  const submit = () => {
    if (!canSave) return;
    const amt = Number(amount.replace(",", "."));
    const base = {
      category,
      desc: desc.trim(),
      amount: amt,
      date: date,
      ...(type === "despesa" && cardId ? { cardId } : {}),
    };
    if (type === "despesa" && mode === "parcelado" && installments > 1) {
      onSave({
        kind: "installments",
        list: generateInstallments(base, installments),
        message: `Compra parcelada em ${installments}x`,
      });
    } else if (mode === "recorrente") {
      const rule = {
        id: generateId(),
        type,
        category,
        desc: desc.trim(),
        amount: amt,
        dayOfMonth,
        lastGenerated: monthKey(new Date()),
        active: true,
      };
      const first = {
        id: generateId(),
        type,
        category,
        desc: desc.trim(),
        amount: amt,
        date: date,
        recurringId: rule.id,
      };
      onSave({
        kind: "recurring",
        list: [first],
        rule,
        message: "Lançamento recorrente criado",
      });
    } else {
      onSave({
        kind: "single",
        list: [{ id: generateId(), type, ...base }],
        message:
          type === "receita" ? "Receita adicionada" : "Despesa adicionada",
      });
    }
  };

  return (
    <ModalShell onClose={onClose} title="Nova movimentação">
      <div
        className="mb-4 flex rounded-xl p-1"
        style={{ background: "var(--bg)" }}
      >
        {[
          { id: "despesa", label: "Despesa" },
          { id: "receita", label: "Receita" },
        ].map((opt) => (
          <button
            key={opt.id}
            onClick={() => {
              setType(opt.id);
              if (opt.id === "receita") {
                setCardId(null);
                if (mode === "parcelado") setMode("unico");
              }
            }}
            className="flex-1 rounded-lg py-2 text-[13px] font-semibold transition-all duration-200"
            style={{
              background: type === opt.id ? "var(--surface)" : "transparent",
              color:
                type === opt.id
                  ? opt.id === "receita"
                    ? "var(--success)"
                    : "var(--danger)"
                  : "var(--text2)",
              boxShadow:
                type === opt.id ? "0 1px 3px rgba(15,23,42,0.08)" : "none",
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <label
        className="mb-1 block text-[12px] font-medium"
        style={{ color: "var(--text2)" }}
      >
        Valor {mode === "parcelado" ? "total" : ""}
      </label>
      <div
        className="mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-3"
        style={{ borderColor: "var(--border)", background: "var(--bg)" }}
      >
        <span
          className="text-[15px] font-medium"
          style={{ color: "var(--text2)" }}
        >
          R$
        </span>
        <input
          ref={inputRef}
          inputMode="decimal"
          placeholder="0,00"
          value={amount}
          onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
          className="w-full bg-transparent text-[20px] font-semibold outline-none"
          style={{ color: "var(--text)" }}
        />
      </div>

      <label
        className="mb-1 block text-[12px] font-medium"
        style={{ color: "var(--text2)" }}
      >
        Descrição
      </label>
      <input
        placeholder="Ex.: Supermercado"
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[var(--primary)]"
        style={{
          borderColor: "var(--border)",
          background: "var(--bg)",
          color: "var(--text)",
        }}
      />
      <label
        className="mb-1 block text-[12px] font-medium"
        style={{ color: "var(--text2)" }}
      >
        Data
      </label>
      <input
        type="date"
        value={date}
        max={todayISO()}
        onChange={(e) => setDate(e.target.value)}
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
        Categoria
      </label>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {CATEGORIES.map((c) => {
          const Icon = c.icon,
            active = category === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className="flex min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-1 py-2.5 transition-all duration-150"
              style={{
                borderColor: active ? `var(--${c.color})` : "var(--border)",
                background: active
                  ? `color-mix(in srgb, var(--${c.color}) 12%, transparent)`
                  : "var(--bg)",
              }}
            >
              <Icon
                size={17}
                className="shrink-0"
                style={{ color: active ? `var(--${c.color})` : "var(--text2)" }}
              />
              <span
                className="w-full truncate text-center text-[11px] font-medium leading-tight"
                style={{ color: active ? `var(--${c.color})` : "var(--text2)" }}
              >
                {c.label}
              </span>
            </button>
          );
        })}
      </div>

      {type === "despesa" && mode !== "recorrente" && cards.length > 0 && (
        <>
          <label
            className="mb-1.5 block text-[12px] font-medium"
            style={{ color: "var(--text2)" }}
          >
            Cartão (opcional)
          </label>
          <div className="mb-4 flex flex-wrap gap-2">
            <button
              onClick={() => setCardId(null)}
              className="rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-150"
              style={{
                borderColor: !cardId ? "var(--primary)" : "var(--border)",
                background: !cardId ? "var(--primarySoft)" : "var(--bg)",
                color: !cardId ? "var(--primary)" : "var(--text2)",
              }}
            >
              Nenhum
            </button>
            {cards.map((c) => {
              const active = cardId === c.id;
              const colorVar = resolveColor(c.color);
              return (
                <button
                  key={c.id}
                  onClick={() => setCardId(c.id)}
                  className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-150"
                  style={{
                    borderColor: active ? colorVar : "var(--border)",
                    background: active
                      ? `color-mix(in srgb, ${colorVar} 14%, transparent)`
                      : "var(--bg)",
                    color: active ? colorVar : "var(--text2)",
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: colorVar }}
                  />
                  {c.name}
                </button>
              );
            })}
          </div>
        </>
      )}

      <label
        className="mb-1.5 block text-[12px] font-medium"
        style={{ color: "var(--text2)" }}
      >
        Repetição
      </label>
      <div className="mb-2 grid grid-cols-3 gap-2">
        {[
          { id: "unico", label: "Único", Icon: Check },
          {
            id: "parcelado",
            label: "Parcelar",
            Icon: Layers,
            disabled: type !== "despesa",
          },
          { id: "recorrente", label: "Recorrente", Icon: Repeat },
        ].map((opt) => {
          const active = mode === opt.id;
          return (
            <button
              key={opt.id}
              disabled={opt.disabled}
              onClick={() => setMode(opt.id)}
              className="flex min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-1 py-2.5 transition-all duration-150 disabled:opacity-30"
              style={{
                borderColor: active ? "var(--primary)" : "var(--border)",
                background: active ? "var(--primarySoft)" : "var(--bg)",
              }}
            >
              <opt.Icon
                size={17}
                className="shrink-0"
                style={{ color: active ? "var(--primary)" : "var(--text2)" }}
              />
              <span
                className="w-full truncate text-center text-[11px] font-medium leading-tight"
                style={{ color: active ? "var(--primary)" : "var(--text2)" }}
              >
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>

      {mode === "parcelado" && (
        <div
          className="mb-3 flex items-center justify-between rounded-xl p-3"
          style={{ background: "var(--bg)" }}
        >
          <div>
            <p
              className="text-[13px] font-medium"
              style={{ color: "var(--text)" }}
            >
              Número de parcelas
            </p>
            {amount && (
              <p className="text-[12px]" style={{ color: "var(--text2)" }}>
                {installments}x de{" "}
                {fmt(Number(amount.replace(",", ".")) / installments)}
              </p>
            )}
          </div>
          <Stepper value={installments} setValue={setInstallments} />
        </div>
      )}
      {mode === "recorrente" && (
        <div
          className="mb-3 rounded-xl p-3"
          style={{ background: "var(--bg)" }}
        >
          <div className="flex items-center justify-between">
            <p
              className="text-[13px] font-medium"
              style={{ color: "var(--text)" }}
            >
              Repete todo dia
            </p>
            <input
              type="number"
              min={1}
              max={31}
              value={dayOfMonth}
              onChange={(e) =>
                setDayOfMonth(
                  Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                )
              }
              className="w-16 rounded-lg border px-2 py-1.5 text-center text-[14px] outline-none"
              style={{
                borderColor: "var(--border)",
                background: "var(--surface)",
                color: "var(--text)",
              }}
            />
          </div>
          {dayOfMonth > 28 && (
            <p
              className="mt-2 text-[11.5px] leading-snug"
              style={{ color: "var(--text2)" }}
            >
              Em meses mais curtos, o lançamento cai automaticamente no último
              dia do mês.
            </p>
          )}
        </div>
      )}

      <button
        onClick={submit}
        disabled={!canSave}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-40"
        style={{ background: "var(--primary)" }}
      >
        <Plus size={17} /> Salvar movimentação
      </button>
    </ModalShell>
  );
}
