import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { readingService } from '../services/readingService.js';
import { getApiErrorMessage } from '../services/api.js';
import { DEFAULT_PAGE_SIZE, SLOT_OPTIONS } from '../utils/constants.js';
import { formatDisplayDate, getTodayDateString } from '../utils/dateUtils.js';
import Button from '../components/common/Button.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import { TableSkeleton } from '../components/common/LoadingSkeleton.jsx';
import ReadingFormModal from '../components/readings/ReadingFormModal.jsx';

const INITIAL_FILTERS = {
  date: '',
  startDate: '',
  endDate: '',
  slot: '',
};

export default function ReadingsPage() {
  const today = getTodayDateString();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);

  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchReadings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await readingService.list({
        date: appliedFilters.date || undefined,
        startDate: appliedFilters.date ? undefined : appliedFilters.startDate || undefined,
        endDate: appliedFilters.date ? undefined : appliedFilters.endDate || undefined,
        slot: appliedFilters.slot || undefined,
        page,
        limit: DEFAULT_PAGE_SIZE,
      });
      setReadings(result.readings);
      setPagination(result.pagination);

      // If deleting the last item on a later page, step back cleanly
      if (result.readings.length === 0 && page > 1 && result.pagination.total > 0) {
        setPage(Math.max(1, result.pagination.totalPages));
      }
    } catch (err) {
      setReadings([]);
      setError(getApiErrorMessage(err, 'Failed to load readings.'));
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => {
    fetchReadings();
  }, [fetchReadings]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'date' && value) {
        next.startDate = '';
        next.endDate = '';
      } else if ((field === 'startDate' || field === 'endDate') && value) {
        next.date = '';
      }
      return next;
    });
  };

  const handleApplyFilters = (event) => {
    event.preventDefault();
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      toast.error('Start date cannot be after end date.');
      return;
    }
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const handleOpenAdd = () => {
    setEditingReading(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (reading) => {
    setEditingReading(reading);
    setModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await readingService.remove(deleteTarget.id);
      toast.success('Reading deleted successfully.');
      setDeleteTarget(null);
      await fetchReadings();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete reading.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(
    appliedFilters.date || appliedFilters.startDate || appliedFilters.endDate || appliedFilters.slot
  );

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-text-primary">My Readings</h2>
          <p className="mt-0.5 text-sm text-text-secondary">
            View, filter, edit, or delete your recorded blood glucose readings.
          </p>
        </div>
        <Button onClick={handleOpenAdd} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Reading
        </Button>
      </div>

      {/* Filters */}
      <form onSubmit={handleApplyFilters} className="card p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-text-primary">
          <Filter className="h-4 w-4 text-text-secondary" aria-hidden="true" />
          <span>Filter readings</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-date" className="label-text">
              Specific date
            </label>
            <input
              id="filter-date"
              type="date"
              max={today}
              value={filters.date}
              onChange={(e) => handleFilterChange('date', e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="filter-start-date" className="label-text">
              Start date
            </label>
            <input
              id="filter-start-date"
              type="date"
              max={today}
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="filter-end-date" className="label-text">
              End date
            </label>
            <input
              id="filter-end-date"
              type="date"
              max={today}
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="filter-slot" className="label-text">
              Time slot
            </label>
            <select
              id="filter-slot"
              value={filters.slot}
              onChange={(e) => handleFilterChange('slot', e.target.value)}
              className="input-field"
            >
              <option value="">All slots</option>
              {SLOT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          <Button variant="secondary" size="sm" onClick={handleResetFilters}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset filters
          </Button>
          <Button type="submit" size="sm">
            Apply filters
          </Button>
        </div>
      </form>

      {/* Readings Table */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchReadings} />
      ) : readings.length === 0 ? (
        <div className="card p-6">
          <EmptyState
            title="No glucose readings found for this period."
            description={
              hasActiveFilters
                ? 'Try adjusting or resetting your filters to see more readings.'
                : 'Click Add Reading to log your first glucose value.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                  Reset filters
                </Button>
              ) : (
                <Button size="sm" onClick={handleOpenAdd}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Reading
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5 sm:px-6">
            <p className="text-sm font-medium text-text-primary tabular-nums">
              {pagination.total} {pagination.total === 1 ? 'reading' : 'readings'} found
            </p>
            <p className="text-xs text-text-secondary tabular-nums">
              Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            </p>
          </div>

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
                  <th scope="col" className="px-5 py-3 text-right sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {readings.map((reading) => (
                  <tr key={reading.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="whitespace-nowrap px-5 py-3.5 font-medium text-text-primary sm:px-6">
                      {formatDisplayDate(reading.date)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-text-secondary sm:px-6">
                      {reading.slotLabel}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-text-primary tabular-nums sm:px-6">
                      {reading.value}{' '}
                      <span className="text-xs font-normal text-text-secondary">mg/dL</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right sm:px-6">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(reading)}
                          aria-label={`Edit ${reading.slotLabel} reading on ${reading.date}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(reading)}
                          aria-label={`Delete ${reading.slotLabel} reading on ${reading.date}`}
                          className="text-error hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Delete</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col gap-3 border-t border-border bg-slate-50/50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-text-secondary tabular-nums">
                Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
                {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                {pagination.total} results
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((prev) => Math.min(pagination.totalPages, prev + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Modal */}
      <ReadingFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={fetchReadings}
        editingReading={editingReading}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={isDeleting}
        title="Delete glucose reading"
        message={
          deleteTarget
            ? `Are you sure you want to delete the ${deleteTarget.slotLabel} reading (${deleteTarget.value} mg/dL) from ${formatDisplayDate(deleteTarget.date)}?`
            : ''
        }
      />
    </div>
  );
}
