
export function Tag({ tone = "text2", children }) {
  const colorVar = `var(--${tone})`;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-none" style={{ color: colorVar, background: `color-mix(in srgb, ${colorVar} 14%, transparent)` }}>
      {children}
    </span>
  );
}
