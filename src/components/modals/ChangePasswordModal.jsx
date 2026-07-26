import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { translateAuthError } from "@/utils/helpers";
export function ChangePasswordModal({ open, onClose, email, auth, onSuccess }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (open) { setCurrent(""); setNext(""); setConfirm(""); setError(""); } }, [open]);
  if (!open) return null;

  const submit = async () => {
    setError("");
    if (!current) { setError("Digite sua senha atual."); return; }
    if (next.length < 6) { setError("A nova senha precisa ter pelo menos 6 caracteres."); return; }
    if (next !== confirm) { setError("As senhas não coincidem."); return; }
    setLoading(true);
    const reauthError = await auth.reauthenticate(email, current);
    if (reauthError) { setLoading(false);   setError(reauthError.includes("Invalid login credentials") ? "Senha atual incorreta." : translateAuthError(reauthError)); return; }
    const updateError = await auth.updatePassword(next);
    setLoading(false);
    if (updateError) { setError(translateAuthError(updateError)); return; }
    onSuccess();
  };

  return (
    <ModalShell onClose={onClose} title="Alterar senha">
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Senha atual</label>
      <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)}
        className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Nova senha</label>
      <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)}
        className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Confirmar nova senha</label>
      <input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
        className="mb-2 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />
      <p className="mb-4 text-[11.5px]" style={{ color: "var(--text2)" }}>Mínimo de 6 caracteres.</p>
      {error && <p className="mb-4 text-[12.5px]" style={{ color: "var(--danger)" }}>{error}</p>}
      <button onClick={submit} disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:opacity-60" style={{ background: "var(--primary)" }}>
        {loading ? <Loader2 size={18} className="animate-spin" /> : "Salvar nova senha"}
      </button>
    </ModalShell>
  );
}