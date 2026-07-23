import { generateId, sumAmount } from "../utils/helpers";
import { AlertTriangle, PiggyBank, TrendingDown, TrendingUp } from "lucide-react";
import { catById } from "@/constants/categories";
import { todayISO, addMonths } from "@/utils/dates";
import { monthKey } from "@/utils/helpers";

/** Valor e data da próxima fatura de um cartão. Com dia de fechamento
    cadastrado, soma só as despesas que caem dentro do ciclo daquela fatura
    (fechamento anterior, exclusive, até o fechamento desta, inclusive) —
    igual a uma fatura de cartão de verdade. Sem fechamento, cai para uma
    estimativa (soma das despesas do cartão no mês corrente), sinalizada
    por estimated: true. */
export function computeCardInvoice(card, txs, today = new Date()) {
  const dueDate = nextOccurrenceOfDay(card.dueDay, today);
  const cardTxs = txs.filter((t) => t.cardId === card.id && t.type === "despesa");

  if (!card.closingDay) {
    const key = monthKey(today);
    const amount = sumAmount(cardTxs.filter((t) => monthKey(t.date) === key));
    return { dueDate, amount, estimated: true };
  }

  const lastDayOfDueMonth = new Date(dueDate.getFullYear(), dueDate.getMonth() + 1, 0).getDate();
  let closing = new Date(dueDate.getFullYear(), dueDate.getMonth(), Math.min(card.closingDay, lastDayOfDueMonth));
  if (closing >= dueDate) {
    const lastDayPrevMonth = new Date(dueDate.getFullYear(), dueDate.getMonth(), 0).getDate();
    closing = new Date(dueDate.getFullYear(), dueDate.getMonth() - 1, Math.min(card.closingDay, lastDayPrevMonth));
  }
  const lastDayBeforeClosing = new Date(closing.getFullYear(), closing.getMonth(), 0).getDate();
  const prevClosing = new Date(closing.getFullYear(), closing.getMonth() - 1, Math.min(card.closingDay, lastDayBeforeClosing));

  const amount = sumAmount(cardTxs.filter((t) => {
    const d = new Date(t.date + "T00:00:00");
    return d > prevClosing && d <= closing;
  }));

  return { dueDate, amount, estimated: false };
}

/** Une regras recorrentes de despesa + faturas de cartão numa única lista
    de "próximos vencimentos", ordenada por data. Cartões sem valor na
    próxima fatura não aparecem (evita poluir a lista com R$ 0,00). */
export function computeUpcoming(rules, cards, txs, today = new Date(), horizonDays = 15) {
   const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const ruleItems = rules
    .filter((r) => r.active && r.type === "despesa")
    .map((r) => ({ id: `rule-${r.id}`, kind: "rule", name: r.desc, amount: r.amount, category: r.category, dueDate: nextOccurrenceOfDay(r.dayOfMonth, today) }));

  const cardItems = cards
    .map((c) => {
      const invoice = computeCardInvoice(c, txs, today);
      if (!(invoice.amount > 0)) return null;
      return { id: `card-${c.id}`, kind: "card", name: `Fatura · ${c.name}`, amount: invoice.amount, color: c.color, dueDate: invoice.dueDate, estimated: invoice.estimated };
    })
    .filter(Boolean);

  return [...ruleItems, ...cardItems]
    .filter((u) => (u.dueDate - startOfToday) / 86400000 <= horizonDays)
    .sort((a, b) => a.dueDate - b.dueDate)
    .slice(0, 6)
    .map((u) => ({ ...u, due: u.dueDate.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) }));
}

/** Próximos vencimentos reais, a partir das regras recorrentes de despesa
    cadastradas (não é mais uma lista de exemplo fixa). */
/** Próxima ocorrência de um "dia do mês" a partir de hoje — mesma regra
    usada por regras recorrentes e cartões, com o dia ajustado ao tamanho
    de cada mês (ex.: dia 31 em fevereiro cai no dia 28). */
export function nextOccurrenceOfDay(day, today = new Date()) {
const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const lastDayThisMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  let candidate = new Date(today.getFullYear(), today.getMonth(), Math.min(day, lastDayThisMonth));
  if (candidate < startOfToday) {
    const lastDayNextMonth = new Date(today.getFullYear(), today.getMonth() + 2, 0).getDate();
    candidate = new Date(today.getFullYear(), today.getMonth() + 1, Math.min(day, lastDayNextMonth));
  }
  return candidate;
}

/* ============================================================================
   CAMADA 3 — LÓGICA DE NEGÓCIO (pura, testável, sem dependência de UI)
   ========================================================================== */

export function sumByCategory(txs) {
  const out = {};
  txs.forEach((t) => { out[t.category] = (out[t.category] || 0) + t.amount; });
  return out;
}



export function generateInstallments(base, count) {
  const groupId = generateId();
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
      ...(base.cardId ? { cardId: base.cardId } : {}),
    };
  });
}

/** Insights locais — comparação simples mês atual x mês anterior. Sem chamadas externas. */
export function computeInsights(txs, today = new Date()) {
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

export function computeBudgetProgress(budgets, txs, today = new Date()) {
  const curKey = monthKey(today);
  const spentByCat = sumByCategory(txs.filter((t) => t.type === "despesa" && monthKey(t.date) === curKey));
  return budgets.map((b) => {
    const spent = spentByCat[b.category] || 0;
    const pct = b.limit > 0 ? Math.min(spent / b.limit, 1.5) : 0;
    return { ...b, spent, pct };
  });
}




export function isInRange(dateStr, range, customFrom, customTo, today = new Date()) {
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

export function normalize(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
export function searchTransactions(txs, query) {
  const q = normalize(query);
  if (!q) return [];
  return txs.filter((t) => normalize(t.desc).includes(q) || normalize(catById(t.category).label).includes(q));
}