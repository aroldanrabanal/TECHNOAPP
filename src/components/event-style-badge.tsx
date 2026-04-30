import { cn } from "@/lib/utils";

interface EventStyleBadgeProps {
  style?: string;
  className?: string;
}

export function EventStyleBadge({ style, className }: EventStyleBadgeProps) {
  const label = style?.trim() || "Unknown Techno";

  return (
    <span
      className={cn(
        "inline-flex max-w-full min-w-0 items-center px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em]",
        "overflow-hidden text-ellipsis whitespace-nowrap",
        "rounded-sm",
        className
      )}
      title={label}
      style={{
        fontFamily: "var(--font-orbitron)",
        color: "#ff00aa",
        background: "rgba(255,0,170,0.1)",
        border: "1px solid rgba(255,0,170,0.3)",
        boxShadow: "0 0 12px rgba(255,0,170,0.15)",
        clipPath: "polygon(6px 0%, 100% 0%, calc(100% - 6px) 100%, 0% 100%)",
      }}
    >
      {label}
    </span>
  );
}
