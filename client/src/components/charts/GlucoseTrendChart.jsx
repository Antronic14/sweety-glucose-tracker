import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LineChart as LineChartIcon } from 'lucide-react';
import { formatDisplayDate, formatShortDate } from '../../utils/dateUtils.js';
import EmptyState from '../common/EmptyState.jsx';
import ErrorState from '../common/ErrorState.jsx';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-white px-3.5 py-2.5 shadow-card-hover">
      <p className="text-xs font-medium text-text-secondary">{formatDisplayDate(item.date)}</p>
      <p className="mt-0.5 text-xs text-text-secondary">{item.slotLabel}</p>
      <p className="mt-1.5 text-base font-semibold text-text-primary tabular-nums">
        {item.value} <span className="text-xs font-normal text-text-secondary">mg/dL</span>
      </p>
    </div>
  );
}

export default function GlucoseTrendChart({
  points = [],
  loading = false,
  error = '',
  onRetry,
  title = 'Glucose Trend',
  subtitle = 'Actual recorded readings (no missing values interpolated)',
}) {
  const chartData = points.map((pt, index) => ({
    ...pt,
    xKey: `${pt.date}-${pt.slot}-${index}`,
    label: formatShortDate(pt.date),
  }));

  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-text-primary">{title}</h2>
          <p className="text-xs text-text-secondary">{subtitle}</p>
        </div>
        {!loading && !error && points.length > 0 && (
          <span className="text-xs font-medium text-text-secondary tabular-nums">
            {points.length} {points.length === 1 ? 'reading' : 'readings'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-lg bg-slate-50 animate-pulse">
          <span className="text-sm text-text-secondary">Loading chart data...</span>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : chartData.length === 0 ? (
        <EmptyState
          icon={LineChartIcon}
          title="No glucose readings found for this period."
          description="Record readings within this date range to view the trend chart."
        />
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 16, left: -8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#64748B', fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
                minTickGap={24}
              />
              <YAxis
                tick={{ fill: '#64748B', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
                unit=""
                width={48}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="linear"
                dataKey="value"
                name="Glucose (mg/dL)"
                stroke="#0D9488"
                strokeWidth={2}
                connectNulls={false}
                dot={{ r: 3.5, fill: '#0D9488', strokeWidth: 0 }}
                activeDot={{ r: 5.5, fill: '#0F766E', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
