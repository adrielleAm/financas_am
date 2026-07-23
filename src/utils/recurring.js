import { pad2 } from "./format";
import { generateId, monthKey } from "./helpers";
import { monthsBetween } from "./dates";

/** Gera as ocorrências de regras recorrentes que ainda não existem até o mês atual. Idempotente. */

export function generateRecurringOccurrences(rules, today = new Date()) {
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