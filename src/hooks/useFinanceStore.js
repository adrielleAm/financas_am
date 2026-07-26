import { runSelfTests } from "@/tests/selfTests";
import { readLegacyLocalCollection, clearLegacyLocalData } from "@/utils/localstorage";
import { useState, useEffect } from "react";
import { generateRecurringOccurrences } from "@/utils/recurring";
import { generateId } from "@/utils/helpers";
import { todayISO } from "@/utils/dates";
import { TABLES } from "@/constants/database";
import { fetchProfile, fetchTable, budgetToRow,  rowToTx, rowToBudget, rowToGoal, rowToRule, rowToCard, insertRow, txToRow, updateRow, goalToRow, ruleToRow, upsertProfile, settingsToRow, deleteRow, cardToRow } from "@/services/supabase";
import { SEED_SETTINGS } from "@/constants/seed";

/* ============================================================================
   CAMADA 5 — HOOK DE ESTADO (repositório da UI)
   Ponto único que a interface usa para ler e mudar dados. Recebe o userId
   da sessão autenticada (Camada 2) e fala com as tabelas do Supabase —
   telas e componentes não sabem disso, só chamam as funções abaixo.
   ========================================================================== */

export function useFinanceStore(userId) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(SEED_SETTINGS);
  const [txs, setTxs] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [rules, setRules] = useState([]);
  const [cards, setCards] = useState([]);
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
      const [loadedSettings, t, b, g, r, c] = await Promise.all([
        fetchProfile(userId),
        fetchTable(TABLES.transactions, userId, rowToTx),
        fetchTable(TABLES.budgets, userId, rowToBudget),
        fetchTable(TABLES.goals, userId, rowToGoal),
        fetchTable(TABLES.rules, userId, rowToRule),
        fetchTable(TABLES.cards, userId, rowToCard),
      ]);
      if (cancelled) return;

      const { newTxs, updatedRules } = generateRecurringOccurrences(r, new Date());
      const mergedTxs = newTxs.length ? [...newTxs, ...t] : t;
      setSettings(loadedSettings || SEED_SETTINGS);
      setTxs(mergedTxs); setBudgets(b); setGoals(g); setRules(updatedRules); setCards(c);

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

 // saveCard agora é assíncrona e devolve se deu certo — quem chama pode
// aguardar antes de fechar o modal, fechando a janela de corrida onde a
// transação poderia referenciar um card_id que ainda não existe no banco.
const saveCard = async (card) => {
  const exists = cards.some((c) => c.id === card.id);
  setCards((prev) => (exists ? prev.map((c) => (c.id === card.id ? card : c)) : [...prev, card]));
  const row = cardToRow(card, userId);
  const ok = await (exists ? updateRow(TABLES.cards, card.id, row) : insertRow(TABLES.cards, row));
  noteResult(ok);
  return ok;
};
  const deleteCard = (id) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
    setTxs((prev) => prev.map((t) => (t.cardId === id ? { ...t, cardId: undefined } : t)));
    deleteRow(TABLES.cards, id).then(noteResult);
  };

    // A transação recorrente tem uma foreign key para a regra (recurring_id).
  // Inserir os dois em paralelo é uma corrida: a transação pode chegar ao
  // banco antes da regra existir, e o Postgres rejeita com "violates
  // foreign key constraint". Por isso aqui a regra é inserida e confirmada
  // primeiro, e só então a transação é enviada.
  const addRuleWithFirstTransaction = async (rule, tx) => {
    setRules((prev) => [...prev, rule]);
    setTxs((prev) => [tx, ...prev]);
    const ruleOk = await insertRow(TABLES.rules, ruleToRow(rule, userId));
    noteResult(ruleOk);
    if (!ruleOk) return;
    const txOk = await insertRow(TABLES.transactions, txToRow(tx, userId));
    noteResult(txOk);
  };
  return {
    ready, settings, patchSettings, txs, budgets, goals, rules, cards, saveError,
    migration, importLegacyData, dismissMigration,
    addTransactions, deleteTransaction, duplicateTransaction, addRule, addRuleWithFirstTransaction,
    saveBudget, deleteBudget, saveGoal, deleteGoal, contributeGoal, saveCard, deleteCard,
  };
}
