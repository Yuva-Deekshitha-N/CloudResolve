import { cn } from "@/lib/utils";

export default function StatCard({ title, label, value, sub, icon: Icon, iconColor, loading, className }) {
  const heading = title ?? label;

  if (loading) {
    return (
      <div className={cn("rounded-[16px] border border-[var(--edge)] bg-[var(--panel)] p-8 animate-pulse", className)}>
        <div className="mb-5 h-[52px] w-[52px] rounded-lg bg-[var(--raised)]" />
        <div className="h-4 w-28 rounded bg-[var(--raised)] mb-3" />
        <div className="h-11 w-20 rounded bg-[var(--raised)]" />
      </div>
    );
  }

  return (
    <article
      className={cn(
        "rounded-[16px] border border-[var(--edge)] bg-[var(--panel)] p-8 transition-colors duration-200 hover:border-[#3A4B5C]",
        className
      )}
    >
      {Icon && (
        <div className={cn("mb-5 flex h-[52px] w-[52px] items-center justify-center rounded-[12px]", iconColor ?? "bg-[var(--raised)] text-[var(--muted)]")}>
          <Icon className="h-7 w-7" />
        </div>
      )}
      <div className="text-base font-medium text-[var(--muted)]">{heading}</div>
      <div className="mt-1.5 text-[44px] leading-none font-bold tracking-[-0.045em] tabular-nums text-[var(--ink)]">
        {value ?? "—"}
      </div>
      {sub && <div className="mt-2.5 text-base text-[var(--muted)]">{sub}</div>}
    </article>
  );
}
