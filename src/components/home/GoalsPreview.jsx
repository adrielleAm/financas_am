import { Compass } from "lucide-react";
import { fmt } from "@/utils/format";
import { Card } from "../cards/Card";
import {IconBadge} from "../common/IconBadge";
import { ProgressBar } from "../common/ProgressBar";
import { EmptyState } from "../common/EmptyState";
import { ContributePopover } from "@/components/common/ContributePopover";
import { SectionHeader } from "../common/SectionHeader";
export function GoalsPreview({ goals, onSeeAll }) {
  return (
    <Card>
      <SectionHeader title="Metas" action="Gerenciar" onAction={onSeeAll} />
      {goals.length === 0 ? (
        <EmptyState Icon={Compass} title="Nenhuma meta criada" sub="Defina um objetivo, como juntar dinheiro para uma viagem." action="Criar meta" onAction={onSeeAll} />
      ) : (
        <div className="space-y-4">
          {goals.slice(0, 2).map((g) => {
            const pct = g.target > 0 ? Math.min(g.saved / g.target, 1) : 0;
            return (
              <div key={g.id}>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="font-medium" style={{ color: "var(--text)" }}>{g.name}</span>
                  <span style={{ color: "var(--text2)" }}>{Math.round(pct * 100)}%</span>
                </div>
                <ProgressBar pct={pct} tone="secondary" />
                <p className="mt-1 text-[12px]" style={{ color: "var(--text2)" }}>{fmt(g.saved)} de {fmt(g.target)}</p>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}