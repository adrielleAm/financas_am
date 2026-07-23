import { ConfirmDialog } from "./common/ConfirmDialog";
import { ProfileModal } from "./modals/ProfileModal";
import { useFinanceStore } from "@/hooks/useFinanceStore";
import { CardModal } from "@/components/modals/CardModal";
import { THEME } from "@/constants/theme";
import { useState, useRef, useEffect, useMemo } from "react";
import { BottomNav } from "./navigation/BottomNav";
import { Sidebar } from "./navigation/Sidebar";
import { TITLES } from "@/constants/screen";
import {CardsScreen} from "@/screens/CardsScreen";
import { computeUpcoming, computeBudgetProgress, computeInsights } from "@/utils/finances";
import { monthKey , sumAmount, sumByCategory} from "@/utils/helpers";
import { DashboardScreen } from "@/screens/DashboardScreen";
import { ListScreen } from "@/screens/ListScreen";
import { NotificationsModal } from "@/components/modals/NotificationsModal";
import { QuickAdd } from "@/components/QuickAdd";
import { SearchOverlay } from "@/components/common/SearchOverlay";
import { catById } from "@/constants/categories";
import { ConfigScreen } from "@/screens/ConfigScreen";
import { Header } from "./common/Header";
import { Onboarding } from "@/components/onboarding/Onboarding";
import { ReportsScreen } from "@/screens/ReportsScreen";
import { ImportLegacyDataModal } from "@/components/modals/ImportLegacyDataModal";
import { Toast } from "@/components/common/Toast";
import { sendNotification } from "@/utils/notifications";
import { ChangePasswordModal } from "@/components/modals/ChangePasswordModal";


export function AuthenticatedApp({ userId, userEmail, onSignOut, auth }) {
  const store = useFinanceStore(userId);
  const [tab, setTab] = useState("dashboard");
  const [reportSubTab, setReportSubTab] = useState("geral");
  const [hidden, setHidden] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState("despesa");
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [modals, setModals] = useState({ budget: false, goal: false });
  const [confirmState, setConfirmState] = useState(null);
  const requestDelete = (title, message, onConfirm, opts = {}) => setConfirmState({ title, message, onConfirm, ...opts });
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const notifiedRef = useRef(new Set());

  const anyOverlayOpen = modalOpen || searchOpen || profileModalOpen || notificationsModalOpen || cardModalOpen
    || modals.budget || modals.goal || !!confirmState || store.migration.available || (store.ready && !store.settings.onboardingSeen);
  useEffect(() => {
    document.body.style.overflow = anyOverlayOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [anyOverlayOpen]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2200); };

  useEffect(() => {
    if (store.saveError > 0) showToast("Não foi possível salvar — verifique o espaço de armazenamento do navegador");
     
  }, [store.saveError]);

  const goTo = (t, sub) => { setTab(t); if (sub) setReportSubTab(sub); };
  const openAdd = (type) => { if (!store.ready) return; setModalType(type); setModalOpen(true); };

  const handleQuickAddSave = (result) => {
    if (result.kind === "recurring" && result.rule) {
      store.addRuleWithFirstTransaction(result.rule, result.list[0]);
    } else {
      store.addTransactions(result.list);
    }
    setModalOpen(false);
    showToast(result.message);
  };
  const handleDuplicate = (tx) => { store.duplicateTransaction(tx); showToast("Lançamento duplicado"); };
  const handleDelete = (tx) => requestDelete(
    "Excluir lançamento",
    `Tem certeza que deseja excluir "${tx.desc}"? Essa ação não pode ser desfeita.`,
    () => { store.deleteTransaction(tx.id); showToast("Lançamento excluído"); }
  );
  const handleDeleteBudget = (b) => requestDelete(
    "Remover orçamento",
    `Remover o orçamento de ${catById(b.category).label}?`,
    () => { store.deleteBudget(b.id); showToast("Orçamento removido"); }
  );
  const handleDeleteGoal = (g) => requestDelete(
    "Remover meta",
    `Remover a meta "${g.name}"? O valor já guardado não é afetado — só o acompanhamento da meta é removido.`,
    () => { store.deleteGoal(g.id); showToast("Meta removida"); }
  );
  const handleContributeGoal = (id, amount) => { store.contributeGoal(id, amount); showToast("Valor adicionado à meta"); };
  const handleSignOutRequest = () => requestDelete("Sair da conta", "Tem certeza que deseja sair? Você precisa entrar de novo para acessar seus dados.", onSignOut, { confirmLabel: "Sair", tone: "primary" });
  const handleDeleteCard = (card) => requestDelete(
    "Remover cartão",
    `Remover o cartão "${card.name}"? Os lançamentos já feitos com ele continuam salvos, só ficam sem cartão vinculado.`,
    () => { store.deleteCard(card.id); showToast("Cartão removido"); }
  );

  const handleSaveProfile = (profile) => { store.patchSettings({ profile }); setProfileModalOpen(false); showToast("Perfil atualizado"); };
  const handleSaveNotifications = (notifications) => { store.patchSettings({ notifications }); setNotificationsModalOpen(false); showToast("Preferências salvas"); };
  const handleTestNotification = () => sendNotification("Atlas", "Notificação de teste — tudo funcionando. 🎉", showToast);

  const categoryData = useMemo(() => {
    const curKey = monthKey(new Date());
    const byCat = sumByCategory(store.txs.filter((t) => t.type === "despesa" && monthKey(t.date) === curKey));
    return Object.entries(byCat).map(([id, value]) => ({ label: catById(id).label, value, tone: catById(id).color })).sort((a, b) => b.value - a.value);
  }, [store.txs]);

  const evolutionData = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = monthKey(d);
      const label = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
      const mTxs = store.txs.filter((t) => monthKey(t.date) === key);
      months.push({ m: label.charAt(0).toUpperCase() + label.slice(1), receita: sumAmount(mTxs.filter((t) => t.type === "receita")), despesa: sumAmount(mTxs.filter((t) => t.type === "despesa")) });
    }
    return months;
  }, [store.txs]);

  const insights = useMemo(() => computeInsights(store.txs), [store.txs]);
  const budgetProgress = useMemo(() => computeBudgetProgress(store.budgets, store.txs), [store.budgets, store.txs]);
  const upcoming = useMemo(() => computeUpcoming(store.rules, store.cards, store.txs), [store.rules, store.cards, store.txs]);
  const hasActiveAlerts = budgetProgress.some((b) => b.pct >= 1);

  useEffect(() => {
    if (!store.ready) return;
    const tag = monthKey(new Date());
    if (store.settings.notifications?.budgetAlerts) {
      budgetProgress.forEach((b) => {
        if (b.pct < 1) return;
        const key = `budget-${b.id}-${tag}`;
        if (notifiedRef.current.has(key)) return;
        notifiedRef.current.add(key);
        sendNotification("Orçamento estourado", `Você passou do limite de ${catById(b.category).label} este mês.`, showToast);
      });
    }
    if (store.settings.notifications?.insightAlerts && insights.length) {
      const top = insights[0];
      const key = `insight-${top.id}-${tag}`;
      if (!notifiedRef.current.has(key)) {
        notifiedRef.current.add(key);
        sendNotification("Insight do Atlas", top.text, showToast);
      }
    }
     
  }, [store.ready, budgetProgress, insights, store.settings.notifications]);

  const t = store.settings.dark ? THEME.dark : THEME.light;
  const vars = {
    "--bg": t.bg, "--surface": t.surface, "--text": t.text, "--text2": t.text2, "--border": t.border,
    "--primary": t.primary, "--primarySoft": t.primarySoft, "--secondary": t.secondary,
    "--success": t.success, "--warning": t.warning, "--danger": t.danger,
  };
  const setDark = (updater) => store.patchSettings({ dark: typeof updater === "function" ? updater(store.settings.dark) : updater });

  return (
    <div style={{ ...vars, background: "var(--bg)", fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif" }} className="min-h-screen w-full transition-colors duration-300">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        @keyframes fadeSlideIn { from { opacity:0; transform: translateY(6px);} to {opacity:1; transform:translateY(0);} }
        @keyframes fadeIn { from {opacity:0} to {opacity:1} }
        @keyframes slideUp { from {opacity:0; transform: translateY(24px);} to {opacity:1; transform: translateY(0);} }
        @keyframes toastIn { from {opacity:0; transform: translateY(-10px);} to {opacity:1; transform: translateY(0);} }
        @keyframes confettiFall { from { transform: translateY(-20px) rotate(0deg); opacity: 1; } to { transform: translateY(150px) rotate(360deg); opacity: 0; } }
        * { -webkit-tap-highlight-color: transparent; }
        button:focus-visible, input:focus-visible, a:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 8px; }
        @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; } }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 8px; }
      `}</style>

      {store.ready && (
        <Onboarding
          open={!store.settings.onboardingSeen}
          initialName={store.settings.profile.name}
          onFinish={(name) => store.patchSettings({
            onboardingSeen: true,
            ...(name ? { profile: { ...store.settings.profile, name } } : {}),
          })} />
      )}

      <Sidebar tab={tab} setTab={setTab} onAdd={() => openAdd("despesa")} dark={store.settings.dark} setDark={setDark} ready={store.ready} />

      <div className="lg:pl-60">
        <Header
          dark={store.settings.dark} setDark={setDark}
          title={tab === "dashboard" ? (store.settings.profile.name.split(" ")[0] || "Início") : TITLES[tab]}
          onSearch={() => setSearchOpen(true)}
          onOpenNotifications={() => setNotificationsModalOpen(true)}
          hasAlerts={hasActiveAlerts}
          onAdd={() => openAdd(tab === "receitas" ? "receita" : "despesa")}
          ready={store.ready} />
        <main className="mx-auto max-w-2xl px-5 pb-28 pt-2 lg:px-8 lg:pb-10">
          {tab === "dashboard" && (
            <DashboardScreen
              loading={!store.ready} txs={store.txs} hidden={hidden} setHidden={setHidden}
              categoryData={categoryData} evolutionData={evolutionData} insights={insights}
              budgetProgress={budgetProgress} goals={store.goals} upcoming={upcoming} cards={store.cards} onGoTo={goTo} />
          )}
          {tab === "receitas" && <ListScreen type="receita" txs={store.txs} loading={!store.ready} onDelete={handleDelete} onDuplicate={handleDuplicate} onOpenAdd={openAdd} cards={store.cards} />}
          {tab === "despesas" && <ListScreen type="despesa" txs={store.txs} loading={!store.ready} onDelete={handleDelete} onDuplicate={handleDuplicate} onOpenAdd={openAdd} cards={store.cards} />}
          {tab === "relatorios" && (
            <ReportsScreen
              subTab={reportSubTab} setSubTab={setReportSubTab} categoryData={categoryData} evolutionData={evolutionData}
              budgetProgress={budgetProgress} goals={store.goals} txs={store.txs} loading={!store.ready}
              onAddBudget={store.saveBudget} onDeleteBudget={handleDeleteBudget}
              onAddGoal={store.saveGoal} onDeleteGoal={handleDeleteGoal} onContributeGoal={handleContributeGoal}
              modals={modals} setModals={setModals} cards={store.cards} />
          )}
          {tab === "config" && (
            <ConfigScreen
              dark={store.settings.dark} setDark={setDark}
              onReplayOnboarding={() => store.patchSettings({ onboardingSeen: false })}
              profile={store.settings.profile} onOpenProfile={() => setProfileModalOpen(true)}
              notifications={store.settings.notifications} onOpenNotifications={() => setNotificationsModalOpen(true)}
              onSignOut={handleSignOutRequest}
              onOpenCards={() => setTab("cartoes")}
              onOpenChangePassword={() => setChangePasswordModalOpen(true)} />
          )}
          {tab === "cartoes" && (
            <div className="animate-[fadeSlideIn_.25s_ease]">
              <CardsScreen cards={store.cards} txs={store.txs} onAdd={() => setCardModalOpen(true)} onDelete={handleDeleteCard} />
            </div>
          )}
        </main>
      </div>

      <BottomNav tab={tab} setTab={setTab} />
      <QuickAdd open={modalOpen} onClose={() => setModalOpen(false)} onSave={handleQuickAddSave} defaultType={modalType} cards={store.cards} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} txs={store.txs} onDuplicate={handleDuplicate} onDelete={handleDelete} cards={store.cards} />
      <ProfileModal open={profileModalOpen} onClose={() => setProfileModalOpen(false)} profile={store.settings.profile} onSave={handleSaveProfile} />
      <NotificationsModal open={notificationsModalOpen} onClose={() => setNotificationsModalOpen(false)} notifications={store.settings.notifications} onSave={handleSaveNotifications} onTest={handleTestNotification} />
      <CardModal open={cardModalOpen} onClose={() => setCardModalOpen(false)} onSave={(card) => { store.saveCard(card); setCardModalOpen(false); showToast("Cartão cadastrado"); }} />
      <ChangePasswordModal
        open={changePasswordModalOpen} onClose={() => setChangePasswordModalOpen(false)}
        email={userEmail} auth={auth}
        onSuccess={() => { setChangePasswordModalOpen(false); showToast("Senha alterada com sucesso"); }}
      />
      <ConfirmDialog state={confirmState} onCancel={() => setConfirmState(null)} />
      <ImportLegacyDataModal
        migration={store.migration}
        onImport={async () => { await store.importLegacyData(); showToast("Dados importados com sucesso"); } }
        onDismiss={store.dismissMigration} />
      <Toast message={toast} />
    </div>
  );
}
