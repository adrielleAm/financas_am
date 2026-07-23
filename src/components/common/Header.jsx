import { Search, Bell, Sun, Moon, Plus } from "lucide-react";
import { greetingForHour } from "@/utils/dates";
export function Header({ dark, setDark, title, onSearch, onOpenNotifications, hasAlerts, onAdd, ready }) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-5 pb-2 pt-5 lg:px-8" style={{ background: "var(--bg)" }}>
      <div>
        <p className="text-[12.5px] font-medium" style={{ color: "var(--text2)" }}>{greetingForHour()}</p>
        <h1 className="text-[20px] font-bold tracking-tight" style={{ color: "var(--text)" }}>{title}</h1>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={onSearch} aria-label="Buscar" className="flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-150 hover:bg-[var(--surface)]" style={{ borderColor: "var(--border)" }}><Search size={17} style={{ color: "var(--text2)" }} /></button>
        <button onClick={onOpenNotifications} aria-label="Notificações" className="relative flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-150 hover:bg-[var(--surface)]" style={{ borderColor: "var(--border)" }}>
          <Bell size={17} style={{ color: "var(--text2)" }} />
          {hasAlerts && <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full" style={{ background: "var(--danger)" }} />}
        </button>
        <button onClick={() => setDark((d) => !d)} aria-label="Alternar tema" className="flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-150 hover:bg-[var(--surface)] lg:hidden" style={{ borderColor: "var(--border)" }}>
          {dark ? <Sun size={17} style={{ color: "var(--text2)" }} /> : <Moon size={17} style={{ color: "var(--text2)" }} />}
        </button>
        <button onClick={onAdd} disabled={!ready} aria-label="Adicionar movimentação" className="flex h-10 w-10 items-center justify-center rounded-full text-white shadow-sm transition-transform duration-150 active:scale-95 disabled:opacity-50 lg:hidden" style={{ background: "var(--primary)" }}>
          <Plus size={19} />
        </button>
      </div>
    </header>
  );
}