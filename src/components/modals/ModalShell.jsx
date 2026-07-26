import { useRef } from "react";
import { X } from "lucide-react";
import { useEscapeClose } from "@/hooks/useEscapeClose";
import { useFocusTrap } from "@/hooks/useFocusTrap";

export function ModalShell({ children, onClose, title }) {
  const panelRef = useRef(null);
  useEscapeClose(true, onClose);
  useFocusTrap(true, panelRef);
  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
        items-start
        md:items-center
        justify-center
        p-4
      />
      <div className="flex min-h-full items-end justify-center sm:items-center">
        <div
          ref={panelRef}
          tabIndex={-1}
          className="relative
                z-10
                my-4
                w-full
                max-w-md
                max-h-[calc(100dvh-2rem)]
                overflow-y-auto
                rounded-t-3xl
                sm:rounded-3xl
                border
                p-5
                pb-[max(1.25rem,env(safe-area-inset-bottom))]
                outline-none"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <div className="mb-4 flex items-center justify-between">
            <h3
              className="text-[16px] font-semibold"
              style={{ color: "var(--text)" }}
            >
              {title}
            </h3>
            <button
              onClick={onClose}
              aria-label="Fechar"
              className="rounded-lg p-1.5 transition-colors duration-150 hover:bg-[var(--bg)]"
            >
              <X size={18} style={{ color: "var(--text2)" }} />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
