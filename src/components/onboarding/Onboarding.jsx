import { useState, useEffect, useRef } from "react";
import { ChevronLeft, PlusCircle, Target } from "lucide-react";
import { AtlasMark } from "@/components/common/AtlasMark";
import { initials } from "@/utils/helpers";
import { useEscapeClose } from "@/hooks/useEscapeClose";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { CelebrationView } from "@/screens/CelebrationView";

const ONBOARDING_SLIDES = [
  { mark: true, title: "Bem-vinda ao Atlas", text: "Seu dinheiro. Suas decisões. Seu futuro. Organize receitas e despesas com clareza, sem planilhas e sem complicação." },
  { Icon: Target, title: "Orçamentos e metas", text: "Defina limites por categoria e junte dinheiro para o que importa, acompanhando o progresso." },
  { Icon: PlusCircle, title: "Lançamentos em segundos", text: "Toque no botão “+”, preencha o essencial e pronto — leva menos de 15 segundos." },
  { nameStep: true, title: "Como podemos te chamar?", text: "Usamos seu nome só para personalizar a saudação — fica salvo na sua conta." },
];

export function Onboarding({ open, initialName, onFinish }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialName || "");
  const [celebrating, setCelebrating] = useState(false);
  const containerRef = useRef(null);
  useEffect(() => { if (open) { setStep(0); setName(initialName || ""); setCelebrating(false); } }, [open, initialName]);
  useEscapeClose(open, () => onFinish(null));
  useFocusTrap(open, containerRef);
  if (!open) return null;
  const slide = ONBOARDING_SLIDES[step];
  const last = step === ONBOARDING_SLIDES.length - 1;
  const progressPct = ((step + 1) / ONBOARDING_SLIDES.length) * 100;
  const finish = () => setCelebrating(true);

  return (
    <div ref={containerRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Apresentação inicial" className="fixed inset-0 z-[70] flex flex-col items-center justify-between px-8 py-12 outline-none" style={{ background: "var(--bg)" }}>
      {celebrating ? (
        <CelebrationView name={name.trim()} onDone={() => onFinish(name.trim() || null)} />
      ) : (
        <>
          <div className="flex w-full flex-col gap-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: "var(--border)" }}>
              <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${progressPct}%`, background: "var(--primary)" }} />
            </div>
            <div className="flex justify-end">
              <button onClick={() => onFinish(null)} className="text-[13px] font-medium" style={{ color: "var(--text2)" }}>Pular</button>
            </div>
          </div>
          <div key={step} className="flex flex-1 animate-[fadeSlideIn_.3s_ease] flex-col items-center justify-center text-center">
            {slide.nameStep ? (
              <>
                <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl text-[26px] font-semibold text-white" style={{ background: "var(--primary)" }}>
                  {initials(name || "?")}
                </div>
                <h2 className="mb-2 text-[22px] font-bold" style={{ color: "var(--text)" }}>{slide.title}</h2>
                <p className="mb-5 max-w-xs text-[14.5px] leading-relaxed" style={{ color: "var(--text2)" }}>{slide.text}</p>
                <input
                  autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome"
                  onKeyDown={(e) => e.key === "Enter" && finish()}
                  className="w-full max-w-xs rounded-xl border px-3.5 py-3 text-center text-[16px] font-medium outline-none transition-colors duration-150 focus:border-[var(--primary)]"
                  style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--text)" }}
                />
              </>
            ) : (
              <>
                {slide.mark ? (
                  <div className="mb-6"><AtlasMark size={96} radius={28} /></div>
                ) : (
                  <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl" style={{ background: "var(--primarySoft)", color: "var(--primary)" }}>
                    <slide.Icon size={40} />
                  </div>
                )}
                <h2 className="mb-2 text-[22px] font-bold" style={{ color: "var(--text)" }}>{slide.title}</h2>
                <p className="max-w-xs text-[14.5px] leading-relaxed" style={{ color: "var(--text2)" }}>{slide.text}</p>
              </>
            )}
          </div>
          <div className="w-full max-w-sm">
            <div className="flex items-center gap-3">
              {step > 0 && <button onClick={() => setStep((s) => s - 1)} className="flex h-12 w-12 items-center justify-center rounded-xl border" style={{ borderColor: "var(--border)" }}><ChevronLeft size={18} style={{ color: "var(--text2)" }} /></button>}
              <button onClick={() => (last ? finish() : setStep((s) => s + 1))} className="flex-1 rounded-xl py-3.5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[.98]" style={{ background: "var(--primary)" }}>
                {last ? "Concluir" : "Continuar"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}