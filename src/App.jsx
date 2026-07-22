import { useState, useEffect, useMemo, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  LayoutDashboard, ArrowDownCircle, ArrowUpCircle, BarChart3, Settings,
  Plus, Moon, Sun, Eye, EyeOff, TrendingUp, TrendingDown, PiggyBank,
  Calendar, Check, X, Bell, Utensils, Car, Heart, Film, MoreHorizontal,
  ChevronRight, ChevronLeft, Home as HomeIcon, Trash2, User, ShieldCheck,
  CreditCard, Palette, HelpCircle, LogOut, Search, Sparkles,
  AlertTriangle, Repeat, Layers, Target, Copy, CalendarRange, Cloud,
  Compass, PlusCircle, Inbox, Wand2, Loader2,
} from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, BarChart, Bar,
} from "recharts";

/* ============================================================================
   CAMADA 1 — DOMÍNIO E CONSTANTES
   Tipos (em comentário, já que é JS) e valores fixos do domínio financeiro.
   ========================================================================== */

/**
 * Transaction  { id, type: 'receita'|'despesa', category, desc, amount, date,
 *                installmentGroupId?, installmentIndex?, installmentTotal?, recurringId? }
 * Budget       { id, category, limit }
 * Goal         { id, name, target, saved, deadline? }
 * RecurringRule{ id, type, category, desc, amount, dayOfMonth, lastGenerated: 'YYYY-MM', active }
 */

const THEME = {
  light: {
    bg: "#F8FAFC", surface: "#FFFFFF", text: "#0F172A", text2: "#64748B",
    border: "#E2E8F0", primary: "#2563EB", primarySoft: "#DBEAFE",
    secondary: "#0F766E", success: "#22C55E", warning: "#F59E0B", danger: "#EF4444",
  },
  dark: {
    bg: "#0F172A", surface: "#1E293B", text: "#F8FAFC", text2: "#94A3B8",
    border: "#334155", primary: "#3B82F6", primarySoft: "#1E3A5F",
    secondary: "#14B8A6", success: "#4ADE80", warning: "#FBBF24", danger: "#F87171",
  },
};

const CATEGORIES = [
  { id: "moradia", label: "Moradia", icon: HomeIcon, color: "primary" },
  { id: "alimentacao", label: "Alimentação", icon: Utensils, color: "secondary" },
  { id: "transporte", label: "Transporte", icon: Car, color: "warning" },
  { id: "lazer", label: "Lazer", icon: Film, color: "danger" },
  { id: "saude", label: "Saúde", icon: Heart, color: "success" },
  { id: "outros", label: "Outros", icon: MoreHorizontal, color: "text2" },
];
const catById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[5];

const NAV = [
  { id: "dashboard", label: "Início", icon: LayoutDashboard },
  { id: "receitas", label: "Receitas", icon: ArrowUpCircle },
  { id: "despesas", label: "Despesas", icon: ArrowDownCircle },
  { id: "relatorios", label: "Relatórios", icon: BarChart3 },
  { id: "config", label: "Ajustes", icon: Settings },
];

const fmt = (v) => (v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtShort = (v) => new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(v || 0);
const pad2 = (n) => String(n).padStart(2, "0");
/** Gera um id único de verdade — Date.now() sozinho pode colidir se duas
    ações ocorrerem no mesmo milissegundo. Usa crypto.randomUUID() quando
    disponível (todo navegador moderno) e cai para um fallback com
    componente aleatório caso contrário. */
function generateId(prefix) {
  const unique = (typeof crypto !== "undefined" && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}-${unique}` : unique;
}
// Corrigido: toISOString() usa UTC e "adianta" a data à noite em fusos
// negativos (ex.: Brasil). Aqui usamos os componentes locais da data.
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const fmtDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
function initials(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
function greetingForHour(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Bom dia,";
  if (h < 18) return "Boa tarde,";
  return "Boa noite,";
}
/** Sanitiza digitação/colagem em campos de valor: mantém só dígitos e a
    PRIMEIRA vírgula (evita "12,34,56" virar NaN sem nenhuma explicação
    visível — comum ao colar um número já formatado). */
function sanitizeAmountInput(raw) {
  const cleaned = raw.replace(/[^0-9,]/g, "");
  const firstComma = cleaned.indexOf(",");
  if (firstComma === -1) return cleaned;
  return cleaned.slice(0, firstComma + 1) + cleaned.slice(firstComma + 1).replace(/,/g, "");
}

/* ---- Notificações — adapter leve sobre a Notification API do navegador ----
   Local apenas: como não há servidor de push, os alertas só disparam com
   o app aberto. Sem suporte do navegador ou sem permissão concedida, cai
   automaticamente para um toast dentro do próprio app. */
function notificationsSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}
async function requestNotificationPermission() {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}
function sendNotification(title, body, onFallback) {
  if (notificationsSupported() && Notification.permission === "granted") {
    try {
      new Notification(title, { body, icon: "/icon-192.png" });
      return;
    } catch {
      /* segue para o fallback abaixo */
    }
  }
  onFallback?.(`${title} — ${body}`);
}

/* ============================================================================
   CAMADA 2 — PERSISTÊNCIA E AUTENTICAÇÃO (adapter)
   Único ponto de contato com o backend. Usa Supabase (Postgres + Auth) —
   login é obrigatório, não existe mais modo convidado. Trocar de provedor
   no futuro exige mudar apenas este bloco. Schema e políticas de segurança
   em supabase/schema.sql; plano completo em docs/SUPABASE_MIGRATION.md.
   ========================================================================== */

const VITE_SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const VITE_SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabaseConfigured = Boolean(VITE_SUPABASE_URL && VITE_SUPABASE_ANON_KEY);
const supabase = supabaseConfigured ? createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) : null;

const TABLES = { transactions: "transactions", budgets: "budgets", goals: "goals", rules: "recurring_rules" };

/* ---- Autenticação — sessão observada em tempo real, sem modo convidado. ---- */
function useSupabaseAuth() {
  const [session, setSession] = useState(undefined); // undefined = carregando, null = deslogado
  useEffect(() => {
    if (!supabase) { setSession(null); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  return {
    session,
    user: session?.user ?? null,
    signUp: async (email, password) => { const { error } = await supabase.auth.signUp({ email, password }); return error?.message ?? null; },
    signIn: async (email, password) => { const { error } = await supabase.auth.signInWithPassword({ email, password }); return error?.message ?? null; },
    signOut: async () => { await supabase.auth.signOut(); },
  };
}

/* ---- Conversores entre as colunas das tabelas (snake_case, ver schema.sql)
   e o formato que o resto do app usa (camelCase) — isolados aqui de propósito,
   nenhuma outra camada precisa saber que essa tradução existe. ---- */
function rowToTx(row) {
  const tx = { id: row.id, type: row.type, category: row.category, desc: row.description, amount: Number(row.amount), date: row.date };
  if (row.installment_group_id) { tx.installmentGroupId = row.installment_group_id; tx.installmentIndex = row.installment_index; tx.installmentTotal = row.installment_total; }
  if (row.recurring_id) tx.recurringId = row.recurring_id;
  return tx;
}
function txToRow(tx, userId) {
  return {
    id: tx.id, user_id: userId, type: tx.type, category: tx.category, description: tx.desc,
    amount: tx.amount, date: tx.date,
    installment_group_id: tx.installmentGroupId || null, installment_index: tx.installmentIndex || null, installment_total: tx.installmentTotal || null,
    recurring_id: tx.recurringId || null,
  };
}
function rowToBudget(row) { return { id: row.id, category: row.category, limit: Number(row.limit_amount) }; }
function budgetToRow(b, userId) { return { id: b.id, user_id: userId, category: b.category, limit_amount: b.limit }; }
function rowToGoal(row) { return { id: row.id, name: row.name, target: Number(row.target), saved: Number(row.saved), deadline: row.deadline }; }
function goalToRow(g, userId) { return { id: g.id, user_id: userId, name: g.name, target: g.target, saved: g.saved, deadline: g.deadline || null }; }
function rowToRule(row) { return { id: row.id, type: row.type, category: row.category, desc: row.description, amount: Number(row.amount), dayOfMonth: row.day_of_month, lastGenerated: row.last_generated, active: row.active }; }
function ruleToRow(r, userId) { return { id: r.id, user_id: userId, type: r.type, category: r.category, description: r.desc, amount: r.amount, day_of_month: r.dayOfMonth, last_generated: r.lastGenerated, active: r.active }; }
function rowToSettings(row) {
  return {
    dark: row.dark_mode, onboardingSeen: row.onboarding_seen,
    profile: { name: row.name || "", email: row.email || "" },
    notifications: { budgetAlerts: row.notify_budget_alerts, insightAlerts: row.notify_insight_alerts },
  };
}
function settingsToRow(s) {
  return {
    name: s.profile?.name || "", dark_mode: s.dark, onboarding_seen: s.onboardingSeen,
    notify_budget_alerts: s.notifications?.budgetAlerts ?? true, notify_insight_alerts: s.notifications?.insightAlerts ?? false,
    updated_at: new Date().toISOString(),
  };
}

async function fetchTable(table, userId, mapper) {
  const { data, error } = await supabase.from(table).select("*").eq("user_id", userId);
  if (error) { console.error(`Falha ao carregar ${table}`, error); return []; }
  return (data || []).map(mapper);
}
async function fetchProfile(userId) {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error || !data) { console.error("Falha ao carregar perfil", error); return null; }
  return rowToSettings(data);
}
async function insertRow(table, row) { const { error } = await supabase.from(table).insert(row); if (error) console.error(`Falha ao inserir em ${table}`, error); return !error; }
async function updateRow(table, id, patch) { const { error } = await supabase.from(table).update(patch).eq("id", id); if (error) console.error(`Falha ao atualizar ${table}`, error); return !error; }
async function deleteRow(table, id) { const { error } = await supabase.from(table).delete().eq("id", id); if (error) console.error(`Falha ao excluir de ${table}`, error); return !error; }
async function upsertProfile(userId, patch) { const { error } = await supabase.from("profiles").update(patch).eq("id", userId); if (error) console.error("Falha ao salvar perfil", error); return !error; }

/* ---- Leitura "legada" do localStorage — usada só uma vez, na migração
   automática oferecida logo após o primeiro login (ver Camada 5). Não é
   mais o caminho de persistência ativo do app. ---- */
const LOCAL_PREFIX = "atlas:";
function readLegacyLocalCollection(key) {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_PREFIX + key);
    return raw == null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}
function clearLegacyLocalData() {
  if (typeof window === "undefined" || !window.localStorage) return;
  ["settings", "transactions", "budgets", "goals", "recurring-rules"].forEach((k) => window.localStorage.removeItem(LOCAL_PREFIX + k));
}

/* ============================================================================
   CAMADA 3 — LÓGICA DE NEGÓCIO (pura, testável, sem dependência de UI)
   ========================================================================== */

function monthKey(input) {
  if (typeof input === "string") return input.slice(0, 7);
  return `${input.getFullYear()}-${pad2(input.getMonth() + 1)}`;
}

function addMonths(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const target = new Date(y, m - 1 + n, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const day = Math.min(d, lastDay);
  return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(day)}`;
}

function monthsBetween(fromKey, toKey) {
  let [y, m] = fromKey.split("-").map(Number);
  const [ty, tm] = toKey.split("-").map(Number);
  const months = [];
  while (y < ty || (y === ty && m < tm)) {
    m++; if (m > 12) { m = 1; y++; }
    months.push(`${y}-${pad2(m)}`);
  }
  return months;
}

function sumAmount(txs) { return txs.reduce((s, t) => s + t.amount, 0); }

function sumByCategory(txs) {
  const out = {};
  txs.forEach((t) => { out[t.category] = (out[t.category] || 0) + t.amount; });
  return out;
}

/** Ordena por data decrescente (mais recente primeiro). Sort é estável em
    engines modernas, então lançamentos do mesmo dia mantêm a ordem relativa
    em que foram inseridos (o mais novo adicionado primeiro). */
function sortByDateDesc(txs) {
  return [...txs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function generateInstallments(base, count) {
  const groupId = generateId("inst");
  const perInstallment = Math.round((base.amount / count) * 100) / 100;
  // A última parcela absorve o resíduo do arredondamento, para a soma das
  // parcelas sempre bater com o valor total da compra (até o centavo).
  const roundingRemainder = Math.round((base.amount - perInstallment * count) * 100) / 100;
  return Array.from({ length: count }, (_, i) => {
    const isLast = i === count - 1;
    return {
      id: generateId(),
      type: "despesa",
      category: base.category,
      desc: base.desc,
      amount: isLast ? Math.round((perInstallment + roundingRemainder) * 100) / 100 : perInstallment,
      date: i === 0 ? base.date : addMonths(base.date, i),
      installmentGroupId: groupId,
      installmentIndex: i + 1,
      installmentTotal: count,
    };
  });
}

/** Gera as ocorrências de regras recorrentes que ainda não existem até o mês atual. Idempotente. */
function generateRecurringOccurrences(rules, today = new Date()) {
  const curKey = monthKey(today);
  const newTxs = [];
  const updatedRules = rules.map((rule) => {
    if (!rule.active) return rule;
    const missing = monthsBetween(rule.lastGenerated, curKey);
    missing.forEach((mk) => {
      const [y, m] = mk.split("-").map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      const day = Math.min(rule.dayOfMonth, lastDay);
      newTxs.push({
        id: generateId(),
        type: rule.type, category: rule.category, desc: rule.desc, amount: rule.amount,
        date: `${y}-${pad2(m)}-${pad2(day)}`, recurringId: rule.id,
      });
    });
    return missing.length ? { ...rule, lastGenerated: curKey } : rule;
  });
  return { newTxs, updatedRules };
}

/** Insights locais — comparação simples mês atual x mês anterior. Sem chamadas externas. */
function computeInsights(txs, today = new Date()) {
  const curKey = monthKey(today);
  const prevKey = monthKey(new Date(today.getFullYear(), today.getMonth() - 1, 1));
  const curTxs = txs.filter((t) => monthKey(t.date) === curKey);
  const prevTxs = txs.filter((t) => monthKey(t.date) === prevKey);
  const curByCat = sumByCategory(curTxs.filter((t) => t.type === "despesa"));
  const prevByCat = sumByCategory(prevTxs.filter((t) => t.type === "despesa"));

  const changes = [];
  Object.keys(curByCat).forEach((catId) => {
    const cur = curByCat[catId], prev = prevByCat[catId] || 0;
    if (prev > 0) {
      const pct = Math.round(((cur - prev) / prev) * 100);
      if (Math.abs(pct) >= 15) changes.push({ catId, pct });
    }
  });
  changes.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));

  const insights = changes.slice(0, 2).map(({ catId, pct }) => ({
    id: `cat-${catId}`,
    tone: pct > 0 ? "warning" : "success",
    Icon: pct > 0 ? TrendingUp : TrendingDown,
    text: `Você gastou ${Math.abs(pct)}% ${pct > 0 ? "a mais" : "a menos"} com ${catById(catId).label} este mês${pct <= 0 ? " — ótimo trabalho!" : "."}`,
  }));

  const curReceita = sumAmount(curTxs.filter((t) => t.type === "receita"));
  const curDespesa = sumAmount(curTxs.filter((t) => t.type === "despesa"));
  if (curReceita > 0) {
    const rate = (curReceita - curDespesa) / curReceita;
    if (rate >= 0.2) insights.push({ id: "savings", tone: "success", Icon: PiggyBank, text: `Você está economizando ${Math.round(rate * 100)}% da sua renda este mês.` });
    else if (rate < 0) insights.push({ id: "overspend", tone: "danger", Icon: AlertTriangle, text: "Suas despesas já ultrapassaram sua receita este mês." });
  }
  return insights.slice(0, 3);
}

function computeBudgetProgress(budgets, txs, today = new Date()) {
  const curKey = monthKey(today);
  const spentByCat = sumByCategory(txs.filter((t) => t.type === "despesa" && monthKey(t.date) === curKey));
  return budgets.map((b) => {
    const spent = spentByCat[b.category] || 0;
    const pct = b.limit > 0 ? Math.min(spent / b.limit, 1.5) : 0;
    return { ...b, spent, pct };
  });
}

/** Próximos vencimentos reais, a partir das regras recorrentes de despesa
    cadastradas (não é mais uma lista de exemplo fixa). */
function computeUpcoming(rules, today = new Date(), horizonDays = 15) {
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return rules
    .filter((r) => r.active && r.type === "despesa")
    .map((r) => {
      const lastDayThisMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
      const dayThisMonth = Math.min(r.dayOfMonth, lastDayThisMonth);
      let due = new Date(today.getFullYear(), today.getMonth(), dayThisMonth);
      if (due < startOfToday) {
        const lastDayNextMonth = new Date(today.getFullYear(), today.getMonth() + 2, 0).getDate();
        due = new Date(today.getFullYear(), today.getMonth() + 1, Math.min(r.dayOfMonth, lastDayNextMonth));
      }
      return { id: r.id, name: r.desc, amount: r.amount, category: r.category, dueDate: due };
    })
    .filter((u) => (u.dueDate - startOfToday) / 86400000 <= horizonDays)
    .sort((a, b) => a.dueDate - b.dueDate)
    .slice(0, 5)
    .map((u) => ({ ...u, due: u.dueDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) }));
}

function isInRange(dateStr, range, customFrom, customTo, today = new Date()) {
  const d = new Date(dateStr + "T00:00:00");
  if (range === "today") return dateStr === todayISO();
  if (range === "week") {
    const diffDays = (today - d) / 86400000;
    return diffDays >= 0 && diffDays < 7;
  }
  if (range === "month") return monthKey(dateStr) === monthKey(today);
  if (range === "custom") {
    if (!customFrom || !customTo) return true;
    return dateStr >= customFrom && dateStr <= customTo;
  }
  return true;
}

function normalize(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
function searchTransactions(txs, query) {
  const q = normalize(query);
  if (!q) return [];
  return txs.filter((t) => normalize(t.desc).includes(q) || normalize(catById(t.category).label).includes(q));
}

/* ---- Autoteste leve da lógica de negócio -------------------------------
   O sandbox do artifact não roda Jest/Vitest, então validamos as funções
   puras com console.assert em tempo de execução (uma vez, no primeiro
   carregamento). Em um projeto real, este bloco vira testes de verdade
   em lib/finance.test.js usando os mesmos casos. */
function runSelfTests() {
  const results = [];
  const assert = (name, cond) => results.push({ name, pass: !!cond });

  assert("addMonths avança mês simples", addMonths("2026-01-15", 1) === "2026-02-15");
  assert("addMonths ajusta dia 31 em fevereiro", addMonths("2026-01-31", 1) === "2026-02-28");
  assert("addMonths vira o ano", addMonths("2026-12-10", 1) === "2027-01-10");

  const inst = generateInstallments({ category: "lazer", desc: "TV", amount: 1200, date: "2026-07-01" }, 3);
  assert("generateInstallments cria N parcelas", inst.length === 3);
  assert("generateInstallments soma o valor total", Math.round(inst.reduce((s, t) => s + t.amount, 0)) === 1200);
  assert("generateInstallments numera parcelas", inst[2].installmentIndex === 3 && inst[2].installmentTotal === 3);

  const instOdd = generateInstallments({ category: "lazer", desc: "Compra", amount: 100, date: "2026-07-01" }, 3);
  const instOddSum = Math.round(instOdd.reduce((s, t) => s + t.amount, 0) * 100) / 100;
  assert("generateInstallments soma exata mesmo com divisão não exata (100/3)", instOddSum === 100);

  const rules = [{ id: "r1", type: "despesa", category: "moradia", desc: "Aluguel", amount: 1800, dayOfMonth: 5, lastGenerated: "2026-05", active: true }];
  const { newTxs } = generateRecurringOccurrences(rules, new Date(2026, 6, 17));
  assert("generateRecurringOccurrences preenche meses faltantes", newTxs.length === 2);

  assert("monthsBetween calcula intervalo correto", monthsBetween("2026-05", "2026-07").join(",") === "2026-06,2026-07");

  assert("isInRange filtra por mês", isInRange("2026-07-10", "month", null, null, new Date(2026, 6, 17)) === true);
  assert("isInRange exclui mês diferente", isInRange("2026-06-10", "month", null, null, new Date(2026, 6, 17)) === false);

  const fails = results.filter((r) => !r.pass);
  // eslint-disable-next-line no-console
  console[fails.length ? "warn" : "log"](
    `[finance:self-tests] ${results.length - fails.length}/${results.length} ok`,
    fails.length ? fails : ""
  );
}

/* ============================================================================
   CAMADA 4 — DADOS INICIAIS (seed usado apenas no primeiro uso do app)
   ========================================================================== */

// Usuário novo (sem nome definido no onboarding) sempre começa com o app
// zerado — nenhuma transação, orçamento, meta ou regra fictícia.
const SEED_TX = [];
const SEED_BUDGETS = [];
const SEED_GOALS = [];
const SEED_RULES = [];

const SEED_SETTINGS = {
  dark: false,
  onboardingSeen: false,
  profile: { name: "", email: "" },
  notifications: { budgetAlerts: true, insightAlerts: false },
};

/* ============================================================================
   CAMADA 5 — HOOK DE ESTADO (repositório da UI)
   Ponto único que a interface usa para ler e mudar dados. Recebe o userId
   da sessão autenticada (Camada 2) e fala com as tabelas do Supabase —
   telas e componentes não sabem disso, só chamam as funções abaixo.
   ========================================================================== */

function useFinanceStore(userId) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(SEED_SETTINGS);
  const [txs, setTxs] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [rules, setRules] = useState([]);
  const [saveError, setSaveError] = useState(0);
  const [migration, setMigration] = useState({ available: false, importing: false });

  // Toda escrita passa por aqui: se a chamada ao Supabase falhar (rede, RLS,
  // etc.), incrementa saveError — o App observa isso e avisa com um toast,
  // em vez de a falha ficar só no console.
  const noteResult = (ok) => { if (!ok) setSaveError((n) => n + 1); };

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      const [loadedSettings, t, b, g, r] = await Promise.all([
        fetchProfile(userId),
        fetchTable(TABLES.transactions, userId, rowToTx),
        fetchTable(TABLES.budgets, userId, rowToBudget),
        fetchTable(TABLES.goals, userId, rowToGoal),
        fetchTable(TABLES.rules, userId, rowToRule),
      ]);
      if (cancelled) return;

      const { newTxs, updatedRules } = generateRecurringOccurrences(r, new Date());
      const mergedTxs = newTxs.length ? [...newTxs, ...t] : t;
      setSettings(loadedSettings || SEED_SETTINGS);
      setTxs(mergedTxs); setBudgets(b); setGoals(g); setRules(updatedRules);

      if (newTxs.length) {
        newTxs.forEach((tx) => insertRow(TABLES.transactions, txToRow(tx, userId)).then(noteResult));
        updatedRules.forEach((rule) => {
          const original = r.find((x) => x.id === rule.id);
          if (original && original.lastGenerated !== rule.lastGenerated) {
            updateRow(TABLES.rules, rule.id, { last_generated: rule.lastGenerated }).then(noteResult);
          }
        });
      }

      // Conta recém-criada (zerada) + dados antigos deste navegador? Oferece
      // importar uma única vez (ver importLegacyData mais abaixo).
      const accountIsEmpty = t.length === 0 && b.length === 0 && g.length === 0 && r.length === 0;
      const legacyTx = readLegacyLocalCollection("transactions");
      setMigration({ available: accountIsEmpty && !!legacyTx && legacyTx.length > 0, importing: false });

      setReady(true);
      if (!window.__financeTestsRan) { window.__financeTestsRan = true; runSelfTests(); }
    })();
    return () => { cancelled = true; };
  }, [userId]);

  const importLegacyData = async () => {
    setMigration((m) => ({ ...m, importing: true }));
    const legacyTx = readLegacyLocalCollection("transactions") || [];
    const legacyBudgets = readLegacyLocalCollection("budgets") || [];
    const legacyGoals = readLegacyLocalCollection("goals") || [];
    const legacyRules = readLegacyLocalCollection("recurring-rules") || [];

    await Promise.all([
      ...legacyTx.map((tx) => insertRow(TABLES.transactions, txToRow({ ...tx, id: generateId() }, userId))),
      ...legacyBudgets.map((b) => insertRow(TABLES.budgets, budgetToRow({ ...b, id: generateId() }, userId))),
      ...legacyGoals.map((g) => insertRow(TABLES.goals, goalToRow({ ...g, id: generateId() }, userId))),
      ...legacyRules.map((r) => insertRow(TABLES.rules, ruleToRow({ ...r, id: generateId() }, userId))),
    ]);
    clearLegacyLocalData();

    const [t, b, g, r] = await Promise.all([
      fetchTable(TABLES.transactions, userId, rowToTx),
      fetchTable(TABLES.budgets, userId, rowToBudget),
      fetchTable(TABLES.goals, userId, rowToGoal),
      fetchTable(TABLES.rules, userId, rowToRule),
    ]);
    setTxs(t); setBudgets(b); setGoals(g); setRules(r);
    setMigration({ available: false, importing: false });
  };
  const dismissMigration = () => setMigration((m) => ({ ...m, available: false }));

  const patchSettings = (patch) => setSettings((s) => {
    const next = {
      ...s, ...patch,
      profile: { ...s.profile, ...(patch.profile || {}) },
      notifications: { ...s.notifications, ...(patch.notifications || {}) },
    };
    upsertProfile(userId, settingsToRow(next)).then(noteResult);
    return next;
  });

  const addTransactions = (list) => {
    setTxs((prev) => [...list, ...prev]);
    list.forEach((tx) => insertRow(TABLES.transactions, txToRow(tx, userId)).then(noteResult));
  };
  const deleteTransaction = (id) => {
    setTxs((prev) => prev.filter((t) => t.id !== id));
    deleteRow(TABLES.transactions, id).then(noteResult);
  };
  const duplicateTransaction = (tx) => addTransactions([{ ...tx, id: generateId(), date: todayISO(), installmentGroupId: undefined, installmentIndex: undefined, installmentTotal: undefined, recurringId: undefined }]);

  const addRule = (rule) => {
    setRules((prev) => [...prev, rule]);
    insertRow(TABLES.rules, ruleToRow(rule, userId)).then(noteResult);
  };

  const saveBudget = (budget) => {
    const exists = budgets.some((b) => b.id === budget.id);
    setBudgets((prev) => (exists ? prev.map((b) => (b.id === budget.id ? budget : b)) : [...prev, budget]));
    const row = budgetToRow(budget, userId);
    (exists ? updateRow(TABLES.budgets, budget.id, row) : insertRow(TABLES.budgets, row)).then(noteResult);
  };
  const deleteBudget = (id) => {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    deleteRow(TABLES.budgets, id).then(noteResult);
  };

  const saveGoal = (goal) => {
    const exists = goals.some((g) => g.id === goal.id);
    setGoals((prev) => (exists ? prev.map((g) => (g.id === goal.id ? goal : g)) : [...prev, goal]));
    const row = goalToRow(goal, userId);
    (exists ? updateRow(TABLES.goals, goal.id, row) : insertRow(TABLES.goals, row)).then(noteResult);
  };
  const deleteGoal = (id) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    deleteRow(TABLES.goals, id).then(noteResult);
  };
  const contributeGoal = (id, amount) => {
    const goal = goals.find((g) => g.id === id);
    if (!goal) return;
    const newSaved = Math.max(0, goal.saved + amount);
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, saved: newSaved } : g)));
    updateRow(TABLES.goals, id, { saved: newSaved }).then(noteResult);
  };

  return {
    ready, settings, patchSettings, txs, budgets, goals, rules, saveError,
    migration, importLegacyData, dismissMigration,
    addTransactions, deleteTransaction, duplicateTransaction, addRule,
    saveBudget, deleteBudget, saveGoal, deleteGoal, contributeGoal,
  };
}

/* ============================================================================
   CAMADA 6 — COMPONENTES DE UI REUTILIZÁVEIS
   ========================================================================== */

function Card({ children, style, className = "", pad = "p-5", ...rest }) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border ${pad} transition-shadow duration-200 hover:shadow-md ${className}`}
      style={{ background: "var(--surface)", borderColor: "var(--border)", boxShadow: "0 1px 2px rgba(15,23,42,0.04)", ...style }}
      {...rest}
    >
      {children}
    </div>
  );
}

function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded-xl ${className}`} style={{ background: "var(--border)" }} />;
}

function IconBadge({ Icon, tone = "primary", size = 40 }) {
  const colorVar = `var(--${tone})`;
  return (
    <div className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl" style={{ width: size, height: size, color: colorVar, background: `color-mix(in srgb, ${colorVar} 14%, transparent)` }}>
      <Icon size={Math.round(size * 0.5)} strokeWidth={2} style={{ display: "block" }} />
    </div>
  );
}

/** Marca Atlas — pico ascendente em duas cores com recorte triangular, conforme brandbook enviado. */
function AtlasMark({ size = 36, radius = 10 }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden"
      style={{ width: size, height: size, borderRadius: radius, background: "#0F172A" }}
      aria-hidden="true"
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 32 32" fill="none" style={{ display: "block" }}>
        <path d="M6 26 L16 7" stroke="#2563EB" strokeWidth="4.4" strokeLinecap="round" />
        <path d="M15.2 13 L25 26" stroke="#14B8A6" strokeWidth="4.4" strokeLinecap="round" />
        <path d="M10.5 26 L10.5 18.5 L16.5 22.7 Z" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function Tag({ tone = "text2", children }) {
  const colorVar = `var(--${tone})`;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-none" style={{ color: colorVar, background: `color-mix(in srgb, ${colorVar} 14%, transparent)` }}>
      {children}
    </span>
  );
}

/** Indicador compacto (só ícone) para marcar parcela/recorrência sem
    disputar espaço com o título do lançamento — o detalhe em texto vai
    na linha de baixo, e o title (tooltip) cobre acessibilidade no hover. */
function MiniTag({ Icon, tone, title }) {
  const colorVar = `var(--${tone})`;
  return (
    <span
      title={title}
      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
      style={{ color: colorVar, background: `color-mix(in srgb, ${colorVar} 18%, transparent)` }}
    >
      <Icon size={10} strokeWidth={2.5} />
    </span>
  );
}

function ProgressBar({ pct, tone }) {
  const clamped = Math.min(pct, 1);
  const finalTone = tone || (pct >= 1 ? "danger" : pct >= 0.8 ? "warning" : "success");
  return (
    <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "var(--bg)" }}>
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{ width: `${clamped * 100}%`, background: `var(--${finalTone})` }}
      />
    </div>
  );
}

function SectionHeader({ title, action, onAction }) {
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

function EmptyState({ Icon, title, sub, action, onAction }) {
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

function TxRow({ tx, onDelete, onDuplicate }) {
  const cat = catById(tx.category);
  const Icon = cat.icon;
  const isIncome = tx.type === "receita";
  const installmentLabel = tx.installmentTotal ? `Parcela ${tx.installmentIndex}/${tx.installmentTotal}` : null;
  return (
    <div className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors duration-150 hover:bg-[var(--bg)]">
      <IconBadge Icon={Icon} tone={isIncome ? "success" : cat.color} size={40} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-[15px] font-medium" style={{ color: "var(--text)" }}>{tx.desc}</p>
          {tx.installmentTotal && <MiniTag Icon={Layers} tone="primary" title={installmentLabel} />}
          {tx.recurringId && <MiniTag Icon={Repeat} tone="secondary" title="Recorrente" />}
        </div>
        <p className="truncate text-[13px]" style={{ color: "var(--text2)" }}>
          {cat.label} · {fmtDate(tx.date)}{installmentLabel ? ` · ${installmentLabel}` : ""}{tx.recurringId ? " · Recorrente" : ""}
        </p>
      </div>
      <span className="text-[15px] font-semibold tabular-nums" style={{ color: isIncome ? "var(--success)" : "var(--text)" }}>
        {isIncome ? "+" : "−"} {fmt(tx.amount)}
      </span>
      <div className="ml-1 flex items-center opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
        {onDuplicate && (
          <button onClick={() => onDuplicate(tx)} aria-label={`Duplicar ${tx.desc}`} className="rounded-lg p-1.5 hover:bg-[var(--primary)]/10">
            <Copy size={14} style={{ color: "var(--text2)" }} />
          </button>
        )}
        {onDelete && (
          <button onClick={() => onDelete(tx)} aria-label={`Excluir ${tx.desc}`} className="rounded-lg p-1.5 hover:bg-[var(--danger)]/10">
            <Trash2 size={14} style={{ color: "var(--danger)" }} />
          </button>
        )}
      </div>
    </div>
  );
}

const RANGES = [
  { id: "today", label: "Hoje" }, { id: "week", label: "Esta semana" },
  { id: "month", label: "Este mês" }, { id: "custom", label: "Personalizado" },
];

function FilterChips({ range, setRange, customFrom, customTo, setCustomFrom, setCustomTo }) {
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {RANGES.map((r) => {
          const active = range === r.id;
          return (
            <button
              key={r.id} onClick={() => setRange(r.id)}
              className="rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-150"
              style={{
                borderColor: active ? "var(--primary)" : "var(--border)",
                background: active ? "var(--primarySoft)" : "var(--surface)",
                color: active ? "var(--primary)" : "var(--text2)",
              }}
            >
              {r.label}
            </button>
          );
        })}
      </div>
      {range === "custom" && (
        <div className="mt-2.5 flex items-center gap-2">
          <input type="date" value={customFrom || ""} onChange={(e) => setCustomFrom(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-[12.5px] outline-none" style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }} />
          <span className="text-[12px]" style={{ color: "var(--text2)" }}>até</span>
          <input type="date" value={customTo || ""} onChange={(e) => setCustomTo(e.target.value)}
            className="rounded-lg border px-2.5 py-1.5 text-[12.5px] outline-none" style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }} />
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   CAMADA 7 — TELAS
   ========================================================================== */

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-40 w-full" />
      <div className="grid grid-cols-3 gap-2"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function BalanceCard({ hidden, onToggle, saldo, delta }) {
  return (
    <Card pad="p-6" className="relative overflow-hidden border-0" style={{ background: "linear-gradient(135deg, var(--primary) 0%, #1D4ED8 100%)", boxShadow: "0 8px 24px -8px color-mix(in srgb, var(--primary) 55%, transparent)" }}>
      <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-white/5" />
      <div className="relative flex items-center justify-between">
        <span className="text-[13px] font-medium text-white/80">Saldo atual</span>
        <button onClick={onToggle} aria-label={hidden ? "Mostrar saldo" : "Ocultar saldo"} className="rounded-lg p-1.5 text-white/80 transition-colors duration-150 hover:bg-white/15 hover:text-white">
          {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <p className="relative mt-2 text-[34px] font-bold tracking-tight text-white">{hidden ? "R$ • • • • • •" : fmt(saldo)}</p>
      <div className="relative mt-5 flex items-center gap-4 text-[13px] text-white/90">
        <TrendingUp size={14} /> {hidden ? "••••" : `${delta >= 0 ? "+" : "−"}${fmt(Math.abs(delta)).replace("R$", "")}`} este mês
      </div>
    </Card>
  );
}

function StatCard({ label, value, Icon, tone, valueTone }) {
  return (
    <Card pad="p-3.5">
      <IconBadge Icon={Icon} tone={tone} size={30} />
      <p className="mt-2.5 truncate text-[12px] font-medium leading-tight" style={{ color: "var(--text2)" }}>{label}</p>
      <p className="mt-0.5 truncate text-[17px] font-semibold leading-tight tabular-nums" style={{ color: valueTone ? `var(--${valueTone})` : "var(--text)" }}>{value}</p>
    </Card>
  );
}

function InsightsCard({ insights }) {
  if (!insights.length) return null;
  return (
    <Card>
      <div className="mb-3 flex items-center gap-2">
        <Sparkles size={16} style={{ color: "var(--primary)" }} />
        <h2 className="text-[15px] font-semibold" style={{ color: "var(--text)" }}>Insights do mês</h2>
      </div>
      <div className="space-y-2.5">
        {insights.map((ins) => (
          <div key={ins.id} className="flex items-start gap-3 rounded-xl p-2.5" style={{ background: "var(--bg)" }}>
            <IconBadge Icon={ins.Icon} tone={ins.tone} size={32} />
            <p className="pt-1.5 text-[13.5px] leading-snug" style={{ color: "var(--text)" }}>{ins.text}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function BudgetsPreview({ progress, onSeeAll }) {
  return (
    <Card>
      <SectionHeader title="Orçamentos" action="Gerenciar" onAction={onSeeAll} />
      {progress.length === 0 ? (
        <EmptyState Icon={Target} title="Nenhum orçamento definido" sub="Crie limites por categoria para acompanhar seus gastos." action="Criar orçamento" onAction={onSeeAll} />
      ) : (
        <div className="space-y-4">
          {progress.slice(0, 3).map((b) => {
            const cat = catById(b.category);
            return (
              <div key={b.id}>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="font-medium" style={{ color: "var(--text)" }}>{cat.label}</span>
                  <span style={{ color: "var(--text2)" }}>{fmt(b.spent)} <span className="opacity-60">/ {fmt(b.limit)}</span></span>
                </div>
                <ProgressBar pct={b.pct} />
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function GoalsPreview({ goals, onSeeAll }) {
  return (
    <Card>
      <SectionHeader title="Metas" action="Gerenciar" onAction={onSeeAll} />
      {goals.length === 0 ? (
        <EmptyState Icon={Compass} title="Nenhuma meta criada" sub="Defina um objetivo, como juntar dinheiro para uma viagem." action="Criar meta" onAction={onSeeAll} />
      ) : (
        <div className="space-y-4">
          {goals.slice(0, 2).map((g) => {
            const pct = g.target > 0 ? Math.min(g.saved / g.target, 1) : 0;
            return (
              <div key={g.id}>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="font-medium" style={{ color: "var(--text)" }}>{g.name}</span>
                  <span style={{ color: "var(--text2)" }}>{Math.round(pct * 100)}%</span>
                </div>
                <ProgressBar pct={pct} tone="secondary" />
                <p className="mt-1 text-[12px]" style={{ color: "var(--text2)" }}>{fmt(g.saved)} de {fmt(g.target)}</p>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function CategoryDonut({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!data.length) return (
    <Card><SectionHeader title="Gastos por categoria" /><EmptyState Icon={Inbox} title="Sem despesas neste período" /></Card>
  );
  return (
    <Card>
      <SectionHeader title="Gastos por categoria" />
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="relative h-44 w-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="label" innerRadius={54} outerRadius={78} paddingAngle={3} strokeWidth={0} isAnimationActive animationDuration={600}>
                {data.map((d, i) => <Cell key={i} fill={`var(--${d.tone})`} />)}
              </Pie>
              <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 13, color: "var(--text)" }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[11px]" style={{ color: "var(--text2)" }}>Total</span>
            <span className="text-[15px] font-semibold" style={{ color: "var(--text)" }}>{fmtShort(total)}</span>
          </div>
        </div>
        <div className="w-full flex-1 space-y-2.5">
          {data.map((d) => (
            <div key={d.label} className="flex items-center gap-2.5 text-[13px]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: `var(--${d.tone})` }} />
              <span className="flex-1 truncate" style={{ color: "var(--text)" }}>{d.label}</span>
              <span className="tabular-nums" style={{ color: "var(--text2)" }}>{fmt(d.value)}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function EvolutionChart({ data }) {
  return (
    <Card>
      <SectionHeader title="Evolução financeira" />
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="m" tick={{ fontSize: 12, fill: "var(--text2)" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "var(--text2)" }} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={44} />
            <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 13, color: "var(--text)" }} />
            <Line type="monotone" dataKey="receita" stroke="var(--success)" strokeWidth={2.5} dot={false} isAnimationActive animationDuration={700} name="Receita" />
            <Line type="monotone" dataKey="despesa" stroke="var(--danger)" strokeWidth={2.5} dot={false} isAnimationActive animationDuration={700} name="Despesa" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex items-center gap-4 text-[12px]" style={{ color: "var(--text2)" }}>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: "var(--success)" }} />Receita</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: "var(--danger)" }} />Despesa</span>
      </div>
    </Card>
  );
}

function UpcomingCard({ items }) {
  return (
    <Card>
      <SectionHeader title="Próximos vencimentos" />
      {items.length === 0 ? (
        <EmptyState Icon={Calendar} title="Nenhum vencimento próximo" sub="Contas marcadas como recorrentes aparecem aqui automaticamente." />
      ) : (
        <div className="space-y-1">
          {items.map((u) => (
            <div key={u.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors duration-150 hover:bg-[var(--bg)]">
              <IconBadge Icon={Calendar} tone="warning" size={38} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium" style={{ color: "var(--text)" }}>{u.name}</p>
                <p className="text-[12px]" style={{ color: "var(--text2)" }}>Vence em {u.due}</p>
              </div>
              <span className="text-[14px] font-semibold tabular-nums" style={{ color: "var(--text)" }}>{fmt(u.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function DashboardScreen({ loading, txs, hidden, setHidden, categoryData, evolutionData, insights, budgetProgress, goals, upcoming, onGoTo }) {
  if (loading) return <DashboardSkeleton />;
  const curKey = monthKey(new Date());
  const curTxs = txs.filter((t) => monthKey(t.date) === curKey);
  const receitaMes = sumAmount(curTxs.filter((t) => t.type === "receita"));
  const despesaMes = sumAmount(curTxs.filter((t) => t.type === "despesa"));
  const economia = receitaMes - despesaMes;
  const saldoAtual = sumAmount(txs.filter((t) => t.type === "receita")) - sumAmount(txs.filter((t) => t.type === "despesa"));

  return (
    <div className="animate-[fadeSlideIn_.25s_ease] space-y-5">
      <BalanceCard hidden={hidden} onToggle={() => setHidden((h) => !h)} saldo={saldoAtual} delta={economia} />
      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Receitas" value={fmtShort(receitaMes)} Icon={TrendingUp} tone="success" />
        <StatCard label="Despesas" value={fmtShort(despesaMes)} Icon={TrendingDown} tone="danger" />
        <StatCard label="Economia" value={fmtShort(economia)} Icon={PiggyBank} tone={economia < 0 ? "danger" : "secondary"} valueTone={economia < 0 ? "danger" : null} />
      </div>
      <InsightsCard insights={insights} />
      <div className="grid gap-5 sm:grid-cols-2">
        <BudgetsPreview progress={budgetProgress} onSeeAll={() => onGoTo("relatorios", "orcamentos")} />
        <GoalsPreview goals={goals} onSeeAll={() => onGoTo("relatorios", "metas")} />
      </div>
      <CategoryDonut data={categoryData} />
      <EvolutionChart data={evolutionData} />
      <UpcomingCard items={upcoming} />
      <Card pad="p-5">
        <SectionHeader title="Últimas movimentações" action="Ver todas" onAction={() => onGoTo("despesas")} />
        <div className="space-y-0.5">
          {sortByDateDesc(curTxs).slice(0, 5).map((tx) => <TxRow key={tx.id} tx={tx} />)}
        </div>
      </Card>
    </div>
  );
}

function ListScreen({ type, txs, loading, onDelete, onDuplicate, onOpenAdd }) {
  const title = type === "receita" ? "Receitas" : "Despesas";
  const tone = type === "receita" ? "success" : "danger";
  const [range, setRange] = useState("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [query, setQuery] = useState("");

  const base = txs.filter((t) => t.type === type);
  const searched = query ? base.filter((t) => normalize(t.desc).includes(normalize(query)) || normalize(catById(t.category).label).includes(normalize(query))) : base;
  const filtered = sortByDateDesc(searched.filter((t) => isInRange(t.date, range, customFrom, customTo)));
  const total = filtered.reduce((s, t) => s + t.amount, 0);

  return (
    <div className="animate-[fadeSlideIn_.25s_ease] space-y-5">
      <Card pad="p-5" className="border-0" style={{ background: `color-mix(in srgb, var(--${tone}) 12%, var(--surface))` }}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium" style={{ color: "var(--text2)" }}>Total de {title.toLowerCase()} no período</p>
            <p className="mt-1 text-[26px] font-bold tabular-nums" style={{ color: `var(--${tone})` }}>{fmt(total)}</p>
          </div>
          <button
            onClick={() => onOpenAdd(type)}
            aria-label={`Adicionar ${type === "receita" ? "receita" : "despesa"}`}
            className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-white transition-transform duration-150 active:scale-95"
            style={{ background: `var(--${tone})` }}
          >
            <Plus size={15} /> Adicionar
          </button>
        </div>
      </Card>

      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text2)" }} />
        <input
          value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Buscar em ${title.toLowerCase()}...`}
          className="w-full rounded-xl border py-2.5 pl-9 pr-3 text-[14px] outline-none transition-colors duration-150 focus:border-[var(--primary)]"
          style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }}
        />
      </div>

      <FilterChips range={range} setRange={setRange} customFrom={customFrom} customTo={customTo} setCustomFrom={setCustomFrom} setCustomTo={setCustomTo} />

      <Card pad="p-5">
        <SectionHeader title={`${filtered.length} lançamento${filtered.length === 1 ? "" : "s"}`} />
        {loading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            Icon={type === "receita" ? ArrowUpCircle : ArrowDownCircle}
            title={query ? "Nada encontrado" : `Nenhum${type === "receita" ? "a receita" : "a despesa"} neste período`}
            sub={query ? "Tente outra busca ou período." : "Toque no botão “+” para adicionar."}
            action={!query ? "Adicionar agora" : null}
            onAction={() => onOpenAdd(type)}
          />
        ) : (
          <div className="space-y-0.5">
            {filtered.map((tx) => <TxRow key={tx.id} tx={tx} onDelete={onDelete} onDuplicate={onDuplicate} />)}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ---- Sub-telas de Relatórios: Visão geral / Orçamentos / Metas / Linha do tempo ---- */

const REPORT_TABS = [
  { id: "geral", label: "Visão geral" }, { id: "orcamentos", label: "Orçamentos" },
  { id: "metas", label: "Metas" }, { id: "linha", label: "Linha do tempo" },
];

function BudgetModal({ open, onClose, onSave, existingCategories }) {
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState("");
  useEffect(() => { if (open) { setCategory(CATEGORIES.find((c) => !existingCategories.includes(c.id))?.id || ""); setLimit(""); } }, [open]);
  if (!open) return null;
  const canSave = category && Number(limit.replace(",", ".")) > 0;
  return (
    <ModalShell onClose={onClose} title="Novo orçamento">
      <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Categoria</label>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {CATEGORIES.map((c) => {
          const Icon = c.icon, active = category === c.id, taken = existingCategories.includes(c.id);
          return (
            <button key={c.id} disabled={taken} onClick={() => setCategory(c.id)}
              className="flex min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-1 py-2.5 transition-all duration-150 disabled:opacity-30"
              style={{ borderColor: active ? `var(--${c.color})` : "var(--border)", background: active ? `color-mix(in srgb, var(--${c.color}) 12%, transparent)` : "var(--bg)" }}>
              <Icon size={17} className="shrink-0" style={{ color: active ? `var(--${c.color})` : "var(--text2)" }} />
              <span className="w-full truncate text-center text-[11px] font-medium leading-tight" style={{ color: active ? `var(--${c.color})` : "var(--text2)" }}>{c.label}</span>
            </button>
          );
        })}
      </div>
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Limite mensal</label>
      <div className="mb-5 flex items-center gap-2 rounded-xl border px-3.5 py-3" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
        <span className="text-[15px] font-medium" style={{ color: "var(--text2)" }}>R$</span>
        <input inputMode="decimal" placeholder="0,00" value={limit} onChange={(e) => setLimit(sanitizeAmountInput(e.target.value))}
          className="w-full bg-transparent text-[18px] font-semibold outline-none" style={{ color: "var(--text)" }} />
      </div>
      <button disabled={!canSave} onClick={() => canSave && onSave({ id: generateId("b"), category, limit: Number(limit.replace(",", ".")) })}
        className="w-full rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:opacity-40" style={{ background: "var(--primary)" }}>
        Salvar orçamento
      </button>
    </ModalShell>
  );
}

function GoalModal({ open, onClose, onSave }) {
  const [name, setName] = useState(""); const [target, setTarget] = useState(""); const [deadline, setDeadline] = useState("");
  useEffect(() => { if (open) { setName(""); setTarget(""); setDeadline(""); } }, [open]);
  if (!open) return null;
  const canSave = name.trim() && Number(target.replace(",", ".")) > 0;
  return (
    <ModalShell onClose={onClose} title="Nova meta">
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Nome da meta</label>
      <input placeholder="Ex.: Viagem para o Nordeste" value={name} onChange={(e) => setName(e.target.value)}
        className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Valor alvo</label>
      <div className="mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-3" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
        <span className="text-[15px] font-medium" style={{ color: "var(--text2)" }}>R$</span>
        <input inputMode="decimal" placeholder="0,00" value={target} onChange={(e) => setTarget(sanitizeAmountInput(e.target.value))}
          className="w-full bg-transparent text-[18px] font-semibold outline-none" style={{ color: "var(--text)" }} />
      </div>
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Prazo (opcional)</label>
      <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)}
        className="mb-5 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />
      <button disabled={!canSave} onClick={() => canSave && onSave({ id: generateId("g"), name: name.trim(), target: Number(target.replace(",", ".")), saved: 0, deadline: deadline || null })}
        className="w-full rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:opacity-40" style={{ background: "var(--primary)" }}>
        Criar meta
      </button>
    </ModalShell>
  );
}

function ToggleRow({ label, sub, checked, onChange }) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-medium" style={{ color: "var(--text)" }}>{label}</p>
        {sub && <p className="text-[12px]" style={{ color: "var(--text2)" }}>{sub}</p>}
      </div>
      <button
        role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className="relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200"
        style={{ background: checked ? "var(--primary)" : "var(--border)" }}
      >
        <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200" style={{ left: checked ? 22 : 2 }} />
      </button>
    </div>
  );
}

function ProfileModal({ open, onClose, profile, onSave }) {
  const [name, setName] = useState(profile.name);
  useEffect(() => { if (open) setName(profile.name); }, [open, profile]);
  if (!open) return null;
  const canSave = name.trim().length > 0;
  return (
    <ModalShell onClose={onClose} title="Editar perfil">
      <div className="mb-5 flex justify-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full text-[20px] font-semibold text-white" style={{ background: "var(--primary)" }}>{initials(name)}</div>
      </div>
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Nome</label>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome"
        className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />
      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>E-mail da conta</label>
      <input value={profile.email} disabled readOnly
        className="mb-5 w-full cursor-not-allowed rounded-xl border px-3.5 py-3 text-[14px] outline-none" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text2)" }} />
      <button disabled={!canSave} onClick={() => canSave && onSave({ name: name.trim() })}
        className="w-full rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:opacity-40" style={{ background: "var(--primary)" }}>
        Salvar
      </button>
      <p className="mt-3 text-center text-[11.5px]" style={{ color: "var(--text2)" }}>O e-mail é o mesmo usado para entrar na conta e não pode ser alterado por aqui.</p>
    </ModalShell>
  );
}

function NotificationsModal({ open, onClose, notifications, onSave, onTest }) {
  const [permission, setPermission] = useState("default");
  const [budgetAlerts, setBudgetAlerts] = useState(notifications.budgetAlerts);
  const [insightAlerts, setInsightAlerts] = useState(notifications.insightAlerts);

  useEffect(() => {
    if (open) {
      setBudgetAlerts(notifications.budgetAlerts);
      setInsightAlerts(notifications.insightAlerts);
      setPermission(notificationsSupported() ? Notification.permission : "unsupported");
    }
  }, [open, notifications]);

  if (!open) return null;

  const handleEnable = async () => setPermission(await requestNotificationPermission());
  const save = () => onSave({ budgetAlerts, insightAlerts });

  return (
    <ModalShell onClose={onClose} title="Notificações">
      {permission === "unsupported" ? (
        <p className="mb-4 text-[13px] leading-relaxed" style={{ color: "var(--text2)" }}>
          Este navegador não tem suporte a notificações do sistema. Os alertas abaixo ainda aparecem como avisos dentro do app.
        </p>
      ) : permission !== "granted" ? (
        <div className="mb-4 rounded-xl p-3.5" style={{ background: "var(--bg)" }}>
          <p className="text-[13px] leading-relaxed" style={{ color: "var(--text)" }}>Ative as notificações do navegador para receber estes alertas mesmo com o app em segundo plano.</p>
          <button onClick={handleEnable} disabled={permission === "denied"} className="mt-3 rounded-xl px-4 py-2 text-[13px] font-semibold text-white transition-transform duration-150 active:scale-95 disabled:opacity-50" style={{ background: "var(--primary)" }}>
            {permission === "denied" ? "Bloqueado pelo navegador" : "Ativar notificações"}
          </button>
          {permission === "denied" && <p className="mt-2 text-[12px]" style={{ color: "var(--text2)" }}>Você bloqueou as notificações para este site. Para ativar, habilite manualmente nas configurações do navegador.</p>}
        </div>
      ) : (
        <div className="mb-4 flex items-center gap-2 rounded-xl p-3" style={{ background: "var(--bg)" }}>
          <IconBadge Icon={Check} tone="success" size={26} />
          <span className="text-[13px] font-medium" style={{ color: "var(--text)" }}>Notificações ativadas neste navegador</span>
        </div>
      )}

      <div className="divide-y" style={{ borderColor: "var(--border)" }}>
        <ToggleRow label="Orçamento estourado" sub="Avisar quando uma categoria passar do limite definido" checked={budgetAlerts} onChange={setBudgetAlerts} />
        <ToggleRow label="Insights do mês" sub="Avisar sobre mudanças relevantes nos seus gastos" checked={insightAlerts} onChange={setInsightAlerts} />
      </div>

      <button onClick={onTest} className="mt-5 w-full rounded-xl border py-3 text-[13.5px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
        Enviar notificação de teste
      </button>
      <button onClick={save} className="mt-3 w-full rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150" style={{ background: "var(--primary)" }}>
        Salvar preferências
      </button>
    </ModalShell>
  );
}

function ContributePopover({ goal, onContribute, onClose }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  useEscapeClose(true, onClose);

  const submit = () => {
    const n = Number(value.replace(",", "."));
    if (!(n > 0)) { setError(true); return; }
    onContribute(goal.id, n);
    onClose();
  };

  return (
    <div className="mt-3 rounded-xl border p-2.5" style={{ borderColor: error ? "var(--danger)" : "var(--border)", background: "var(--bg)" }}>
      <div className="flex items-center gap-2">
        <span className="pl-1 text-[13px] font-medium" style={{ color: "var(--text2)" }}>R$</span>
        <input
          autoFocus inputMode="decimal" placeholder="0,00" value={value}
          onChange={(e) => { setValue(sanitizeAmountInput(e.target.value)); setError(false); }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          className="w-full bg-transparent text-[14px] font-semibold outline-none" style={{ color: "var(--text)" }}
        />
        <button onClick={submit} className="rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-white" style={{ background: "var(--secondary)" }}>Adicionar</button>
        <button onClick={onClose} aria-label="Cancelar" className="rounded-lg p-1.5"><X size={15} style={{ color: "var(--text2)" }} /></button>
      </div>
      {error && <p className="mt-1.5 pl-1 text-[12px]" style={{ color: "var(--danger)" }}>Digite um valor válido maior que zero.</p>}
    </div>
  );
}

function BudgetsScreen({ progress, onAdd, onDelete }) {
  return (
    <div className="space-y-3">
      <button onClick={onAdd} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-[13.5px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--primary)" }}>
        <PlusCircle size={16} /> Novo orçamento
      </button>
      {progress.length === 0 ? (
        <Card><EmptyState Icon={Target} title="Nenhum orçamento ainda" sub="Defina limites mensais por categoria para manter o controle." /></Card>
      ) : progress.map((b) => {
        const cat = catById(b.category);
        return (
          <Card key={b.id} pad="p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2.5"><IconBadge Icon={cat.icon} tone={cat.color} size={32} /><span className="text-[14px] font-medium" style={{ color: "var(--text)" }}>{cat.label}</span></div>
              <div className="flex items-center gap-2">
                {b.pct >= 1 && <Tag tone="danger"><AlertTriangle size={10} />Estourou</Tag>}
                <button onClick={() => onDelete(b)} aria-label="Remover orçamento" className="rounded-lg p-1.5 hover:bg-[var(--danger)]/10"><Trash2 size={14} style={{ color: "var(--text2)" }} /></button>
              </div>
            </div>
            <ProgressBar pct={b.pct} />
            <div className="mt-1.5 flex justify-between text-[12.5px]" style={{ color: "var(--text2)" }}>
              <span>{fmt(b.spent)} gastos</span><span>limite {fmt(b.limit)}</span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function GoalsScreen({ goals, onAdd, onDelete, onContribute }) {
  const [openId, setOpenId] = useState(null);
  return (
    <div className="space-y-3">
      <button onClick={onAdd} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-[13.5px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--primary)" }}>
        <PlusCircle size={16} /> Nova meta
      </button>
      {goals.length === 0 ? (
        <Card><EmptyState Icon={Compass} title="Nenhuma meta ainda" sub="Que tal começar juntando dinheiro para algo especial?" /></Card>
      ) : goals.map((g) => {
        const pct = g.target > 0 ? Math.min(g.saved / g.target, 1) : 0;
        return (
          <Card key={g.id} pad="p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <IconBadge Icon={Target} tone="secondary" size={32} />
                <div>
                  <p className="text-[14px] font-medium" style={{ color: "var(--text)" }}>{g.name}</p>
                  {g.deadline && <p className="text-[12px]" style={{ color: "var(--text2)" }}>até {new Date(g.deadline + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}</p>}
                </div>
              </div>
              <button onClick={() => onDelete(g)} aria-label="Remover meta" className="rounded-lg p-1.5 hover:bg-[var(--danger)]/10"><Trash2 size={14} style={{ color: "var(--text2)" }} /></button>
            </div>
            <ProgressBar pct={pct} tone="secondary" />
            <div className="mt-1.5 flex items-center justify-between text-[12.5px]" style={{ color: "var(--text2)" }}>
              <span>{fmt(g.saved)} de {fmt(g.target)}</span>
              <button onClick={() => setOpenId(openId === g.id ? null : g.id)} className="font-semibold" style={{ color: "var(--primary)" }}>+ Adicionar valor</button>
            </div>
            {openId === g.id && <ContributePopover goal={g} onContribute={onContribute} onClose={() => setOpenId(null)} />}
          </Card>
        );
      })}
    </div>
  );
}

function TimelineScreen({ txs }) {
  const grouped = useMemo(() => {
    const byDay = {};
    [...txs].sort((a, b) => (a.date < b.date ? 1 : -1)).forEach((t) => { (byDay[t.date] ||= []).push(t); });
    return Object.entries(byDay);
  }, [txs]);

  if (!grouped.length) return <Card><EmptyState Icon={CalendarRange} title="Sem lançamentos para exibir" /></Card>;

  return (
    <div className="relative pl-5">
      <div className="absolute bottom-2 left-[7px] top-2 w-px" style={{ background: "var(--border)" }} />
      <div className="space-y-6">
        {grouped.map(([date, list]) => {
          const net = list.reduce((s, t) => s + (t.type === "receita" ? t.amount : -t.amount), 0);
          return (
            <div key={date} className="relative">
              <span className="absolute -left-5 top-1.5 h-3.5 w-3.5 rounded-full border-2" style={{ borderColor: "var(--primary)", background: "var(--bg)" }} />
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[13px] font-semibold" style={{ color: "var(--text)" }}>{new Date(date + "T00:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "short" })}</p>
                <span className="text-[12.5px] font-semibold tabular-nums" style={{ color: net >= 0 ? "var(--success)" : "var(--danger)" }}>{net >= 0 ? "+" : "−"} {fmt(Math.abs(net))}</span>
              </div>
              <Card pad="p-2">
                <div className="space-y-0.5">
                  {list.map((tx) => <TxRow key={tx.id} tx={tx} />)}
                </div>
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReportsScreen({ subTab, setSubTab, categoryData, evolutionData, budgetProgress, goals, txs, loading, onAddBudget, onDeleteBudget, onAddGoal, onDeleteGoal, onContributeGoal, modals, setModals }) {
  if (loading) return <DashboardSkeleton />;
  return (
    <div className="space-y-5">
      <div
        className="sticky top-[64px] z-20 -mx-5 flex gap-2 overflow-x-auto px-5 py-2 lg:-mx-8 lg:px-8"
        style={{ background: "var(--bg)" }}
      >
        {REPORT_TABS.map((t) => {
          const active = subTab === t.id;
          return (
            <button key={t.id} onClick={() => setSubTab(t.id)} className="shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-150"
              style={{ borderColor: active ? "var(--primary)" : "var(--border)", background: active ? "var(--primarySoft)" : "var(--surface)", color: active ? "var(--primary)" : "var(--text2)" }}>
              {t.label}
            </button>
          );
        })}
      </div>

      <div key={subTab} className="animate-[fadeSlideIn_.25s_ease] space-y-5">
        {subTab === "geral" && (
          <>
            <Card>
              <SectionHeader title="Receitas x Despesas (6 meses)" />
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={evolutionData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={4}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="m" tick={{ fontSize: 12, fill: "var(--text2)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: "var(--text2)" }} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={44} />
                    <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 13, color: "var(--text)" }} cursor={{ fill: "var(--bg)" }} />
                    <Bar dataKey="receita" fill="var(--success)" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={600} name="Receita" />
                    <Bar dataKey="despesa" fill="var(--danger)" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={600} name="Despesa" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <CategoryDonut data={categoryData} />
            <EvolutionChart data={evolutionData} />
          </>
        )}
        {subTab === "orcamentos" && <BudgetsScreen progress={budgetProgress} onAdd={() => setModals((m) => ({ ...m, budget: true }))} onDelete={onDeleteBudget} />}
        {subTab === "metas" && <GoalsScreen goals={goals} onAdd={() => setModals((m) => ({ ...m, goal: true }))} onDelete={onDeleteGoal} onContribute={onContributeGoal} />}
        {subTab === "linha" && <TimelineScreen txs={txs} />}
      </div>

      <BudgetModal open={modals.budget} onClose={() => setModals((m) => ({ ...m, budget: false }))} existingCategories={budgetProgress.map((b) => b.category)} onSave={(b) => { onAddBudget(b); setModals((m) => ({ ...m, budget: false })); }} />
      <GoalModal open={modals.goal} onClose={() => setModals((m) => ({ ...m, goal: false }))} onSave={(g) => { onAddGoal(g); setModals((m) => ({ ...m, goal: false })); }} />
    </div>
  );
}

function ConfigRow({ Icon, label, sub, danger, onClick, right, disabled }) {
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

function ConfigScreen({ dark, setDark, onReplayOnboarding, profile, onOpenProfile, notifications, onOpenNotifications, onSignOut }) {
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
        <ConfigRow Icon={CreditCard} label="Contas e cartões" sub="Conecte contas bancárias e cartões automaticamente" disabled right={<Tag tone="text2">Em breve</Tag>} />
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
        <ConfigRow Icon={LogOut} label="Sair da conta" danger onClick={onSignOut} />
      </Card>

      <p className="pb-2 pt-1 text-center text-[12px]" style={{ color: "var(--text2)" }}>Atlas · versão 1.3.0 · dados sincronizados com a sua conta</p>
    </div>
  );
}

/* ============================================================================
   CAMADA 8 — MODAIS E OVERLAYS
   ========================================================================== */

/** Fecha com a tecla Esc enquanto o modal/overlay estiver ativo. */
function useEscapeClose(active, onClose) {
  useEffect(() => {
    if (!active) return;
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [active, onClose]);
}

/** Prende o foco do teclado dentro do container enquanto ativo (Tab/Shift+Tab
    não escapam para o conteúdo por trás) e devolve o foco a quem abriu o
    modal ao fechar. Se o próprio conteúdo já tiver um autofoco (ex.: campo
    de valor do lançamento rápido), este hook não o sobrescreve — só assume
    o foco como reserva, depois de um pequeno atraso. */
function useFocusTrap(active, containerRef) {
  useEffect(() => {
    if (!active || !containerRef.current) return;
    const container = containerRef.current;
    const selector = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const getFocusable = () => Array.from(container.querySelectorAll(selector));
    const previouslyFocused = document.activeElement;

    const focusTimer = setTimeout(() => {
      if (!container.contains(document.activeElement)) {
        (getFocusable()[0] || container).focus();
      }
    }, 80);

    const handleKeyDown = (e) => {
      if (e.key !== "Tab") return;
      const items = getFocusable();
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === "function") previouslyFocused.focus();
    };
  }, [active, containerRef]);
}

function ModalShell({ children, onClose, title }) {
  const panelRef = useRef(null);
  useEscapeClose(true, onClose);
  useFocusTrap(true, panelRef);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-[fadeIn_.2s_ease] bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={panelRef} tabIndex={-1} className="relative z-10 w-full max-w-md animate-[slideUp_.25s_ease] rounded-t-3xl border p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] outline-none sm:rounded-3xl" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[16px] font-semibold" style={{ color: "var(--text)" }}>{title}</h3>
          <button onClick={onClose} aria-label="Fechar" className="rounded-lg p-1.5 transition-colors duration-150 hover:bg-[var(--bg)]"><X size={18} style={{ color: "var(--text2)" }} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Confirmação antes de qualquer exclusão destrutiva (lançamento, orçamento,
    meta). Reaproveita o ModalShell, então já fecha com Esc e prende o foco. */
function ConfirmDialog({ state, onCancel }) {
  if (!state) return null;
  return (
    <ModalShell onClose={onCancel} title={state.title}>
      <p className="mb-5 text-[14px] leading-relaxed" style={{ color: "var(--text2)" }}>{state.message}</p>
      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 rounded-xl border py-3 text-[14px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
          Cancelar
        </button>
        <button
          onClick={() => { state.onConfirm(); onCancel(); }}
          className="flex-1 rounded-xl py-3 text-[14px] font-semibold text-white transition-transform duration-150 active:scale-[.98]"
          style={{ background: state.tone === "primary" ? "var(--primary)" : "var(--danger)" }}
        >
          {state.confirmLabel || "Excluir"}
        </button>
      </div>
    </ModalShell>
  );
}

function Stepper({ value, setValue, min = 2, max = 24 }) {
  return (
    <div className="flex items-center gap-3">
      <button onClick={() => setValue(Math.max(min, value - 1))} className="flex h-9 w-9 items-center justify-center rounded-lg border text-[16px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>−</button>
      <span className="w-10 text-center text-[15px] font-semibold tabular-nums" style={{ color: "var(--text)" }}>{value}x</span>
      <button onClick={() => setValue(Math.min(max, value + 1))} className="flex h-9 w-9 items-center justify-center rounded-lg border text-[16px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>+</button>
    </div>
  );
}

function QuickAdd({ open, onClose, onSave, defaultType }) {
  const [type, setType] = useState(defaultType || "despesa");
  const [amount, setAmount] = useState(""); const [desc, setDesc] = useState(""); const [category, setCategory] = useState("alimentacao");
  const [mode, setMode] = useState("unico"); // unico | parcelado | recorrente
  const [installments, setInstallments] = useState(2);
  const [dayOfMonth, setDayOfMonth] = useState(new Date().getDate());
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setType(defaultType || "despesa"); setAmount(""); setDesc(""); setCategory("alimentacao");
      setMode("unico"); setInstallments(2); setDayOfMonth(new Date().getDate());
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open, defaultType]);

  if (!open) return null;
  const canSave = amount && Number(amount.replace(",", ".")) > 0 && desc.trim().length > 0;

  const submit = () => {
    if (!canSave) return;
    const amt = Number(amount.replace(",", "."));
    const base = { category, desc: desc.trim(), amount: amt, date: todayISO() };
    if (type === "despesa" && mode === "parcelado" && installments > 1) {
      onSave({ kind: "installments", list: generateInstallments(base, installments), message: `Compra parcelada em ${installments}x` });
    } else if (mode === "recorrente") {
      const rule = { id: generateId("rule"), type, category, desc: desc.trim(), amount: amt, dayOfMonth, lastGenerated: monthKey(new Date()), active: true };
      const first = { id: generateId(), type, category, desc: desc.trim(), amount: amt, date: todayISO(), recurringId: rule.id };
      onSave({ kind: "recurring", list: [first], rule, message: "Lançamento recorrente criado" });
    } else {
      onSave({ kind: "single", list: [{ id: generateId(), type, ...base }], message: type === "receita" ? "Receita adicionada" : "Despesa adicionada" });
    }
  };

  return (
    <ModalShell onClose={onClose} title="Nova movimentação">
      <div className="mb-4 flex rounded-xl p-1" style={{ background: "var(--bg)" }}>
        {[{ id: "despesa", label: "Despesa" }, { id: "receita", label: "Receita" }].map((opt) => (
          <button key={opt.id} onClick={() => { setType(opt.id); if (opt.id === "receita" && mode === "parcelado") setMode("unico"); }}
            className="flex-1 rounded-lg py-2 text-[13px] font-semibold transition-all duration-200"
            style={{ background: type === opt.id ? "var(--surface)" : "transparent", color: type === opt.id ? (opt.id === "receita" ? "var(--success)" : "var(--danger)") : "var(--text2)", boxShadow: type === opt.id ? "0 1px 3px rgba(15,23,42,0.08)" : "none" }}>
            {opt.label}
          </button>
        ))}
      </div>

      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Valor {mode === "parcelado" ? "total" : ""}</label>
      <div className="mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-3" style={{ borderColor: "var(--border)", background: "var(--bg)" }}>
        <span className="text-[15px] font-medium" style={{ color: "var(--text2)" }}>R$</span>
        <input ref={inputRef} inputMode="decimal" placeholder="0,00" value={amount} onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))} className="w-full bg-transparent text-[20px] font-semibold outline-none" style={{ color: "var(--text)" }} />
      </div>

      <label className="mb-1 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Descrição</label>
      <input placeholder="Ex.: Supermercado" value={desc} onChange={(e) => setDesc(e.target.value)} className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }} />

      <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Categoria</label>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {CATEGORIES.map((c) => {
          const Icon = c.icon, active = category === c.id;
          return (
            <button key={c.id} onClick={() => setCategory(c.id)} className="flex min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-1 py-2.5 transition-all duration-150" style={{ borderColor: active ? `var(--${c.color})` : "var(--border)", background: active ? `color-mix(in srgb, var(--${c.color}) 12%, transparent)` : "var(--bg)" }}>
              <Icon size={17} className="shrink-0" style={{ color: active ? `var(--${c.color})` : "var(--text2)" }} />
              <span className="w-full truncate text-center text-[11px] font-medium leading-tight" style={{ color: active ? `var(--${c.color})` : "var(--text2)" }}>{c.label}</span>
            </button>
          );
        })}
      </div>

      <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text2)" }}>Repetição</label>
      <div className="mb-2 grid grid-cols-3 gap-2">
        {[{ id: "unico", label: "Único", Icon: Check }, { id: "parcelado", label: "Parcelar", Icon: Layers, disabled: type !== "despesa" }, { id: "recorrente", label: "Recorrente", Icon: Repeat }].map((opt) => {
          const active = mode === opt.id;
          return (
            <button key={opt.id} disabled={opt.disabled} onClick={() => setMode(opt.id)} className="flex min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-1 py-2.5 transition-all duration-150 disabled:opacity-30"
              style={{ borderColor: active ? "var(--primary)" : "var(--border)", background: active ? "var(--primarySoft)" : "var(--bg)" }}>
              <opt.Icon size={17} className="shrink-0" style={{ color: active ? "var(--primary)" : "var(--text2)" }} />
              <span className="w-full truncate text-center text-[11px] font-medium leading-tight" style={{ color: active ? "var(--primary)" : "var(--text2)" }}>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {mode === "parcelado" && (
        <div className="mb-3 flex items-center justify-between rounded-xl p-3" style={{ background: "var(--bg)" }}>
          <div>
            <p className="text-[13px] font-medium" style={{ color: "var(--text)" }}>Número de parcelas</p>
            {amount && <p className="text-[12px]" style={{ color: "var(--text2)" }}>{installments}x de {fmt(Number(amount.replace(",", ".")) / installments)}</p>}
          </div>
          <Stepper value={installments} setValue={setInstallments} />
        </div>
      )}
      {mode === "recorrente" && (
        <div className="mb-3 rounded-xl p-3" style={{ background: "var(--bg)" }}>
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium" style={{ color: "var(--text)" }}>Repete todo dia</p>
            <input type="number" min={1} max={31} value={dayOfMonth} onChange={(e) => setDayOfMonth(Math.min(31, Math.max(1, Number(e.target.value) || 1)))} className="w-16 rounded-lg border px-2 py-1.5 text-center text-[14px] outline-none" style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }} />
          </div>
          {dayOfMonth > 28 && (
            <p className="mt-2 text-[11.5px] leading-snug" style={{ color: "var(--text2)" }}>Em meses mais curtos, o lançamento cai automaticamente no último dia do mês.</p>
          )}
        </div>
      )}

      <button onClick={submit} disabled={!canSave} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold text-white transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-40" style={{ background: "var(--primary)" }}>
        <Plus size={17} /> Salvar movimentação
      </button>
    </ModalShell>
  );
}

function SearchOverlay({ open, onClose, txs, onDuplicate, onDelete }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  useEffect(() => { if (open) { setQuery(""); setTimeout(() => inputRef.current?.focus(), 60); } }, [open]);
  useEscapeClose(open, onClose);
  useFocusTrap(open, containerRef);
  if (!open) return null;
  const results = sortByDateDesc(searchTransactions(txs, query));
  return (
    <div ref={containerRef} tabIndex={-1} className="fixed inset-0 z-50 flex flex-col outline-none" style={{ background: "var(--bg)" }} role="dialog" aria-modal="true" aria-label="Pesquisar">
      <div className="flex items-center gap-2 border-b px-4 py-4" style={{ borderColor: "var(--border)" }}>
        <Search size={18} style={{ color: "var(--text2)" }} />
        <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por descrição ou categoria..." className="flex-1 bg-transparent text-[15px] outline-none" style={{ color: "var(--text)" }} />
        <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-[13px] font-semibold" style={{ color: "var(--primary)" }}>Cancelar</button>
      </div>
      <div className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto px-4 py-4">
        {!query ? (
          <EmptyState Icon={Search} title="Pesquise seus lançamentos" sub="Digite uma descrição ou categoria, como “mercado” ou “transporte”." />
        ) : results.length === 0 ? (
          <EmptyState Icon={Inbox} title="Nada encontrado" sub={`Nenhum resultado para “${query}”.`} />
        ) : (
          <Card pad="p-2">
            <div className="space-y-0.5">
              {results.map((tx) => <TxRow key={tx.id} tx={tx} onDuplicate={onDuplicate} onDelete={onDelete} />)}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function Toast({ message }) {
  if (!message) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      <div className="pointer-events-auto flex animate-[toastIn_.25s_ease] items-center gap-2 rounded-full border px-4 py-2.5 shadow-lg" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <span className="flex h-5 w-5 items-center justify-center rounded-full" style={{ background: "var(--success)" }}><Check size={13} color="white" strokeWidth={3} /></span>
        <span className="text-[13px] font-medium" style={{ color: "var(--text)" }}>{message}</span>
      </div>
    </div>
  );
}

const ONBOARDING_SLIDES = [
  { mark: true, title: "Bem-vinda ao Atlas", text: "Seu dinheiro. Suas decisões. Seu futuro. Organize receitas e despesas com clareza, sem planilhas e sem complicação." },
  { Icon: Target, title: "Orçamentos e metas", text: "Defina limites por categoria e junte dinheiro para o que importa, acompanhando o progresso." },
  { Icon: PlusCircle, title: "Lançamentos em segundos", text: "Toque no botão “+”, preencha o essencial e pronto — leva menos de 15 segundos." },
  { nameStep: true, title: "Como podemos te chamar?", text: "Usamos seu nome só para personalizar a saudação — fica salvo na sua conta." },
];

function Onboarding({ open, initialName, onFinish }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialName || "");
  const containerRef = useRef(null);
  useEffect(() => { if (open) { setStep(0); setName(initialName || ""); } }, [open, initialName]);
  useEscapeClose(open, () => onFinish(null));
  useFocusTrap(open, containerRef);
  if (!open) return null;
  const slide = ONBOARDING_SLIDES[step];
  const last = step === ONBOARDING_SLIDES.length - 1;
  const finish = () => onFinish(name.trim() || null);
  return (
    <div ref={containerRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Apresentação inicial" className="fixed inset-0 z-[70] flex flex-col items-center justify-between px-8 py-12 outline-none" style={{ background: "var(--bg)" }}>
      <div className="flex w-full justify-end">
        <button onClick={() => onFinish(null)} className="text-[13px] font-medium" style={{ color: "var(--text2)" }}>Pular</button>
      </div>
      <div key={step} className="flex flex-1 animate-[fadeSlideIn_.3s_ease] flex-col items-center justify-center text-center">
        {slide.nameStep ? (
          <>
            <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl text-[26px] font-semibold text-white" style={{ background: "var(--primary)" }}>
              {initials(name || "?")}
            </div>
            <h2 className="mb-2 text-[22px] font-bold" style={{ color: "var(--text)" }}>{slide.title}</h2>
            <p className="mb-5 max-w-xs text-[14.5px] leading-relaxed" style={{ color: "var(--text2)" }}>{slide.text}</p>
            <input
              autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome"
              onKeyDown={(e) => e.key === "Enter" && finish()}
              className="w-full max-w-xs rounded-xl border px-3.5 py-3 text-center text-[16px] font-medium outline-none transition-colors duration-150 focus:border-[var(--primary)]"
              style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }}
            />
          </>
        ) : (
          <>
            {slide.mark ? (
              <div className="mb-6"><AtlasMark size={96} radius={28} /></div>
            ) : (
              <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl" style={{ background: "var(--primarySoft)", color: "var(--primary)" }}>
                <slide.Icon size={40} />
              </div>
            )}
            <h2 className="mb-2 text-[22px] font-bold" style={{ color: "var(--text)" }}>{slide.title}</h2>
            <p className="max-w-xs text-[14.5px] leading-relaxed" style={{ color: "var(--text2)" }}>{slide.text}</p>
          </>
        )}
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center gap-1.5">
          {ONBOARDING_SLIDES.map((_, i) => <span key={i} className="h-1.5 rounded-full transition-all duration-200" style={{ width: i === step ? 20 : 6, background: i === step ? "var(--primary)" : "var(--border)" }} />)}
        </div>
        <div className="flex items-center gap-3">
          {step > 0 && <button onClick={() => setStep((s) => s - 1)} className="flex h-12 w-12 items-center justify-center rounded-xl border" style={{ borderColor: "var(--border)" }}><ChevronLeft size={18} style={{ color: "var(--text2)" }} /></button>}
          <button onClick={() => (last ? finish() : setStep((s) => s + 1))} className="flex-1 rounded-xl py-3.5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[.98]" style={{ background: "var(--primary)" }}>
            {last ? "Concluir" : "Continuar"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   CAMADA 9 — NAVEGAÇÃO E LAYOUT
   ========================================================================== */

function BottomNav({ tab, setTab }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-lg lg:hidden" style={{ background: "color-mix(in srgb, var(--surface) 92%, transparent)", borderColor: "var(--border)" }} aria-label="Navegação principal">
      <div className="mx-auto grid max-w-md grid-cols-5 items-center">
        {NAV.map((n) => <NavBtn key={n.id} n={n} tab={tab} setTab={setTab} />)}
      </div>
    </nav>
  );
}
function NavBtn({ n, tab, setTab }) {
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


function Sidebar({ tab, setTab, onAdd, dark, setDark, ready }) {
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

function Header({ dark, setDark, title, onSearch, onOpenNotifications, hasAlerts, onAdd, ready }) {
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

/* ============================================================================
   CAMADA 9b — AUTENTICAÇÃO (telas)
   Login é obrigatório — não existe mais modo convidado. Estas telas
   aparecem antes de qualquer conteúdo do app.
   ========================================================================== */

function SupabaseSetupNeeded() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center" style={{ background: "#0F172A" }}>
      <AtlasMark size={64} radius={18} />
      <h1 className="text-[20px] font-bold text-white">Configuração do Supabase pendente</h1>
      <p className="max-w-sm text-[14px] leading-relaxed" style={{ color: "#94A3B8" }}>
        Defina <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo <code>.env</code> (veja <code>.env.example</code> e <code>docs/SUPABASE_MIGRATION.md</code>) para o Atlas conseguir se conectar ao banco de dados.
      </p>
    </div>
  );
}

function SplashScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5" style={{ background: "#0F172A" }}>
      <AtlasMark size={64} radius={18} />
      <Loader2 size={20} className="animate-spin" style={{ color: "#94A3B8" }} />
    </div>
  );
}

function translateAuthError(msg) {
  const map = {
    "Invalid login credentials": "E-mail ou senha incorretos.",
    "User already registered": "Este e-mail já tem uma conta — tente entrar.",
    "Email not confirmed": "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).",
    "Password should be at least 6 characters": "A senha precisa ter pelo menos 6 caracteres.",
  };
  return map[msg] || msg || "Não foi possível concluir. Tente novamente.";
}

function AuthScreen({ auth }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signupDone, setSignupDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    const fn = mode === "login" ? auth.signIn : auth.signUp;
    const errMsg = await fn(email.trim(), password);
    setLoading(false);
    if (errMsg) { setError(translateAuthError(errMsg)); return; }
    if (mode === "signup") setSignupDone(true);
  };

  if (signupDone) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center" style={{ background: "#F8FAFC" }}>
        <IconBadge Icon={Check} tone="success" size={56} />
        <h1 className="text-[20px] font-bold" style={{ color: "#0F172A" }}>Quase lá</h1>
        <p className="max-w-xs text-[14px] leading-relaxed" style={{ color: "#64748B" }}>
          Enviamos um e-mail de confirmação para <strong>{email}</strong>. Confirme para poder entrar.
        </p>
        <button onClick={() => { setSignupDone(false); setMode("login"); setPassword(""); }} className="text-[13px] font-semibold" style={{ color: "#2563EB" }}>
          Voltar para o login
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12" style={{ background: "#F8FAFC" }}>
      <div className="mb-8 flex flex-col items-center gap-3">
        <AtlasMark size={64} radius={18} />
        <div className="text-center">
          <h1 className="text-[22px] font-bold" style={{ color: "#0F172A" }}>Atlas</h1>
          <p className="text-[13px]" style={{ color: "#64748B" }}>Seu dinheiro. Suas decisões. Seu futuro.</p>
        </div>
      </div>

      <form onSubmit={submit} className="w-full max-w-sm">
        <div className="mb-5 flex rounded-xl p-1" style={{ background: "#F1F5F9" }}>
          {[{ id: "login", label: "Entrar" }, { id: "signup", label: "Criar conta" }].map((opt) => (
            <button
              key={opt.id} type="button" onClick={() => { setMode(opt.id); setError(""); }}
              className="flex-1 rounded-lg py-2 text-[13px] font-semibold transition-all duration-200"
              style={{ background: mode === opt.id ? "#FFFFFF" : "transparent", color: mode === opt.id ? "#2563EB" : "#64748B", boxShadow: mode === opt.id ? "0 1px 3px rgba(15,23,42,0.08)" : "none" }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label className="mb-1 block text-[12px] font-medium" style={{ color: "#64748B" }}>E-mail</label>
        <input
          type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[#2563EB]"
          style={{ borderColor: "#E2E8F0", background: "#FFFFFF", color: "#0F172A" }}
        />

        <label className="mb-1 block text-[12px] font-medium" style={{ color: "#64748B" }}>Senha</label>
        <input
          type="password" required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password} onChange={(e) => setPassword(e.target.value)}
          className="mb-2 w-full rounded-xl border px-3.5 py-3 text-[14px] outline-none transition-colors duration-150 focus:border-[#2563EB]"
          style={{ borderColor: "#E2E8F0", background: "#FFFFFF", color: "#0F172A" }}
        />
        {mode === "signup" && <p className="mb-4 text-[11.5px]" style={{ color: "#64748B" }}>Mínimo de 6 caracteres.</p>}

        {error && <p className="mb-4 text-[12.5px]" style={{ color: "#EF4444" }}>{error}</p>}

        <button
          type="submit" disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[.98] disabled:opacity-60"
          style={{ background: "#2563EB" }}
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : mode === "login" ? "Entrar" : "Criar conta"}
        </button>
      </form>

      <p className="mt-8 max-w-xs text-center text-[11.5px] leading-relaxed" style={{ color: "#94A3B8" }}>
        Seus dados ficam salvos na sua conta, protegidos por login — não existe mais modo convidado.
      </p>
    </div>
  );
}

function ImportLegacyDataModal({ migration, onImport, onDismiss }) {
  if (!migration.available) return null;
  return (
    <ModalShell onClose={onDismiss} title="Dados salvos neste navegador">
      <p className="mb-5 text-[14px] leading-relaxed" style={{ color: "var(--text2)" }}>
        Encontramos lançamentos salvos localmente neste navegador, de antes do login existir. Quer importar esses dados para a sua conta agora? Essa ação não pode ser desfeita.
      </p>
      <div className="flex gap-3">
        <button onClick={onDismiss} disabled={migration.importing} className="flex-1 rounded-xl border py-3 text-[14px] font-semibold transition-colors duration-150 hover:bg-[var(--bg)] disabled:opacity-50" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
          Ignorar
        </button>
        <button onClick={onImport} disabled={migration.importing} className="flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-semibold text-white transition-transform duration-150 active:scale-[.98] disabled:opacity-70" style={{ background: "var(--primary)" }}>
          {migration.importing ? <Loader2 size={16} className="animate-spin" /> : "Importar dados"}
        </button>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   CAMADA 10 — COMPOSIÇÃO (App)
   ========================================================================== */

const TITLES = { receitas: "Receitas", despesas: "Despesas", relatorios: "Relatórios", config: "Ajustes" };

export default function App() {
  const auth = useSupabaseAuth();
  if (!supabaseConfigured) return <SupabaseSetupNeeded />;
  if (auth.session === undefined) return <SplashScreen />;
  if (!auth.user) return <AuthScreen auth={auth} />;
  return <AuthenticatedApp userId={auth.user.id} onSignOut={auth.signOut} />;
}

function AuthenticatedApp({ userId, onSignOut }) {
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
  const notifiedRef = useRef(new Set());

  const anyOverlayOpen = modalOpen || searchOpen || profileModalOpen || notificationsModalOpen
    || modals.budget || modals.goal || !!confirmState || store.migration.available || (store.ready && !store.settings.onboardingSeen);
  useEffect(() => {
    document.body.style.overflow = anyOverlayOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [anyOverlayOpen]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2200); };

  useEffect(() => {
    if (store.saveError > 0) showToast("Não foi possível salvar — verifique o espaço de armazenamento do navegador");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.saveError]);

  const goTo = (t, sub) => { setTab(t); if (sub) setReportSubTab(sub); };
  const openAdd = (type) => { if (!store.ready) return; setModalType(type); setModalOpen(true); };

  const handleQuickAddSave = (result) => {
    store.addTransactions(result.list);
    if (result.rule) store.addRule(result.rule);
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
  const upcoming = useMemo(() => computeUpcoming(store.rules), [store.rules]);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          })}
        />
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
          ready={store.ready}
        />
        <main className="mx-auto max-w-2xl px-5 pb-28 pt-2 lg:px-8 lg:pb-10">
          {tab === "dashboard" && (
            <DashboardScreen
              loading={!store.ready} txs={store.txs} hidden={hidden} setHidden={setHidden}
              categoryData={categoryData} evolutionData={evolutionData} insights={insights}
              budgetProgress={budgetProgress} goals={store.goals} upcoming={upcoming} onGoTo={goTo}
            />
          )}
          {tab === "receitas" && <ListScreen type="receita" txs={store.txs} loading={!store.ready} onDelete={handleDelete} onDuplicate={handleDuplicate} onOpenAdd={openAdd} />}
          {tab === "despesas" && <ListScreen type="despesa" txs={store.txs} loading={!store.ready} onDelete={handleDelete} onDuplicate={handleDuplicate} onOpenAdd={openAdd} />}
          {tab === "relatorios" && (
            <ReportsScreen
              subTab={reportSubTab} setSubTab={setReportSubTab} categoryData={categoryData} evolutionData={evolutionData}
              budgetProgress={budgetProgress} goals={store.goals} txs={store.txs} loading={!store.ready}
              onAddBudget={store.saveBudget} onDeleteBudget={handleDeleteBudget}
              onAddGoal={store.saveGoal} onDeleteGoal={handleDeleteGoal} onContributeGoal={handleContributeGoal}
              modals={modals} setModals={setModals}
            />
          )}
          {tab === "config" && (
            <ConfigScreen
              dark={store.settings.dark} setDark={setDark}
              onReplayOnboarding={() => store.patchSettings({ onboardingSeen: false })}
              profile={store.settings.profile} onOpenProfile={() => setProfileModalOpen(true)}
              notifications={store.settings.notifications} onOpenNotifications={() => setNotificationsModalOpen(true)}
              onSignOut={handleSignOutRequest}
            />
          )}
        </main>
      </div>

      <BottomNav tab={tab} setTab={setTab} />
      <QuickAdd open={modalOpen} onClose={() => setModalOpen(false)} onSave={handleQuickAddSave} defaultType={modalType} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} txs={store.txs} onDuplicate={handleDuplicate} onDelete={handleDelete} />
      <ProfileModal open={profileModalOpen} onClose={() => setProfileModalOpen(false)} profile={store.settings.profile} onSave={handleSaveProfile} />
      <NotificationsModal open={notificationsModalOpen} onClose={() => setNotificationsModalOpen(false)} notifications={store.settings.notifications} onSave={handleSaveNotifications} onTest={handleTestNotification} />
      <ConfirmDialog state={confirmState} onCancel={() => setConfirmState(null)} />
      <ImportLegacyDataModal
        migration={store.migration}
        onImport={async () => { await store.importLegacyData(); showToast("Dados importados com sucesso"); }}
        onDismiss={store.dismissMigration}
      />
      <Toast message={toast} />
    </div>
  );
}
