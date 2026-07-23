import { ChevronRight } from "lucide-react";
export function SectionHeader({ title, action, onAction }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[15px] font-semibold" style={{ color: "var(--text)" }}>{title}</h2>
      {action && (
        <button onClick={onAction} className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-[13px] font-medium transition-colors duration-150 hover:bg-[var(--bg)]" style={{ color: "var(--primary)" }}>
          {action} <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}