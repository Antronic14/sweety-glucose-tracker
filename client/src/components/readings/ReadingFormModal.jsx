import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal.jsx';
import ReadingForm from './ReadingForm.jsx';
import { readingService } from '../../services/readingService.js';
import { getApiErrorMessage } from '../../services/api.js';
import { getTodayDateString } from '../../utils/dateUtils.js';

export default function ReadingFormModal({
  isOpen,
  onClose,
  onSuccess,
  editingReading = null,
  defaultDate = null,
  defaultSlot = '',
}) {
  const isEditing = Boolean(editingReading);
  const effectiveDate = editingReading?.date || defaultDate || getTodayDateString();

  const [occupiedSlots, setOccupiedSlots] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const fetchOccupiedSlots = useCallback(async (targetDate) => {
    try {
      const { readings } = await readingService.list({ date: targetDate, limit: 10 });
      setOccupiedSlots(readings.map((r) => r.slot));
    } catch {
      // Backend still enforces slot uniqueness even if pre-fetch fails
      setOccupiedSlots([]);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setServerError('');
      fetchOccupiedSlots(effectiveDate);
    }
  }, [isOpen, effectiveDate, fetchOccupiedSlots]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setServerError('');
    try {
      if (isEditing) {
        await readingService.update(editingReading.id, payload);
        toast.success('Reading updated successfully.');
      } else {
        await readingService.create(payload);
        toast.success('Reading added successfully.');
      }
      onSuccess?.();
      onClose();
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Could not save reading. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Reading' : 'Add Glucose Reading'}
      description={
        isEditing
          ? 'Update the date, time slot, or glucose value for this entry.'
          : 'Record one reading per time slot, up to 4 readings per day.'
      }
    >
      <ReadingForm
        initialValues={
          isEditing
            ? editingReading
            : { date: effectiveDate, slot: defaultSlot, value: '' }
        }
        occupiedSlots={occupiedSlots}
        onDateChange={fetchOccupiedSlots}
        onSubmit={handleSubmit}
        onCancel={onClose}
        isEditing={isEditing}
        isSubmitting={isSubmitting}
        serverError={serverError}
      />
    </Modal>
  );
}
