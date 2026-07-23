
export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded-xl ${className}`} style={{ background: "var(--border)" }} />;
}
