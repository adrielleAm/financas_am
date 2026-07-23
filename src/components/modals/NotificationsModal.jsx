import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { ModalShell } from "./ModalShell";
import { ToggleRow } from "../table/ToggleRow";
import { notificationsSupported, requestNotificationPermission } from "../../utils/notifications";

export function NotificationsModal({ open, onClose, notifications, onSave, onTest }) {
  const [permission, setPermission] = useState("default");
  const [budgetAlerts, setBudgetAlerts] = useState(notifications.budgetAlerts);
  const [insightAlerts, setInsightAlerts] = useState(notifications.insightAlerts);

  useEffect(() => {
    if (open) {
      setBudgetAlerts(notifications.budgetAlerts);
      setInsightAlerts(notifications.insightAlerts);
      setPermission(notificationsSupported() ? Notification.permission : "unsupported");
    }
  }, [open, notifications]);

  if (!open) return null;

  const handleEnable = async () => setPermission(await requestNotificationPermission());
  const save = () => onSave({ budgetAlerts, insightAlerts });

  return (
    <ModalShell onClose={onClose} title="Notificações">
      {permission === "unsupported" ? (
        <p className="mb-4 text-[13px] leading-relaxed" style={{ color: "var(--text2)" }}>
          Este navegador não tem suporte a notificações do sistema. Os alertas abaixo ainda aparecem como avisos dentro do app.
        </p>
      ) : permission !== "granted" ? (
        <div className="mb-4 rounded-xl p-3.5" style={{ background: "var(--bg)" }}>
          <p className="text-[13px] leading-relaxed" style={{ color: "var(--text)" }}>Ative as notificações do navegador para receber estes alertas mesmo com o app em segundo plano.</p>
          <button onClick={handleEnable} disabled={permission === "denied"} className="mt-3 rounded-xl px-4 py-2 text-[13px] font-semibold text-white transition-transform duration-150 active:scale-95 disabled:opacity-50" style={{ background: "var(--primary)" }}>
            {permission === "denied" ? "Bloqueado pelo navegador" : "Ativar notificações"}
          </button>
          {permission === "denied" && <p className="mt-2 text-[12px]" style={{ color: "var(--text2)" }}>Você bloqueou as notificações para este site. Para ativar, habilite manualmente nas configurações do navegador.</p>}
        </div>
      ) : (
        <div className="mb-4 flex items-center gap-2 rounded-xl p-3" style={{ background: "var(--bg)" }}>
          <IconBadge Icon={Check} tone="success" size={26} />
          <span className="text-[13px] font-medium" style={{ color: "var(--text)" }}>Notificações ativadas neste navegador</span>
        </div>
      )}

      <div className="divide-y" style={{ borderColor: "var(--border)" }}>
        <ToggleRow label="Orçamento estourado" sub="Avisar quando uma categoria passar do limite definido" checked={budgetAlerts} onChange={setBudgetAlerts} />
        <ToggleRow label="Insights do mês" sub="Avisar sobre mudanças relevantes nos seus gastos" checked={insightAlerts} onChange={setInsightAlerts} />
      </div>

      <button onClick={onTest} className="mt-5 w-full rounded-xl border py-3 text-[13.5px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
        Enviar notificação de teste
      </button>
      <button onClick={save} className="mt-3 w-full rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150" style={{ background: "var(--primary)" }}>
        Salvar preferências
      </button>
    </ModalShell>
  );
}