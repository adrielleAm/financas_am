
/* ---- Leitura "legada" do localStorage — usada só uma vez, na migração
   automática oferecida logo após o primeiro login (ver Camada 5). Não é
   mais o caminho de persistência ativo do app. ---- */
const LOCAL_PREFIX = "atlas:";
export function readLegacyLocalCollection(key) {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_PREFIX + key);
    return raw == null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}
export function clearLegacyLocalData() {
  if (typeof window === "undefined" || !window.localStorage) return;
  ["settings", "transactions", "budgets", "goals", "recurring-rules"].forEach((k) => window.localStorage.removeItem(LOCAL_PREFIX + k));
}
