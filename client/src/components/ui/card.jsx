import { cn } from "@/lib/utils";

export function Card({ className, ...props }) {
  return (
    <div
      className={cn("rounded-xl border border-[var(--edge)] bg-[var(--panel)] text-[var(--ink)]", className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }) {
  return <div className={cn("flex flex-col space-y-1.5 p-7 pb-4", className)} {...props} />;
}

export function CardTitle({ className, ...props }) {
  return <h3 className={cn("text-xl font-semibold tracking-[-0.02em] text-[var(--ink)]", className)} {...props} />;
}

export function CardDescription({ className, ...props }) {
  return <p className={cn("text-base text-[var(--muted)]", className)} {...props} />;
}

export function CardContent({ className, ...props }) {
  return <div className={cn("p-7 pt-0", className)} {...props} />;
}

export function CardFooter({ className, ...props }) {
  return <div className={cn("flex items-center p-7 pt-0", className)} {...props} />;
}
