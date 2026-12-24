import { CheckCircle2, Clock, Moon, Pencil, Plus, Sun, Sunrise, Utensils } from 'lucide-react';
import { MAX_DAILY_READINGS, SLOT_OPTIONS } from '../../utils/constants.js';
import Button from '../common/Button.jsx';

const SLOT_ICONS = {
  MORNING_FASTING: Sunrise,
  AFTER_BREAKFAST: Sun,
  AFTER_LUNCH: Utensils,
  AFTER_DINNER: Moon,
};

export default function SlotCards({ readings = [], onAddSlot, onEditReading }) {
  const readingsBySlot = new Map(readings.map((r) => [r.slot, r]));
  const completedCount = readingsBySlot.size;
  const progressPercent = Math.min(100, Math.round((completedCount / MAX_DAILY_READINGS) * 100));

  return (
    <section aria-labelledby="todays-slots-heading" className="card p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="todays-slots-heading" className="text-base font-semibold text-text-primary">
            Today&apos;s Reading Slots
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary">
            {completedCount} of {MAX_DAILY_READINGS} readings recorded
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-52">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={completedCount}
            aria-valuemin={0}
            aria-valuemax={MAX_DAILY_READINGS}
            aria-label={`${completedCount} of ${MAX_DAILY_READINGS} readings recorded`}
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-text-secondary tabular-nums">
            {progressPercent}%
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {SLOT_OPTIONS.map((slot) => {
          const entry = readingsBySlot.get(slot.value);
          const Icon = SLOT_ICONS[slot.value];

          return (
            <div
              key={slot.value}
              className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                entry
                  ? 'border-primary/30 bg-primary-50/40'
                  : 'border-dashed border-border bg-slate-50/60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        entry
                          ? 'bg-primary/10 text-primary-dark'
                          : 'bg-white border border-border text-text-secondary'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <span className="truncate text-sm font-medium text-text-primary">
                      {slot.label}
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  {entry ? (
                    <>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-semibold tracking-tight text-text-primary tabular-nums">
                          {entry.value}
                        </span>
                        <span className="text-xs font-medium text-text-secondary">mg/dL</span>
                      </div>
                      <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Recorded</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-text-secondary">Not recorded</p>
                      <div className="mt-1 inline-flex items-center gap-1 text-xs text-text-secondary/80">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Slot available</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border/70">
                {entry ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onEditReading(entry)}
                    className="w-full"
                    aria-label={`Edit ${slot.label} reading`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit reading
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onAddSlot(slot.value)}
                    className="w-full"
                    aria-label={`Add ${slot.label} reading`}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add reading
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
