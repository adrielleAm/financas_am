
import { Check } from "lucide-react";
export function Toast({ message }) {
  if (!message) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      <div className="pointer-events-auto flex animate-[toastIn_.25s_ease] items-center gap-2 rounded-full border px-4 py-2.5 shadow-lg" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <span className="flex h-5 w-5 items-center justify-center rounded-full" style={{ background: "var(--success)" }}><Check size={13} color="white" strokeWidth={3} /></span>
        <span className="text-[13px] font-medium" style={{ color: "var(--text)" }}>{message}</span>
      </div>
    </div>
  );
}