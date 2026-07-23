import { Loader2 } from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";

export function ImportLegacyDataModal({ migration, onImport, onDismiss }) {
  if (!migration.available) return null;
  return (
    <ModalShell onClose={onDismiss} title="Dados salvos neste navegador">
      <p className="mb-5 text-[14px] leading-relaxed" style={{ color: "var(--text2)" }}>
        Encontramos lançamentos salvos localmente neste navegador, de antes do login existir. Quer importar esses dados para a sua conta agora? Essa ação não pode ser desfeita.
      </p>
      <div className="flex gap-3">
        <button onClick={onDismiss} disabled={migration.importing} className="flex-1 rounded-xl border py-3 text-[14px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)] disabled:opacity-50" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
          Ignorar
        </button>
        <button onClick={onImport} disabled={migration.importing} className="flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-semibold text-white transition-transform duration-150 active:scale-[.98] disabled:opacity-70" style={{ background: "var(--primary)" }}>
          {migration.importing ? <Loader2 size={16} className="animate-spin" /> : "Importar dados"}
        </button>
      </div>
    </ModalShell>
  );
}
