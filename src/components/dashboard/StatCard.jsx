import { Card } from "../cards/Card";
import { IconBadge } from "../common/IconBadge";


export function StatCard({ label, value, Icon, tone, valueTone }) {
  return (
    <Card pad="p-3.5">
      <IconBadge Icon={Icon} tone={tone} size={30} />
      <p className="mt-2.5 truncate text-[12px] font-medium leading-tight" style={{ color: "var(--text2)" }}>{label}</p>
      <p className="mt-0.5 truncate text-[17px] font-semibold leading-tight tabular-nums" style={{ color: valueTone ? `var(--${valueTone})` : "var(--text)" }}>{value}</p>
    </Card>
  );
}
