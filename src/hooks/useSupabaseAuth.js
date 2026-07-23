import { supabase } from "@/services/supabase";
import { useState, useEffect } from "react";


/* ---- Autenticação — sessão observada em tempo real, sem modo convidado. ---- */
export function useSupabaseAuth() {
  const [session, setSession] = useState(undefined); // undefined = carregando, null = deslogado
  const [recovering, setRecovering] = useState(false);
  useEffect(() => {
    if (!supabase) { setSession(null); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      setSession(next);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

 return {
    session,
    user: session?.user ?? null,
    recovering,
    signUp: async (email, password) => { const { error } = await supabase.auth.signUp({ email, password }); return error?.message ?? null; },
    signIn: async (email, password) => { const { error } = await supabase.auth.signInWithPassword({ email, password }); return error?.message ?? null; },
    signOut: async () => { setRecovering(false); await supabase.auth.signOut(); },
    // Reautentica com a senha atual — usado antes de trocar a senha, para
    // confirmar que é mesmo a pessoa (não só que a sessão está ativa).
    reauthenticate: async (email, password) => { const { error } = await supabase.auth.signInWithPassword({ email, password }); return error?.message ?? null; },
    // Dispara o e-mail de redefinição ("esqueci minha senha" no login).
    sendPasswordReset: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      return error?.message ?? null;
    },
    // Efetiva a nova senha — usado tanto na troca normal (logado) quanto
    // no fluxo de recuperação (após clicar no link do e-mail).
    updatePassword: async (newPassword) => {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (!error) setRecovering(false);
      return error?.message ?? null;
    },
  };
}
