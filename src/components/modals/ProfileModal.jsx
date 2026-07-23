import { initials } from "@/utils/helpers";
import { useState, useEffect } from "react";
import { ModalShell } from "@/components/modals/ModalShell";


export function ProfileModal({ open, onClose, profile, onSave }) {
  const [name, setName] = useState(profile.name);
  useEffect(() => { if (open) setName(profile.name); }, [open, profile]);
  if (!open) return null;
  const canSave = name.trim().length > 0;
  return (
    <ModalShell onClose={onClose} title="Editar perfil">
      <div className="mb-5 flex justify-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full text-[20px] font-semibold text-white" style={{ background: "var(--primary)" }}>{initials(name)}</div>
      </div>
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Nome</label>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome"
        className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>E-mail da conta</label>
      <input value={profile.email} disabled readOnly
        className="mb-5 w-full cursor-not-allowed rounded-xl border px-3.5 py-3 text-[14px] outline-none" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text2)" }} />
      <button disabled={!canSave} onClick={() => canSave && onSave({ name: name.trim() })}
        className="w-full rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:opacity-40" style={{ background: "var(--primary)" }}>
        Salvar
      </button>
      <p className="mt-3 text-center text-[11.5px]" style={{ color: "var(--text2)" }}>O e-mail é o mesmo usado para entrar na conta e não pode ser alterado por aqui.</p>
    </ModalShell>
  );
}
