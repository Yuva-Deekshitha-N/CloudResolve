import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn(
        "min-h-[100px] w-full rounded-lg border border-[var(--edge)] bg-[var(--page)] px-4 py-3 text-base text-[var(--ink)] placeholder:text-[var(--muted)] focus-visible:outline-[var(--accent)] focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none",
        className
      )}
      {...props}
    />
  );
}
