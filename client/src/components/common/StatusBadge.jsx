import { cn } from "@/lib/utils";

const COLORS = {
  operational:   "var(--good)",
  degraded:      "var(--warn)",
  down:          "var(--bad)",
  unknown:       "var(--muted)",
  open:          "var(--accent)",
  investigating: "var(--violet)",
  identified:    "var(--warn)",
  resolved:      "var(--good)",
  critical:      "var(--bad)",
  high:          "#ed925a",
  medium:        "var(--warn)",
  low:           "var(--accent)",
  manual:        "var(--violet)",
  automatic:     "var(--accent)",
};

export default function StatusBadge({ status, showDot = true, className }) {
  const color = COLORS[status] ?? "var(--muted)";
  return (
    <span
      className={cn("inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-sm font-semibold capitalize", className)}
      style={{
        color,
        background: `color-mix(in srgb, ${color} 10%, transparent)`,
        borderColor: `color-mix(in srgb, ${color} 24%, transparent)`,
      }}
    >
      {showDot && <span className="h-2 w-2 rounded-full bg-current flex-shrink-0" />}
      {status ?? "unknown"}
    </span>
  );
}
