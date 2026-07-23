import { Target } from "lucide-react";
import { Card } from "../cards/Card";
import { SectionHeader } from "../common/SectionHeader";
import { EmptyState } from "../common/EmptyState";
import { ProgressBar } from "../common/ProgressBar";
import { fmt } from "../../utils/format";
import { catById } from "../../constants/categories";
export function BudgetsPreview({ progress, onSeeAll }) {
  return (
    <Card>
      <SectionHeader title="Orçamentos" action="Gerenciar" onAction={onSeeAll} />
      {progress.length === 0 ? (
        <EmptyState Icon={Target} title="Nenhum orçamento definido" sub="Crie limites por categoria para acompanhar seus gastos." action="Criar orçamento" onAction={onSeeAll} />
      ) : (
        <div className="space-y-4">
          {progress.slice(0, 3).map((b) => {
            const cat = catById(b.category);
            return (
              <div key={b.id}>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="font-medium" style={{ color: "var(--text)" }}>{cat.label}</span>
                  <span style={{ color: "var(--text2)" }}>{fmt(b.spent)} <span className="opacity-60">/ {fmt(b.limit)}</span></span>
                </div>
                <ProgressBar pct={b.pct} />
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
