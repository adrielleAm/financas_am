import { AtlasMark } from "@/components/common/AtlasMark";
import { Moon, Plus, Sun } from "lucide-react";
import { NAV } from "@/constants/navigation";

export function Sidebar({ tab, setTab, onAdd, dark, setDark, ready }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r px-4 py-6 lg:flex" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
      <div className="mb-8 flex items-center gap-2.5 px-2">
        <AtlasMark size={36} radius={11} />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[16px] font-bold" style={{ color: "var(--text)" }}>Atlas</p>
          <p className="truncate text-[10.5px]" style={{ color: "var(--text2)" }}>Seu dinheiro. Seu futuro.</p>
        </div>
      </div>
      <button onClick={onAdd} disabled={!ready} className="mb-6 flex items-center justify-center gap-2 rounded-xl py-2.5 text-[14px] font-semibold text-white transition-transform duration-150 active:scale-[.98] disabled:opacity-50" style={{ background: "var(--primary)" }}>
        <Plus size={16} /> Adicionar
      </button>
      <div className="flex flex-1 flex-col gap-1">
        {NAV.map((n) => {
          const active = tab === n.id, Icon = n.icon;
          return (
            <button key={n.id} onClick={() => setTab(n.id)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150" style={{ background: active ? "var(--primarySoft)" : "transparent", color: active ? "var(--primary)" : "var(--text2)" }}>
              <Icon size={18} strokeWidth={active ? 2.4 : 2} /><span className="text-[14px] font-medium">{n.label}</span>
            </button>
          );
        })}
      </div>
      <button onClick={() => setDark((d) => !d)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-[var(--bg)]" style={{ color: "var(--text2)" }}>
        {dark ? <Sun size={18} /> : <Moon size={18} />}<span className="text-[14px] font-medium">{dark ? "Modo claro" : "Modo escuro"}</span>
      </button>
    </aside>
  );
}