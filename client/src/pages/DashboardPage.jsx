import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowDown, ArrowUp, ClipboardCheck, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { reportService } from '../services/reportService.js';
import { readingService } from '../services/readingService.js';
import { getApiErrorMessage } from '../services/api.js';
import {
  formatAverage,
  formatDateRange,
  getGreeting,
  getTodayDateString,
} from '../utils/dateUtils.js';
import { MAX_DAILY_READINGS } from '../utils/constants.js';
import Button from '../components/common/Button.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import { CardSkeleton, TableSkeleton } from '../components/common/LoadingSkeleton.jsx';
import StatCard from '../components/reports/StatCard.jsx';
import SlotCards from '../components/readings/SlotCards.jsx';
import RecentReadingsTable from '../components/readings/RecentReadingsTable.jsx';
import GlucoseTrendChart from '../components/charts/GlucoseTrendChart.jsx';
import ReadingFormModal from '../components/readings/ReadingFormModal.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayDateString();
  const greeting = getGreeting();

  const [dailyReport, setDailyReport] = useState(null);
  const [recentReadings, setRecentReadings] = useState([]);
  const [trendData, setTrendData] = useState({ points: [], startDate: '', endDate: '' });

  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [loadingTrends, setLoadingTrends] = useState(true);
  const [trendsError, setTrendsError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [defaultSlot, setDefaultSlot] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoadingDashboard(true);
    setDashboardError('');
    try {
      const [daily, recent] = await Promise.all([
        reportService.getDaily(today),
        readingService.list({ page: 1, limit: 6 }),
      ]);
      setDailyReport(daily);
      setRecentReadings(recent.readings);
    } catch (error) {
      setDailyReport(null);
      setRecentReadings([]);
      setDashboardError(getApiErrorMessage(error, 'Failed to load dashboard data.'));
    } finally {
      setLoadingDashboard(false);
    }
  }, [today]);

  const loadTrends = useCallback(async () => {
    setLoadingTrends(true);
    setTrendsError('');
    try {
      const data = await reportService.getTrends(today, 'month-to-date');
      setTrendData({
        points: data.points || [],
        startDate: data.startDate,
        endDate: data.endDate,
      });
    } catch (error) {
      setTrendData({ points: [], startDate: '', endDate: '' });
      setTrendsError(getApiErrorMessage(error, 'Failed to load trend data.'));
    } finally {
      setLoadingTrends(false);
    }
  }, [today]);

  useEffect(() => {
    loadDashboard();
    loadTrends();
  }, [loadDashboard, loadTrends]);

  const handleOpenAdd = (slot = '') => {
    setEditingReading(null);
    setDefaultSlot(slot);
    setModalOpen(true);
  };

  const handleOpenEdit = (reading) => {
    setEditingReading(reading);
    setDefaultSlot('');
    setModalOpen(true);
  };

  const handleSuccess = () => {
    loadDashboard();
    loadTrends();
  };

  const todayReadings = dailyReport?.readings || [];
  const todayCount = dailyReport?.count ?? 0;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
              {greeting}, {user?.name}
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Consistent daily tracking helps you maintain a clear personal record over time.
            </p>
          </div>
          <Button onClick={() => handleOpenAdd('')} className="shrink-0 w-full sm:w-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Reading
          </Button>
        </div>
      </section>

      {/* Daily Summary Stats */}
      {loadingDashboard ? (
        <CardSkeleton count={4} />
      ) : dashboardError ? (
        <ErrorState message={dashboardError} onRetry={loadDashboard} />
      ) : (
        <>
          <section
            aria-label="Today's glucose summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              label="Highest reading"
              value={dailyReport?.highest ?? '--'}
              unit={dailyReport?.highest !== null && dailyReport?.highest !== undefined ? 'mg/dL' : ''}
              helperText={todayCount > 0 ? 'Highest recorded today' : 'No readings today'}
              icon={ArrowUp}
            />
            <StatCard
              label="Lowest reading"
              value={dailyReport?.lowest ?? '--'}
              unit={dailyReport?.lowest !== null && dailyReport?.lowest !== undefined ? 'mg/dL' : ''}
              helperText={todayCount > 0 ? 'Lowest recorded today' : 'No readings today'}
              icon={ArrowDown}
            />
            <StatCard
              label="Average reading"
              value={formatAverage(dailyReport?.average)}
              unit={dailyReport?.average !== null && dailyReport?.average !== undefined ? 'mg/dL' : ''}
              helperText={todayCount > 0 ? 'Average across today\'s entries' : 'No readings today'}
              icon={Activity}
            />
            <StatCard
              label="Readings recorded"
              value={todayCount}
              unit={`/ ${MAX_DAILY_READINGS}`}
              helperText={
                todayCount >= MAX_DAILY_READINGS
                  ? 'All daily slots completed'
                  : `${MAX_DAILY_READINGS - todayCount} slots remaining today`
              }
              icon={ClipboardCheck}
            />
          </section>

          {/* Today's Reading Slots */}
          <SlotCards
            readings={todayReadings}
            onAddSlot={handleOpenAdd}
            onEditReading={handleOpenEdit}
          />
        </>
      )}

      {/* Month-to-Date Trend Chart */}
      <GlucoseTrendChart
        points={trendData.points}
        loading={loadingTrends}
        error={trendsError}
        onRetry={loadTrends}
        title="Month-to-Date Glucose Trend"
        subtitle={
          trendData.startDate && trendData.endDate
            ? `Recorded readings from ${formatDateRange(trendData.startDate, trendData.endDate)}`
            : 'Actual recorded readings for the current month through today'
        }
      />

      {/* Recent Readings */}
      {loadingDashboard ? (
        <TableSkeleton rows={4} />
      ) : dashboardError ? null : (
        <RecentReadingsTable readings={recentReadings} />
      )}

      {/* Add / Edit Reading Modal */}
      <ReadingFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={handleSuccess}
        editingReading={editingReading}
        defaultDate={today}
        defaultSlot={defaultSlot}
      />
    </div>
  );
}
