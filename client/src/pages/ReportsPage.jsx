import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowDown, ArrowUp, Calendar, ClipboardCheck } from 'lucide-react';
import { reportService } from '../services/reportService.js';
import { getApiErrorMessage } from '../services/api.js';
import {
  formatAverage,
  formatDateRange,
  formatMonthYear,
  getTodayDateString,
  isValidDateString,
} from '../utils/dateUtils.js';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import { CardSkeleton, TableSkeleton } from '../components/common/LoadingSkeleton.jsx';
import StatCard from '../components/reports/StatCard.jsx';
import GlucoseTrendChart from '../components/charts/GlucoseTrendChart.jsx';

const TABS = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month-to-date' },
  { id: 'monthly', label: 'Monthly' },
];

export default function ReportsPage() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [activeTab, setActiveTab] = useState('daily');

  const [report, setReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(true);
  const [reportError, setReportError] = useState('');

  const [trends, setTrends] = useState([]);
  const [loadingTrends, setLoadingTrends] = useState(false);
  const [trendsError, setTrendsError] = useState('');

  const fetchReport = useCallback(async () => {
    if (!selectedDate || !isValidDateString(selectedDate)) return;

    setLoadingReport(true);
    setReportError('');
    setReport(null); // Clear stale stats immediately

    try {
      let data;
      if (activeTab === 'daily') {
        data = await reportService.getDaily(selectedDate);
      } else if (activeTab === 'month-to-date') {
        data = await reportService.getMonthToDate(selectedDate);
      } else {
        data = await reportService.getMonthly(selectedDate);
      }
      setReport(data);
    } catch (error) {
      setReport(null);
      setReportError(getApiErrorMessage(error, 'Failed to load report statistics.'));
    } finally {
      setLoadingReport(false);
    }
  }, [activeTab, selectedDate]);

  const fetchTrends = useCallback(async () => {
    if (activeTab === 'daily' || !selectedDate || !isValidDateString(selectedDate)) {
      setTrends([]);
      setTrendsError('');
      return;
    }

    setLoadingTrends(true);
    setTrendsError('');
    setTrends([]);

    try {
      const data = await reportService.getTrends(selectedDate, activeTab);
      setTrends(data.points || []);
    } catch (error) {
      setTrends([]);
      setTrendsError(getApiErrorMessage(error, 'Failed to load trend visualization.'));
    } finally {
      setLoadingTrends(false);
    }
  }, [activeTab, selectedDate]);

  useEffect(() => {
    fetchReport();
    fetchTrends();
  }, [fetchReport, fetchTrends]);

  const dateRangeLabel = report ? formatDateRange(report.startDate, report.endDate) : '';

  return (
    <div className="space-y-6">
      {/* Header and Date Picker */}
      <div className="card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-text-primary">
              Glucose Reports
            </h2>
            <p className="mt-0.5 text-sm text-text-secondary">
              Review aggregated statistics for a specific day, month-to-date, or the previous
              calendar month.
            </p>
          </div>
          <div className="w-full sm:w-52">
            <label htmlFor="report-date" className="label-text">
              Selected date
            </label>
            <input
              id="report-date"
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Report period"
          className="mt-5 flex flex-wrap gap-2 border-b border-border pb-3"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-slate-100 text-text-secondary hover:bg-slate-200/70 hover:text-text-primary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Period Banner */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-text-secondary">
          <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
          {activeTab === 'monthly' && (
            <span className="font-medium text-text-primary">Previous calendar month:</span>
          )}
          {activeTab === 'month-to-date' && (
            <span className="font-medium text-text-primary">Month-to-date range:</span>
          )}
          {activeTab === 'daily' && (
            <span className="font-medium text-text-primary">Report date:</span>
          )}
          <span>{loadingReport ? 'Loading period...' : dateRangeLabel || selectedDate}</span>
          {activeTab === 'monthly' && report?.startDate && (
            <span className="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-dark">
              {formatMonthYear(report.startDate)}
            </span>
          )}
        </div>
      </div>

      {/* Report Content */}
      {loadingReport ? (
        <>
          <CardSkeleton count={4} />
          {activeTab === 'daily' && <TableSkeleton rows={4} />}
        </>
      ) : reportError ? (
        <ErrorState message={reportError} onRetry={fetchReport} />
      ) : report?.count === 0 ? (
        <div className="card p-6">
          <EmptyState
            title="No glucose readings found for this period."
            description={
              activeTab === 'monthly'
                ? `No readings were recorded during the previous calendar month (${dateRangeLabel}).`
                : `No readings were recorded for ${dateRangeLabel}.`
            }
          />
        </div>
      ) : (
        <>
          <section
            aria-label="Report summary statistics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              label="Highest reading"
              value={report?.highest ?? '--'}
              unit={report?.highest !== null ? 'mg/dL' : ''}
              helperText={dateRangeLabel}
              icon={ArrowUp}
            />
            <StatCard
              label="Lowest reading"
              value={report?.lowest ?? '--'}
              unit={report?.lowest !== null ? 'mg/dL' : ''}
              helperText={dateRangeLabel}
              icon={ArrowDown}
            />
            <StatCard
              label="Average reading"
              value={formatAverage(report?.average)}
              unit={report?.average !== null ? 'mg/dL' : ''}
              helperText="Rounded to 1 decimal place"
              icon={Activity}
            />
            <StatCard
              label="Total readings"
              value={report?.count ?? 0}
              helperText="Individual readings in period"
              icon={ClipboardCheck}
            />
          </section>

          {activeTab === 'daily' && (
            <section className="card overflow-hidden">
              <div className="border-b border-border px-5 py-4 sm:px-6">
                <h3 className="text-base font-semibold text-text-primary">
                  Readings for {dateRangeLabel}
                </h3>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Ordered from Morning (fasting) through After dinner
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border text-sm">
                  <thead className="bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    <tr>
                      <th scope="col" className="px-5 py-3 sm:px-6">
                        Time slot
                      </th>
                      <th scope="col" className="px-5 py-3 text-right sm:px-6">
                        Glucose value
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-white">
                    {(report?.readings || []).map((reading) => (
                      <tr key={reading.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-5 py-3.5 font-medium text-text-primary sm:px-6">
                          {reading.slotLabel}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-text-primary tabular-nums sm:px-6">
                          {reading.value}{' '}
                          <span className="text-xs font-normal text-text-secondary">mg/dL</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {(activeTab === 'month-to-date' || activeTab === 'monthly') && (
            <GlucoseTrendChart
              points={trends}
              loading={loadingTrends}
              error={trendsError}
              onRetry={fetchTrends}
              title={
                activeTab === 'monthly'
                  ? 'Previous Calendar Month Trend'
                  : 'Month-to-Date Trend'
              }
              subtitle={`Recorded readings for ${dateRangeLabel}`}
            />
          )}
        </>
      )}
    </div>
  );
}
