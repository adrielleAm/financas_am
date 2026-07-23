import { NavBtn } from "./NavBtn";
import { NAV } from  "@/constants/navigation";


export function BottomNav({ tab, setTab }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-lg lg:hidden" style={{ background: "color-mix(in srgb, var(--surface) 92%, transparent)", borderColor: "var(--border)" }} aria-label="Navegação principal">
      <div className="mx-auto grid max-w-md grid-cols-5 items-center">
        {NAV.map((n) => <NavBtn key={n.id} n={n} tab={tab} setTab={setTab} />)}
      </div>
    </nav>
  );
}
