import { TrendingDown, TrendingUp, PiggyBank } from "lucide-react";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { SectionHeader } from "@/components/common/SectionHeader";
import { sortByDateDesc} from "@/utils/dates";
import { BalanceCard } from "../components/cards/BalanceCard";
import { StatCard } from "../components/dashboard/StatCard";
import { InsightsCard } from "../components/dashboard/InsightsCard";
import {fmtShort} from "../utils/format";
import { monthKey, sumAmount } from "../utils/helpers";
import { BudgetsPreview } from "../components/home/BudgetsPreview";
import { CategoryDonut } from "../components/dashboard/CategoryDonut";
import { EvolutionChart } from "../components/dashboard/EvolutionChart";
import { GoalsPreview } from "../components/home/GoalsPreview";
import { UpcomingCard } from "../components/cards/UpcomingCard";
import { TxRow } from "../components/table/TxRow";
import { Card } from "../components/cards/Card";

export function DashboardScreen({ loading, txs, hidden, setHidden, categoryData, evolutionData, insights, budgetProgress, goals, upcoming, cards, onGoTo }) {
  if (loading) return <DashboardSkeleton />;
  const curKey = monthKey(new Date());
  const curTxs = txs.filter((t) => monthKey(t.date) === curKey);
  const receitaMes = sumAmount(curTxs.filter((t) => t.type === "receita"));
  const despesaMes = sumAmount(curTxs.filter((t) => t.type === "despesa"));
  const economia = receitaMes - despesaMes;
  const saldoAtual = sumAmount(txs.filter((t) => t.type === "receita")) - sumAmount(txs.filter((t) => t.type === "despesa"));

  return (
    <div className="animate-[fadeSlideIn_.25s_ease] space-y-5">
      <BalanceCard hidden={hidden} onToggle={() => setHidden((h) => !h)} saldo={saldoAtual} delta={economia} />
      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Receitas" value={fmtShort(receitaMes)} Icon={TrendingUp} tone="success" />
        <StatCard label="Despesas" value={fmtShort(despesaMes)} Icon={TrendingDown} tone="danger" />
        <StatCard label="Economia" value={fmtShort(economia)} Icon={PiggyBank} tone={economia < 0 ? "danger" : "secondary"} valueTone={economia < 0 ? "danger" : null} />
      </div>
      <InsightsCard insights={insights} />
      <div className="grid gap-5 sm:grid-cols-2">
        <BudgetsPreview progress={budgetProgress} onSeeAll={() => onGoTo("relatorios", "orcamentos")} />
        <GoalsPreview goals={goals} onSeeAll={() => onGoTo("relatorios", "metas")} />
      </div>
      <CategoryDonut data={categoryData} />
      <EvolutionChart data={evolutionData} />
      <UpcomingCard items={upcoming} />
      <Card pad="p-5">
        <SectionHeader title="Últimas movimentações" action="Ver todas" onAction={() => onGoTo("despesas")} />
        <div className="space-y-0.5">
          {sortByDateDesc(curTxs).slice(0, 5).map((tx) => <TxRow key={tx.id} tx={tx} cards={cards} />)}
        </div>
      </Card>
    </div>
  );
}