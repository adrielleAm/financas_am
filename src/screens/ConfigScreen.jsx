import { ChevronRight, Palette, CreditCard, Bell, ShieldCheck, Cloud, Wand2, HelpCircle, User, LogOut } from "lucide-react";
import { Card } from "@/components/cards/Card";
import { ConfigRow } from "@/components/common/ConfigRow";
import { Tag } from "@/components/common/Tag";
import { Check, Lock } from "lucide-react";
import { initials } from "@/utils/helpers";

export function ConfigScreen({ dark, setDark, onReplayOnboarding, profile, onOpenProfile, notifications, onOpenNotifications, onSignOut, onOpenCards, onOpenChangePassword }) {
  const notifStatus = notifications.budgetAlerts || notifications.insightAlerts ? "Ativadas" : "Desativadas";
  return (
    <div className="animate-[fadeSlideIn_.25s_ease] space-y-5">
      <Card pad="p-5" className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full text-[18px] font-semibold text-white" style={{ background: "var(--primary)" }}>{initials(profile.name)}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold" style={{ color: profile.name ? "var(--text)" : "var(--text2)" }}>{profile.name || "Adicionar nome"}</p>
          <p className="truncate text-[13px]" style={{ color: "var(--text2)" }}>{profile.email || "Toque em “Editar perfil” para completar"}</p>
        </div>
        <button onClick={onOpenProfile} aria-label="Editar perfil" className="shrink-0 rounded-lg p-2 transition-colors duration-150 hover:bg-[var(--bg)]">
          <ChevronRight size={16} style={{ color: "var(--text2)" }} />
        </button>
      </Card>

      <Card pad="p-2">
        <ConfigRow Icon={Palette} label="Aparência" sub={dark ? "Escuro" : "Claro"} onClick={() => setDark((d) => !d)}
          right={<span role="switch" aria-checked={dark} className="relative h-6 w-11 rounded-full transition-colors duration-200" style={{ background: dark ? "var(--primary)" : "var(--border)" }}><span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200" style={{ left: dark ? 22 : 2 }} /></span>} />
        <ConfigRow Icon={CreditCard} label="Contas e cartões" sub="Cadastre cartões para acompanhar as faturas em Próximos vencimentos" onClick={onOpenCards} />
        <ConfigRow Icon={Bell} label="Notificações" sub={notifStatus} onClick={onOpenNotifications} />
        <ConfigRow Icon={ShieldCheck} label="Privacidade e segurança" disabled right={<Tag tone="text2">Em breve</Tag>} />
      </Card>

      <Card pad="p-2">
        <ConfigRow Icon={Cloud} label="Sincronização em nuvem" sub="Seus dados ficam salvos na sua conta e disponíveis em qualquer aparelho" right={<Tag tone="success"><Check size={10} />Ativa</Tag>} />
        <ConfigRow Icon={Wand2} label="Rever apresentação inicial" onClick={onReplayOnboarding} />
        <ConfigRow Icon={HelpCircle} label="Central de ajuda" disabled right={<Tag tone="text2">Em breve</Tag>} />
      </Card>

      <Card pad="p-2">
        <ConfigRow Icon={User} label="Editar perfil" onClick={onOpenProfile} />
        <ConfigRow Icon={Lock} label="Alterar senha" onClick={onOpenChangePassword} />
        <ConfigRow Icon={LogOut} label="Sair da conta" danger onClick={onSignOut} />
      </Card>

      <p className="pb-2 pt-1 text-center text-[12px]" style={{ color: "var(--text2)" }}>Atlas · versão 1.3.0 · dados sincronizados com a sua conta</p>
    </div>
  );
}