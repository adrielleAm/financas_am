/* ============================================================================
   CAMADA 4 — DADOS INICIAIS (seed usado apenas no primeiro uso do app)
   ========================================================================== */

// Usuário novo (sem nome definido no onboarding) sempre começa com o app
// zerado — nenhuma transação, orçamento, meta ou regra fictícia.
export const SEED_TX = [];
export const SEED_BUDGETS = [];
export const SEED_GOALS = [];
export const SEED_RULES = [];
export const SEED_CARDS = [];

export const SEED_SETTINGS = {
  dark: false,
  onboardingSeen: false,
  profile: { name: "", email: "" },
  notifications: { budgetAlerts: true, insightAlerts: false },
};