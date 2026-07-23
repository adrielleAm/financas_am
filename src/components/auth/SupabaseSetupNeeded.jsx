import { AtlasMark } from "@/components/common/AtlasMark";

/* ============================================================================
   CAMADA 9b — AUTENTICAÇÃO (telas)
   Login é obrigatório — não existe mais modo convidado. Estas telas
   aparecem antes de qualquer conteúdo do app.
   ========================================================================== */

export function SupabaseSetupNeeded() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center" style={{ background: "#0F172A" }}>
      <AtlasMark size={64} radius={18} />
      <h1 className="text-[20px] font-bold text-white">Configuração do Supabase pendente</h1>
      <p className="max-w-sm text-[14px] leading-relaxed" style={{ color: "#94A3B8" }}>
        Defina <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo <code>.env</code> (veja <code>.env.example</code> e <code>docs/SUPABASE_MIGRATION.md</code>) para o Atlas conseguir se conectar ao banco de dados.
      </p>
    </div>
  );
}