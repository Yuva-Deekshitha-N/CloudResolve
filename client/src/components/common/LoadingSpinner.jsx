import { cn } from "@/lib/utils";

export default function LoadingSpinner({ fullScreen = false, className }) {
  const spinner = (
    <div
      className={cn(
        "h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary",
        className
      )}
    />
  );
  if (fullScreen) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          {spinner}
          <p className="text-xs text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }
  return spinner;
}
