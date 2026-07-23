import { useEffect } from "react";


/** Prende o foco do teclado dentro do container enquanto ativo (Tab/Shift+Tab
    não escapam para o conteúdo por trás) e devolve o foco a quem abriu o
    modal ao fechar. Se o próprio conteúdo já tiver um autofoco (ex.: campo
    de valor do lançamento rápido), este hook não o sobrescreve — só assume
    o foco como reserva, depois de um pequeno atraso. */
export function useFocusTrap(active, containerRef) {
  useEffect(() => {
    if (!active || !containerRef.current) return;
    const container = containerRef.current;
    const selector = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const getFocusable = () => Array.from(container.querySelectorAll(selector));
    const previouslyFocused = document.activeElement;

    const focusTimer = setTimeout(() => {
      if (!container.contains(document.activeElement)) {
        (getFocusable()[0] || container).focus();
      }
    }, 80);

    const handleKeyDown = (e) => {
      if (e.key !== "Tab") return;
      const items = getFocusable();
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === "function") previouslyFocused.focus();
    };
  }, [active, containerRef]);
}
