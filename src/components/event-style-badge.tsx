import { cn } from "@/lib/utils";

interface EventStyleBadgeProps {
  style?: string;
  className?: string;
}

export function EventStyleBadge({ style, className }: EventStyleBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        "border-purple-200 bg-purple-50 text-purple-700",
        className
      )}
    >
      {style?.trim() || "Unknown Techno"}
    </span>
  );
}
