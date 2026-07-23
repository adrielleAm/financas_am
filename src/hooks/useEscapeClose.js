import { useEffect } from "react";
/** Fecha com a tecla Esc enquanto o modal/overlay estiver ativo. */
export function useEscapeClose(active, onClose) {
  useEffect(() => {
    if (!active) return;
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [active, onClose]);
}