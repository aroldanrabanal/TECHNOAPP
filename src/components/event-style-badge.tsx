import { cn } from "@/lib/utils";

interface EventStyleBadgeProps {
  style?: string;
  className?: string;
}

export function EventStyleBadge({ style, className }: EventStyleBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-[0.18em]",
        "border-fuchsia-300/35 bg-fuchsia-300/10 text-fuchsia-100 shadow-[0_0_18px_oklch(0.78_0.22_329_/_22%)]",
        className
      )}
    >
      {style?.trim() || "Unknown Techno"}
    </span>
  );
}
