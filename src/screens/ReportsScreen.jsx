import { Card } from "@/components/cards/Card";
import { fmtShort, fmt } from "@/utils/format";
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar } from "recharts";
import {DashboardSkeleton} from "../components/dashboard/DashboardSkeleton";
import { REPORT_TABS } from "@/constants/report";
import { SectionHeader } from "@/components/common/SectionHeader";
import { CategoryDonut } from "@/components/dashboard/CategoryDonut";
import { EvolutionChart } from "@/components/dashboard/EvolutionChart";
import { BudgetsScreen } from "@/screens/BudgetsScreen";
import { GoalsScreen } from "@/screens/GoalsScreen";
import { TimelineScreen } from "@/screens/TimelineScreen";
import { BudgetModal } from "@/components/modals/BudgetModal";
import { GoalModal } from "@/components/modals/GoalModal";




export function ReportsScreen({ subTab, setSubTab, categoryData, evolutionData, budgetProgress, goals, txs, loading, onAddBudget, onDeleteBudget, onAddGoal, onDeleteGoal, onContributeGoal, modals, setModals, cards }) {
  if (loading) return <DashboardSkeleton />;
  return (
    <div className="space-y-5">
      <div
        className="sticky top-[64px] z-20 -mx-5 flex gap-2 overflow-x-auto px-5 py-2 lg:-mx-8 lg:px-8"
        style={{ background: "var(--bg)" }}
      >
        {REPORT_TABS.map((t) => {
          const active = subTab === t.id;
          return (
            <button key={t.id} onClick={() => setSubTab(t.id)} className="shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-150"
              style={{ borderColor: active ? "var(--primary)" : "var(--border)", background: active ? "var(--primarySoft)" : "var(--surface)", color: active ? "var(--primary)" : "var(--text2)" }}>
              {t.label}
            </button>
          );
        })}
      </div>

      <div key={subTab} className="animate-[fadeSlideIn_.25s_ease] space-y-5">
        {subTab === "geral" && (
          <>
            <Card>
              <SectionHeader title="Receitas x Despesas (6 meses)" />
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={evolutionData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={4}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="m" tick={{ fontSize: 12, fill: "var(--text2)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: "var(--text2)" }} axisLine={false} tickLine={false} tickFormatter={fmtShort} width={44} />
                    <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 13, color: "var(--text)" }} cursor={{ fill: "var(--bg)" }} />
                    <Bar dataKey="receita" fill="var(--success)" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={600} name="Receita" />
                    <Bar dataKey="despesa" fill="var(--danger)" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={600} name="Despesa" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <CategoryDonut data={categoryData} />
            <EvolutionChart data={evolutionData} />
          </>
        )}
        {subTab === "orcamentos" && <BudgetsScreen progress={budgetProgress} onAdd={() => setModals((m) => ({ ...m, budget: true }))} onDelete={onDeleteBudget} />}
        {subTab === "metas" && <GoalsScreen goals={goals} onAdd={() => setModals((m) => ({ ...m, goal: true }))} onDelete={onDeleteGoal} onContribute={onContributeGoal} />}
        {subTab === "linha" && <TimelineScreen txs={txs} cards={cards} />}
      </div>

      <BudgetModal open={modals.budget} onClose={() => setModals((m) => ({ ...m, budget: false }))} existingCategories={budgetProgress.map((b) => b.category)} onSave={(b) => { onAddBudget(b); setModals((m) => ({ ...m, budget: false })); }} />
      <GoalModal open={modals.goal} onClose={() => setModals((m) => ({ ...m, goal: false }))} onSave={(g) => { onAddGoal(g); setModals((m) => ({ ...m, goal: false })); }} />
    </div>
  );
}