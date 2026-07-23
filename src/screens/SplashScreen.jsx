import { Loader2 } from "lucide-react";
import { AtlasMark } from "@/components/common/AtlasMark";
export function SplashScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5" style={{ background: "#0F172A" }}>
      <AtlasMark size={64} radius={18} />
      <Loader2 size={20} className="animate-spin" style={{ color: "#94A3B8" }} />
    </div>
  );
}
