
/** Marca Atlas — pico ascendente em duas cores com recorte triangular, conforme brandbook enviado. */
export function AtlasMark({ size = 36, radius = 10 }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden"
      style={{ width: size, height: size, borderRadius: radius, background: "#0F172A" }}
      aria-hidden="true"
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 32 32" fill="none" style={{ display: "block" }}>
        <path d="M6 26 L16 7" stroke="#2563EB" strokeWidth="4.4" strokeLinecap="round" />
        <path d="M15.2 13 L25 26" stroke="#14B8A6" strokeWidth="4.4" strokeLinecap="round" />
        <path d="M10.5 26 L10.5 18.5 L16.5 22.7 Z" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
