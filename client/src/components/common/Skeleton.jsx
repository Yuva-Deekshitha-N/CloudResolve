import { cn } from "@/lib/utils";

export default function Skeleton({ className }) {
  return <div className={cn("animate-pulse rounded-md bg-muted/60", className)} />;
}

export function TableSkeleton({ rows = 5, cols = 4 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-border">
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-4 py-3">
              <div className="h-4 w-full animate-pulse rounded bg-muted/60" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function CardSkeleton({ className }) {
  return <div className={cn("h-28 w-full animate-pulse rounded-lg bg-muted/60", className)} />;
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6 fade-in">
      <div className="flex items-center justify-between">
        <div className="h-6 w-40 animate-pulse rounded bg-muted/60" />
        <div className="h-8 w-24 animate-pulse rounded bg-muted/60" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
      </div>
      <div className="h-64 w-full animate-pulse rounded-lg bg-muted/60" />
    </div>
  );
}
