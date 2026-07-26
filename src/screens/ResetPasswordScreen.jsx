import { useState } from "react";
import { Loader2, Check } from "lucide-react";
import { AtlasMark } from "@/components/common/AtlasMark";
import { IconBadge } from "@/components/common/IconBadge";
import { translateAuthError } from "@/utils/helpers";
export function ResetPasswordScreen({ auth }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) { setError("A senha precisa ter pelo menos 6 caracteres."); return; }
    if (password !== confirm) { setError("As senhas não coincidem."); return; }
    setLoading(true);
    const errMsg = await auth.updatePassword(password);
    setLoading(false);
    if (errMsg) { setError(translateAuthError(errMsg)); return; }
    setDone(true);
  };

  if (done) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center" style={{ background: "#F8FAFC" }}>
        <IconBadge Icon={Check} tone="success" size={56} />
        <h1 className="text-[20px] font-bold" style={{ color: "#0F172A" }}>Senha redefinida</h1>
        <p className="max-w-xs text-[14px] leading-relaxed" style={{ color: "#64748B" }}>Sua nova senha já está ativa. Você já está conectado(a) — pode continuar normalmente.</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12" style={{ background: "#F8FAFC" }}>
      <div className="mb-8 flex flex-col items-center gap-3">
        <AtlasMark size={64} radius={18} />
        <div className="text-center">
          <h1 className="text-[20px] font-bold" style={{ color: "#0F172A" }}>Defina uma nova senha</h1>
          <p className="text-[13px]" style={{ color: "#64748B" }}>Você veio pelo link de recuperação enviado por e-mail</p>
        </div>
      </div>
      <form onSubmit={submit} className="w-full max-w-sm">
        <label className="mb-1 block text-[12px] font-medium" style={{ color: "#64748B" }}>Nova senha</label>
        <input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none" style={{ borderColor: "#E2E8F0", background: "#FFFFFF", color: "#0F172A" }} />
        <label className="mb-1 block text-[12px] font-medium" style={{ color: "#64748B" }}>Confirmar nova senha</label>
        <input type="password" required minLength={6} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
          className="mb-2 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none" style={{ borderColor: "#E2E8F0", background: "#FFFFFF", color: "#0F172A" }} />
        <p className="mb-4 text-[11.5px]" style={{ color: "#64748B" }}>Mínimo de 6 caracteres.</p>
        {error && <p className="mb-4 text-[12.5px]" style={{ color: "#EF4444" }}>{error}</p>}
        <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[.98] disabled:opacity-60" style={{ background: "#2563EB" }}>
          {loading ? <Loader2 size={18} className="animate-spin" /> : "Salvar nova senha"}
        </button>
      </form>
      <button
  onClick={() => auth.signOut()}
  className="mt-6 text-[13px] font-medium"
  style={{ color: "#64748B" }}
>
  Cancelar e voltar para o login
</button>
    </div>
  );
}