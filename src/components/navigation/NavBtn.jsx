
export function NavBtn({ n, tab, setTab }) {
  const active = tab === n.id, Icon = n.icon;
  return (
    <button
      onClick={() => setTab(n.id)}
      aria-current={active ? "page" : undefined}
      aria-label={n.label}
      title={n.label}
      className="flex w-full flex-col items-center justify-center gap-1 rounded-xl py-2.5 transition-colors duration-150"
    >
      <Icon size={23} strokeWidth={active ? 2.4 : 2} style={{ color: active ? "var(--primary)" : "var(--text2)" }} />
      <span className="h-1 w-1 rounded-full transition-opacity duration-150" style={{ background: "var(--primary)", opacity: active ? 1 : 0 }} />
      <span className="sr-only">{n.label}</span>
    </button>
  );
}
