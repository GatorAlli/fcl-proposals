// Placeholder with the same frame as the Home and Summary tables, shown while proposals load.
export default function TableSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm"
    >
      <div className="h-1.5 w-full shrink-0 bg-primary" />
      <div className="min-h-0 flex-1 overflow-hidden">
        {/* Extra rows are clipped, so the placeholder fills any screen height. */}
        {Array.from({ length: 24 }, (_, row) => (
          <div
            key={row}
            className="grid h-14 grid-cols-3 items-center gap-6 border-b border-gray-200 px-4 md:grid-cols-6"
          >
            <div className="loading-shimmer h-4 w-2/5 rounded-sm" />
            <div className="loading-shimmer h-4 w-4/5 rounded-sm" />
            <div className="loading-shimmer h-4 w-3/5 rounded-sm" />
            <div className="loading-shimmer hidden h-4 w-4/5 rounded-sm md:block" />
            <div className="loading-shimmer hidden h-4 w-3/5 rounded-sm md:block" />
            <div className="loading-shimmer hidden h-4 w-1/2 rounded-sm md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
