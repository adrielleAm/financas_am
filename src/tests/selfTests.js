
import { generateInstallments, isInRange, computeCardInvoice, nextOccurrenceOfDay } from "@/utils/finances";
import { addMonths } from "@/utils/dates";
import { generateRecurringOccurrences } from "@/utils/recurring";
import { monthsBetween } from "@/utils/helpers";
/* ---- Autoteste leve da lógica de negócio -------------------------------
   O sandbox do artifact não roda Jest/Vitest, então validamos as funções
   puras com console.assert em tempo de execução (uma vez, no primeiro
   carregamento). Em um projeto real, este bloco vira testes de verdade
   em lib/finance.test.js usando os mesmos casos. */
export function runSelfTests() {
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

  assert("nextOccurrenceOfDay ainda não passou este mês", nextOccurrenceOfDay(25, new Date(2026, 6, 17)).getTime() === new Date(2026, 6, 25).getTime());
  assert("nextOccurrenceOfDay já passou, pula pro mês seguinte", nextOccurrenceOfDay(10, new Date(2026, 6, 17)).getTime() === new Date(2026, 7, 10).getTime());

  const cardTxs = [
    { id: "c1", type: "despesa", category: "outros", desc: "Compra 1", amount: 100, cardId: "card1", date: "2026-06-20" }, // antes do fechamento de julho -> fatura de julho
    { id: "c2", type: "despesa", category: "outros", desc: "Compra 2", amount: 50, cardId: "card1", date: "2026-07-02" }, // depois do fechamento -> fatura de agosto
  ];
  const cardWithClosing = { id: "card1", name: "Cartão", color: "primary", dueDay: 10, closingDay: 1 };
  const invoice = computeCardInvoice(cardWithClosing, cardTxs, new Date(2026, 6, 17));
  assert("computeCardInvoice soma só o ciclo da fatura corrente", invoice.amount === 100 && invoice.estimated === false);

  const cardNoClosing = { id: "card2", name: "Cartão sem fechamento", color: "secondary", dueDay: 10 };
  const invoiceEstimated = computeCardInvoice(cardNoClosing, [{ id: "c3", type: "despesa", category: "outros", desc: "Compra", amount: 80, cardId: "card2", date: "2026-07-05" }], new Date(2026, 6, 17));
  assert("computeCardInvoice sem fechamento cai para estimativa do mês", invoiceEstimated.amount === 80 && invoiceEstimated.estimated === true);

  const fails = results.filter((r) => !r.pass);
   
  console[fails.length ? "warn" : "log"](
    `[finance:self-tests] ${results.length - fails.length}/${results.length} ok`,
    fails.length ? fails : ""
  );
}
