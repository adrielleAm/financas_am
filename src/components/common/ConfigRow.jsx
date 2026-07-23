import { ChevronRight } from "lucide-react";
import { IconBadge } from "@/components/common/IconBadge";
export function ConfigRow({ Icon, label, sub, danger, onClick, right, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} className="flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors duration-150 hover:bg-[var(--bg)] disabled:opacity-60">
      <IconBadge Icon={Icon} tone={danger ? "danger" : "primary"} size={38} />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium" style={{ color: danger ? "var(--danger)" : "var(--text)" }}>{label}</p>
        {sub && <p className="text-[12px]" style={{ color: "var(--text2)" }}>{sub}</p>}
      </div>
      {right ?? <ChevronRight size={16} style={{ color: "var(--text2)" }} />}
    </button>
  );
}
