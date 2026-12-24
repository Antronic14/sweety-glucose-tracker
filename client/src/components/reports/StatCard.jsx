export default function StatCard({ label, value, unit, helperText, icon: Icon }) {
  return (
    <div className="card p-5 transition-shadow hover:shadow-card-hover">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-text-secondary">{label}</span>
        {Icon && (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-dark">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-3xl font-semibold tracking-tight text-text-primary tabular-nums">
          {value}
        </span>
        {unit && <span className="text-sm font-medium text-text-secondary">{unit}</span>}
      </div>
      {helperText && <p className="mt-1.5 text-xs text-text-secondary">{helperText}</p>}
    </div>
  );
}
