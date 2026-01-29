export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="h-6 w-40 animate-pulse rounded bg-muted" />
          <div className="mt-2 h-4 w-56 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-10 w-full animate-pulse rounded bg-muted sm:w-44" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-xl border bg-muted/40"
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="h-96 animate-pulse rounded-xl border bg-muted/40" />
        <div className="h-96 animate-pulse rounded-xl border bg-muted/40" />
      </div>
    </div>
  );
}
