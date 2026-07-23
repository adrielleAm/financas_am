
export function EmptyState({ Icon, title, sub, action, onAction }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl" style={{ background: "var(--bg)", color: "var(--text2)" }}>
        <Icon size={26} />
      </div>
      <div>
        <p className="text-[14px] font-medium" style={{ color: "var(--text)" }}>{title}</p>
        {sub && <p className="mt-1 text-[13px]" style={{ color: "var(--text2)" }}>{sub}</p>}
      </div>
      {action && (
        <button onClick={onAction} className="mt-1 rounded-xl px-4 py-2 text-[13px] font-semibold text-white transition-transform duration-150 active:scale-95" style={{ background: "var(--primary)" }}>
          {action}
        </button>
      )}
    </div>
  );
}
