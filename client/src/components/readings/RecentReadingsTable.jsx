import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { formatDisplayDate } from '../../utils/dateUtils.js';
import EmptyState from '../common/EmptyState.jsx';

export default function RecentReadingsTable({ readings = [] }) {
  return (
    <section aria-labelledby="recent-readings-heading" className="card overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
        <div>
          <h2 id="recent-readings-heading" className="text-base font-semibold text-text-primary">
            Recent Readings
          </h2>
          <p className="mt-0.5 text-xs text-text-secondary">Your latest recorded glucose entries</p>
        </div>
        <Link
          to="/readings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-dark transition-colors"
        >
          <span>View All</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {readings.length === 0 ? (
        <div className="p-5 sm:p-6">
          <EmptyState
            title="No glucose readings yet."
            description="Record your first reading using the Add Reading button above."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wide text-text-secondary">
              <tr>
                <th scope="col" className="px-5 py-3 sm:px-6">
                  Date
                </th>
                <th scope="col" className="px-5 py-3 sm:px-6">
                  Time slot
                </th>
                <th scope="col" className="px-5 py-3 text-right sm:px-6">
                  Glucose value
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {readings.map((reading) => (
                <tr key={reading.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="whitespace-nowrap px-5 py-3.5 text-text-primary sm:px-6">
                    {formatDisplayDate(reading.date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-text-secondary sm:px-6">
                    {reading.slotLabel}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-text-primary tabular-nums sm:px-6">
                    {reading.value}{' '}
                    <span className="text-xs font-normal text-text-secondary">mg/dL</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
