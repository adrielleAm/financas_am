import { createClient } from "@supabase/supabase-js";
import { TABLES } from "@/constants/database";

/* ============================================================================
   CAMADA 2 — PERSISTÊNCIA E AUTENTICAÇÃO (adapter)
   Único ponto de contato com o backend. Usa Supabase (Postgres + Auth) —
   login é obrigatório, não existe mais modo convidado. Trocar de provedor
   no futuro exige mudar apenas este bloco. Schema e políticas de segurança
   em supabase/schema.sql; plano completo em docs/SUPABASE_MIGRATION.md.
   ========================================================================== */
/* ============================================================================
   CAMADA 2 — PERSISTÊNCIA E AUTENTICAÇÃO (adapter)
   Único ponto de contato com o backend. Usa Supabase (Postgres + Auth) —
   login é obrigatório, não existe mais modo convidado. Trocar de provedor
   no futuro exige mudar apenas este bloco. Schema e políticas de segurança
   em supabase/schema.sql; plano completo em docs/SUPABASE_MIGRATION.md.
   ========================================================================== */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const supabase = supabaseConfigured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

/* ---- Conversores entre as colunas das tabelas (snake_case, ver schema.sql)
   e o formato que o resto do app usa (camelCase) — isolados aqui de propósito,
   nenhuma outra camada precisa saber que essa tradução existe. ---- */
export function rowToTx(row) {
  const tx = { id: row.id, type: row.type, category: row.category, desc: row.description, amount: Number(row.amount), date: row.date };
  if (row.installment_group_id) { tx.installmentGroupId = row.installment_group_id; tx.installmentIndex = row.installment_index; tx.installmentTotal = row.installment_total; }
  if (row.recurring_id) tx.recurringId = row.recurring_id;
  if (row.card_id) tx.cardId = row.card_id;
  return tx;
}
export function txToRow(tx, userId) {
  return {
    id: tx.id, user_id: userId, type: tx.type, category: tx.category, description: tx.desc,
    amount: tx.amount, date: tx.date,
    installment_group_id: tx.installmentGroupId || null, installment_index: tx.installmentIndex || null, installment_total: tx.installmentTotal || null,
    recurring_id: tx.recurringId || null, card_id: tx.cardId || null,
  };
}
export function rowToBudget(row) { return { id: row.id, category: row.category, limit: Number(row.limit_amount) }; }
export function budgetToRow(b, userId) { return { id: b.id, user_id: userId, category: b.category, limit_amount: b.limit }; }
export function rowToGoal(row) { return { id: row.id, name: row.name, target: Number(row.target), saved: Number(row.saved), deadline: row.deadline }; }
export function goalToRow(g, userId) { return { id: g.id, user_id: userId, name: g.name, target: g.target, saved: g.saved, deadline: g.deadline || null }; }
export function rowToRule(row) { return { id: row.id, type: row.type, category: row.category, desc: row.description, amount: Number(row.amount), dayOfMonth: row.day_of_month, lastGenerated: row.last_generated, active: row.active }; }
export function ruleToRow(r, userId) { return { id: r.id, user_id: userId, type: r.type, category: r.category, description: r.desc, amount: r.amount, day_of_month: r.dayOfMonth, last_generated: r.lastGenerated, active: r.active }; }
export function rowToCard(row) { return { id: row.id, name: row.name, color: row.color, dueDay: row.due_day, closingDay: row.closing_day || null }; }
export function cardToRow(c, userId) { return { id: c.id, user_id: userId, name: c.name, color: c.color, due_day: c.dueDay, closing_day: c.closingDay || null }; }
function rowToSettings(row) {
  return {
    dark: row.dark_mode, onboardingSeen: row.onboarding_seen,
    profile: { name: row.name || "", email: row.email || "" },
    notifications: { budgetAlerts: row.notify_budget_alerts, insightAlerts: row.notify_insight_alerts },
  };
}
export function settingsToRow(s) {
  return {
    name: s.profile?.name || "", dark_mode: s.dark, onboarding_seen: s.onboardingSeen,
    notify_budget_alerts: s.notifications?.budgetAlerts ?? true, notify_insight_alerts: s.notifications?.insightAlerts ?? false,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchTable(table, userId, mapper) {
  const { data, error } = await supabase.from(table).select("*").eq("user_id", userId);
  if (error) { console.error(`Falha ao carregar ${table}`, error); return []; }
  return (data || []).map(mapper);
}
export async function fetchProfile(userId) {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error || !data) { console.error("Falha ao carregar perfil", error); return null; }
  return rowToSettings(data);
}
export async function insertRow(table, row) { const { error } = await supabase.from(table).insert(row); if (error) console.error(`Falha ao inserir em ${table}`, error); return !error; }
export async function updateRow(table, id, patch) { const { error } = await supabase.from(table).update(patch).eq("id", id); if (error) console.error(`Falha ao atualizar ${table}`, error); return !error; }
export async function deleteRow(table, id) { const { error } = await supabase.from(table).delete().eq("id", id); if (error) console.error(`Falha ao excluir de ${table}`, error); return !error; }
export async function upsertProfile(userId, patch) { const { error } = await supabase.from("profiles").update(patch).eq("id", userId); if (error) console.error("Falha ao salvar perfil", error); return !error; }
