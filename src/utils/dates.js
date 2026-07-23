import { pad2 } from "./format";

// Corrigido: toISOString() usa UTC e "adianta" a data à noite em fusos
// negativos (ex.: Brasil). Aqui usamos os componentes locais da data.
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
export const fmtDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
export function greetingForHour(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Bom dia,";
  if (h < 18) return "Boa tarde,";
  return "Boa noite,";
}

export function addMonths(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const target = new Date(y, m - 1 + n, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const day = Math.min(d, lastDay);
  return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(day)}`;
}

export function monthsBetween(fromKey, toKey) {
  let [y, m] = fromKey.split("-").map(Number);
  const [ty, tm] = toKey.split("-").map(Number);
  const months = [];
  while (y < ty || (y === ty && m < tm)) {
    m++; if (m > 12) { m = 1; y++; }
    months.push(`${y}-${pad2(m)}`);
  }
  return months;
}

/** Ordena por data decrescente (mais recente primeiro). Sort é estável em
    engines modernas, então lançamentos do mesmo dia mantêm a ordem relativa
    em que foram inseridos (o mais novo adicionado primeiro). */
export function sortByDateDesc(txs) {
  return [...txs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}