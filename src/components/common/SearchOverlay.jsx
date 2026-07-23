import { useEffect, useRef, useState } from "react";
import { Card } from "../cards/Card";
import { Search, Inbox } from "lucide-react";
import { EmptyState } from "../common/EmptyState";
import { TxRow } from "../table/TxRow";
import { sortByDateDesc } from "../../utils/dates";
import { useEscapeClose } from "@/hooks/useEscapeClose";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { searchTransactions } from "../../utils/finances";

export function SearchOverlay({ open, onClose, txs, onDuplicate, onDelete, cards }) {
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
              {results.map((tx) => <TxRow key={tx.id} tx={tx} onDuplicate={onDuplicate} onDelete={onDelete} cards={cards} />)}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}