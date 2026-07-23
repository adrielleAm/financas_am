
/* ============================================================================
   CAMADA 6 — COMPONENTES DE UI REUTILIZÁVEIS
   ========================================================================== */
export function Card({ children, style, className = "", pad = "p-5", ...rest }) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border ${pad} transition-shadow duration-200 hover:shadow-md ${className}`}
      style={{ background: "var(--surface)", borderColor: "var(--border)", boxShadow: "0 1px 2px rgba(15,23,42,0.04)", ...style }}
      {...rest}
    >
      {children}
    </div>
  );
}
