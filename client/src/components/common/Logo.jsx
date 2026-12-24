import { Activity } from 'lucide-react';

export default function Logo({ compact = false, light = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
          light ? 'bg-white/15 text-white' : 'bg-primary text-white shadow-sm'
        }`}
        aria-hidden="true"
      >
        <Activity className="h-5 w-5 stroke-[2.25]" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={`text-lg font-semibold tracking-tight ${
              light ? 'text-white' : 'text-text-primary'
            }`}
          >
            Sweety
          </span>
          <span
            className={`text-[11px] font-medium tracking-wide ${
              light ? 'text-teal-100' : 'text-text-secondary'
            }`}
          >
            Glucose Tracker
          </span>
        </div>
      )}
    </div>
  );
}
