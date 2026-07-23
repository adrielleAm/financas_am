import { resolveColor } from "@/utils/helpers";


export function IconBadge({ Icon, tone = "primary", size = 40 }) {
  const colorVar = resolveColor(tone);
  return (
    <div className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl" style={{ width: size, height: size, color: colorVar, background: `color-mix(in srgb, ${colorVar} 14%, transparent)` }}>
      <Icon size={Math.round(size * 0.5)} strokeWidth={2} style={{ display: "block" }} />
    </div>
  );
}
