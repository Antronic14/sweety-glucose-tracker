export function CardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-busy="true" aria-label="Loading statistics">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card p-5 animate-pulse">
          <div className="h-3.5 w-24 rounded bg-slate-200" />
          <div className="mt-3 h-8 w-20 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="card overflow-hidden animate-pulse" aria-busy="true" aria-label="Loading readings">
      <div className="border-b border-border bg-slate-50 px-5 py-3">
        <div className="h-4 w-40 rounded bg-slate-200" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between px-5 py-4 gap-4">
            <div className="h-4 w-24 rounded bg-slate-200" />
            <div className="h-4 w-32 rounded bg-slate-200" />
            <div className="h-4 w-20 rounded bg-slate-200" />
            <div className="h-7 w-16 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
