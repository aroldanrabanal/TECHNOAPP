export function EventCardSkeleton() {
  return (
    <div className="neon-panel rounded-[1.75rem] p-5">
      <div className="mb-4 h-44 rounded-2xl bg-[#0d0d30] skeleton" />
      <div className="space-y-2.5">
        <div
          className="h-5 w-3/4 rounded bg-[#0d0d30] skeleton"
          style={{ animationDelay: "0.1s" }}
        />
        <div
          className="h-3 w-1/2 rounded bg-[#0a0a28] skeleton"
          style={{ animationDelay: "0.2s" }}
        />
      </div>
      <div
        className="mt-4 h-10 rounded bg-[#0a0a28] skeleton"
        style={{ animationDelay: "0.15s" }}
      />
      <div className="mt-5 flex gap-2">
        <div
          className="h-10 flex-1 rounded bg-[#0d0d30] skeleton"
          style={{ animationDelay: "0.25s" }}
        />
        <div
          className="h-10 flex-1 rounded bg-[#0d0d30] skeleton"
          style={{ animationDelay: "0.3s" }}
        />
      </div>
    </div>
  );
}
