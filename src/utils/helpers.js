import { pad2 } from "./format";
/** Gera um id único de verdade — Date.now() sozinho pode colidir se duas
    ações ocorrerem no mesmo milissegundo. Usa crypto.randomUUID() quando
    disponível (todo navegador moderno) e cai para um fallback com
    componente aleatório caso contrário. */
/** Sempre um UUID v4 válido — as colunas "id" de todas as tabelas no
    Supabase são do tipo uuid, então nada de prefixo aqui (ex.: "rule-...")
    ou o Postgres rejeita o insert com "invalid input syntax for type uuid". */
export function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  // Fallback só para navegadores muito antigos sem crypto.randomUUID —
  // gera um UUID v4 no formato correto (8-4-4-4-12), não uma string qualquer.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** Sanitiza digitação/colagem em campos de valor: mantém só dígitos e a
    PRIMEIRA vírgula (evita "12,34,56" virar NaN sem nenhuma explicação
    visível — comum ao colar um número já formatado). */
export function sanitizeAmountInput(raw) {
  const cleaned = raw.replace(/[^0-9,]/g, "");
  const firstComma = cleaned.indexOf(",");
  if (firstComma === -1) return cleaned;
  return cleaned.slice(0, firstComma + 1) + cleaned.slice(firstComma + 1).replace(/,/g, "");
}


export function monthKey(input) {
  if (typeof input === "string") return input.slice(0, 7);
  return `${input.getFullYear()}-${pad2(input.getMonth() + 1)}`;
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

export function sumAmount(txs) { return txs.reduce((s, t) => s + t.amount, 0); }

export function sumByCategory(txs) {
  const out = {};
  txs.forEach((t) => { out[t.category] = (out[t.category] || 0) + t.amount; });
  return out;
}

export function resolveColor(color) {
  if (!color) return "transparent";

  // Hexadecimal
  if (color.startsWith("#")) {
    return color;
  }

  // rgb() ou rgba()
  if (color.startsWith("rgb")) {
    return color;
  }

  // hsl()
  if (color.startsWith("hsl")) {
    return color;
  }

  // CSS variable
  return `var(--${color})`;
}

export function translateAuthError(msg) {
  const map = {
    "Invalid login credentials": "E-mail ou senha incorretos.",
    "User already registered": "Este e-mail já tem uma conta — tente entrar.",
    "Email not confirmed": "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).",
    "Password should be at least 6 characters": "A senha precisa ter pelo menos 6 caracteres.",
    "New password should be different from the old password.": "A nova senha precisa ser diferente da atual.",
    "Unable to validate email address: invalid format": "Digite um e-mail válido.",
  };
  return map[msg] || msg || "Não foi possível concluir. Tente novamente.";
}

export function initials(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
