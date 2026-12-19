import { cn } from "@/lib/utils";

export function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        "min-h-[52px] w-full rounded-lg border border-[var(--edge)] bg-[var(--page)] px-4 text-base text-[var(--ink)] placeholder:text-[var(--muted)] focus-visible:outline-[var(--accent)] focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}
