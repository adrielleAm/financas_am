import { useState } from "react";
import { Loader2, Check } from "lucide-react";
import { AtlasMark } from "@/components/common/AtlasMark";
import { IconBadge } from "@/components/common/IconBadge";
import { translateAuthError } from "@/utils/helpers";

export function AuthScreen({ auth }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signupDone, setSignupDone] = useState(false);
    const [resetSent, setResetSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
        if (mode === "forgot") {
      const errMsg = await auth.sendPasswordReset(email.trim());
      setLoading(false);
      if (errMsg) { setError(translateAuthError(errMsg)); return; }
      setResetSent(true);
      return;
    }
    const fn = mode === "login" ? auth.signIn : auth.signUp;
    const errMsg = await fn(email.trim(), password);
    setLoading(false);
    if (errMsg) { setError(translateAuthError(errMsg)); return; }
    if (mode === "signup") setSignupDone(true);
  };

  if (signupDone) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center" style={{ background: "#F8FAFC" }}>
        <IconBadge Icon={Check} tone="success" size={56} />
        <h1 className="text-[20px] font-bold" style={{ color: "#0F172A" }}>Quase lá</h1>
        <p className="max-w-xs text-[14px] leading-relaxed" style={{ color: "#64748B" }}>
          Enviamos um e-mail de confirmação para <strong>{email}</strong>. Confirme para poder entrar.
        </p>
        <button onClick={() => { setSignupDone(false); setMode("login"); setPassword(""); }} className="text-[13px] font-semibold" style={{ color: "#2563EB" }}>
          Voltar para o login
        </button>
      </div>
    );
  }
  
    if (resetSent) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center" style={{ background: "#F8FAFC" }}>
        <IconBadge Icon={Check} tone="success" size={56} />
        <h1 className="text-[20px] font-bold" style={{ color: "#0F172A" }}>Verifique seu e-mail</h1>
        <p className="max-w-xs text-[14px] leading-relaxed" style={{ color: "#64748B" }}>
          Enviamos um link para <strong>{email}</strong> para você redefinir sua senha.
        </p>
        <button onClick={() => { setResetSent(false); setMode("login"); }} className="text-[13px] font-semibold" style={{ color: "#2563EB" }}>
          Voltar para o login
        </button>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12" style={{ background: "#F8FAFC" }}>
      <div className="mb-8 flex flex-col items-center gap-3">
        <AtlasMark size={64} radius={18} />
        <div className="text-center">
          <h1 className="text-[22px] font-bold" style={{ color: "#0F172A" }}>Atlas</h1>
          <p className="text-[13px]" style={{ color: "#64748B" }}>Seu dinheiro. Suas decisões. Seu futuro.</p>
        </div>
      </div>

      <form onSubmit={submit} className="w-full max-w-sm">
        {mode !== "forgot" && (
          <div className="mb-5 flex rounded-xl p-1" style={{ background: "#F1F5F9" }}>
            {[{ id: "login", label: "Entrar" }, { id: "signup", label: "Criar conta" }].map((opt) => (
              <button
                key={opt.id} type="button" onClick={() => { setMode(opt.id); setError(""); }}
                className="flex-1 rounded-lg py-2 text-[13px] font-semibold transition-all duration-200"
                style={{ background: mode === opt.id ? "#FFFFFF" : "transparent", color: mode === opt.id ? "#2563EB" : "#64748B", boxShadow: mode === opt.id ? "0 1px 3px rgba(15,23,42,0.08)" : "none" }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {mode === "forgot" && (
          <p className="mb-5 text-[13px] leading-relaxed" style={{ color: "#64748B" }}>Digite o e-mail da sua conta — enviaremos um link para você criar uma nova senha.</p>
        )}


        <label className="mb-1 block text-[12px] font-medium" style={{ color: "#64748B" }}>E-mail</label>
        <input
          type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[#2563EB]"
          style={{ borderColor: "#E2E8F0", background: "#FFFFFF", color: "#0F172A" }}
        />

        {mode !== "forgot" && (
          <>
            <label className="mb-1 block text-[12px] font-medium" style={{ color: "#64748B" }}>Senha</label>
            <input
              type="password" required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password} onChange={(e) => setPassword(e.target.value)}
              className="mb-2 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[#2563EB]"
              style={{ borderColor: "#E2E8F0", background: "#FFFFFF", color: "#0F172A" }}
            />
            {mode === "signup" && <p className="mb-4 text-[11.5px]" style={{ color: "#64748B" }}>Mínimo de 6 caracteres.</p>}
            {mode === "login" && (
              <button type="button" onClick={() => { setMode("forgot"); setError(""); }} className="mb-4 block text-[12.5px] font-semibold" style={{ color: "#2563EB" }}>
                Esqueci minha senha
              </button>
            )}
          </>
        )}

        {error && <p className="mb-4 text-[12.5px]" style={{ color: "#EF4444" }}>{error}</p>}

        <button
          type="submit" disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[.98] disabled:opacity-60"
          style={{ background: "#2563EB" }}
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : "Enviar link"}
        </button>
      </form>


      {mode === "forgot" && (
        <button onClick={() => { setMode("login"); setError(""); }} className="mt-6 text-[13px] font-semibold" style={{ color: "#64748B" }}>
          Voltar para o login
        </button>
      )}
      <p className="mt-8 max-w-xs text-center text-[11.5px] leading-relaxed" style={{ color: "#94A3B8" }}>
        Seus dados ficam salvos na sua conta, protegidos por login — não existe mais modo convidado.
      </p>
    </div>
  );
}