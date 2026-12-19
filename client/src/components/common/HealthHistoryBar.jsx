import { cn } from "@/lib/utils";
import { fmtDateTime, fmtMs } from "@/utils/formatters";

const SEG_COLOR = {
  operational: "bg-green-500",
  degraded: "bg-amber-500",
  down: "bg-red-500",
};

export default function HealthHistoryBar({ logs = [], className }) {
  if (!logs.length) {
    return (
      <div className={cn("flex items-center gap-1", className)}>
        {Array.from({ length: 30 }).map((_, i) => (
          <div key={i} className="h-6 flex-1 rounded-sm bg-muted/40" />
        ))}
      </div>
    );
  }

  const display = [...logs].reverse().slice(0, 60);

  return (
    <div className={cn("flex items-end gap-0.5", className)}>
      {display.map((log, i) => (
        <div key={i} className="group relative flex-1">
          <div
            className={cn(
              "h-6 w-full rounded-sm transition-opacity hover:opacity-80 cursor-default",
              SEG_COLOR[log.status] ?? "bg-muted/40"
            )}
          />
          {/* Tooltip */}
          <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 group-hover:block">
            <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-lg whitespace-nowrap">
              <p className="font-medium capitalize text-foreground">{log.status}</p>
              {log.statusCode && <p className="text-muted-foreground">HTTP {log.statusCode}</p>}
              {log.responseTime != null && <p className="text-muted-foreground">{fmtMs(log.responseTime)}</p>}
              <p className="text-muted-foreground">{fmtDateTime(log.checkedAt)}</p>
              {log.errorMessage && <p className="text-destructive mt-1 max-w-[200px] truncate">{log.errorMessage}</p>}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
