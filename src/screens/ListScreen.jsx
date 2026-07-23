import { useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, Plus, Search } from "lucide-react";
import { Card } from "../components/cards/Card";
import { SectionHeader } from "../components/common/SectionHeader";
import { EmptyState } from "../components/common/EmptyState";
import { Skeleton } from "../components/common/Skeleton";
import { TxRow } from "../components/table/TxRow";
import { fmt } from "../utils/format";
import { catById } from "../constants/categories";
import { sortByDateDesc } from "../utils/dates";
import { isInRange, normalize } from "../utils/finances";
import { FilterChips } from "../components/transactions/FilterChips";

export function ListScreen({ type, txs, loading, onDelete, onDuplicate, onOpenAdd, cards }) {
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
            {filtered.map((tx) => <TxRow key={tx.id} tx={tx} onDelete={onDelete} onDuplicate={onDuplicate} cards={cards} />)}
          </div>
        )}
      </Card>
    </div>
  );
}