import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:pointer-events-none disabled:opacity-60 cursor-pointer select-none",
  {
    variants: {
      variant: {
        default:     "bg-[#2563EB] text-white hover:bg-[#1D4ED8] btn-glow border border-[#3B82F6]/50",
        destructive: "bg-[var(--bad)]/10 text-[var(--bad)] border border-[var(--bad)]/30 hover:bg-[var(--bad)]/20",
        outline:     "border border-[var(--edge)] bg-transparent text-[var(--ink)] hover:bg-[var(--raised)] hover:border-[var(--accent)]/40",
        secondary:   "border border-[var(--edge)] bg-[var(--raised)] text-[var(--ink)] hover:bg-[var(--edge)]",
        ghost:       "border border-transparent text-[var(--muted)] hover:bg-[var(--raised)] hover:text-[var(--ink)]",
        link:        "border-transparent text-[var(--accent)] underline-offset-4 hover:underline p-0 h-auto min-h-0",
      },
      size: {
        default: "h-13 px-6 text-base",
        sm:      "h-11 px-5 text-sm rounded-lg",
        lg:      "h-14 px-8 text-lg",
        icon:    "h-12 w-12 rounded-xl",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export function Button({ className, variant, size, asChild = false, ...props }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
