
/** Indicador compacto (só ícone) para marcar parcela/recorrência sem
    disputar espaço com o título do lançamento — o detalhe em texto vai
    na linha de baixo, e o title (tooltip) cobre acessibilidade no hover. */
export function MiniTag({ Icon, tone, title }) {
  const colorVar = `var(--${tone})`;
  return (
    <span
      title={title}
      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
      style={{ color: colorVar, background: `color-mix(in srgb, ${colorVar} 18%, transparent)` }}
    >
      <Icon size={10} strokeWidth={2.5} />
    </span>
  );
}
