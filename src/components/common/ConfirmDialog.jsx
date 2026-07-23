import { ModalShell } from "@/components/modals/ModalShell";
/** Confirmação antes de qualquer exclusão destrutiva (lançamento, orçamento,
    meta). Reaproveita o ModalShell, então já fecha com Esc e prende o foco. */



export function ConfirmDialog({ state, onCancel }) {
  if (!state) return null;
  return (
    <ModalShell onClose={onCancel} title={state.title}>
      <p className="mb-5 text-[14px] leading-relaxed" style={{ color: "var(--text2)" }}>{state.message}</p>
      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 rounded-xl border py-3 text-[14px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
          Cancelar
        </button>
        <button
          onClick={() => { state.onConfirm(); onCancel(); } }
          className="flex-1 rounded-xl py-3 text-[14px] font-semibold text-white transition-transform duration-150 active:scale-[.98]"
          style={{ background: state.tone === "primary" ? "var(--primary)" : "var(--danger)" }}
        >
          {state.confirmLabel || "Excluir"}
        </button>
      </div>
    </ModalShell>
  );
}
