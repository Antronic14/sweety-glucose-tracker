import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { AlertCircle } from 'lucide-react';
import Button from '../common/Button.jsx';
import { MAX_GLUCOSE, MIN_GLUCOSE, SLOT_OPTIONS } from '../../utils/constants.js';
import { getTodayDateString, isValidDateString } from '../../utils/dateUtils.js';

export default function ReadingForm({
  initialValues,
  occupiedSlots = [],
  onSubmit,
  onCancel,
  onDateChange,
  isEditing = false,
  isSubmitting = false,
  serverError = '',
  submitLabel,
}) {
  const today = getTodayDateString();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      date: initialValues?.date || today,
      slot: initialValues?.slot || '',
      value: initialValues?.value !== undefined && initialValues?.value !== null ? String(initialValues.value) : '',
    },
    mode: 'onSubmit',
  });

  const selectedDate = watch('date');
  const selectedSlot = watch('slot');

  useEffect(() => {
    if (onDateChange && selectedDate && isValidDateString(selectedDate)) {
      onDateChange(selectedDate);
    }
  }, [selectedDate, onDateChange]);

  useEffect(() => {
    if (initialValues) {
      setValue('date', initialValues.date || today);
      setValue('slot', initialValues.slot || '');
      setValue(
        'value',
        initialValues.value !== undefined && initialValues.value !== null
          ? String(initialValues.value)
          : ''
      );
    }
  }, [initialValues, setValue, today]);

  const occupiedSet = new Set(
    isEditing && initialValues?.date === selectedDate
      ? occupiedSlots.filter((slot) => slot !== initialValues.slot)
      : occupiedSlots
  );

  const handleFormSubmit = (formValues) => {
    const payload = {
      date: formValues.date.trim(),
      slot: formValues.slot,
      value: Number(formValues.value.trim()),
    };
    return onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-error" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <div>
        <label htmlFor="reading-date" className="label-text">
          Date
        </label>
        <input
          id="reading-date"
          type="date"
          max={today}
          aria-invalid={errors.date ? 'true' : 'false'}
          aria-describedby={errors.date ? 'reading-date-error' : undefined}
          className={`input-field ${errors.date ? 'input-field-error' : ''}`}
          {...register('date', {
            required: 'Please enter a valid date in YYYY-MM-DD format.',
            validate: (val) => {
              const trimmed = String(val || '').trim();
              if (!isValidDateString(trimmed)) {
                return 'Please enter a valid date in YYYY-MM-DD format.';
              }
              if (trimmed > today) {
                return 'Date cannot be in the future.';
              }
              return true;
            },
          })}
        />
        {errors.date && (
          <p id="reading-date-error" role="alert" className="mt-1.5 text-xs font-medium text-error">
            {errors.date.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="reading-slot" className="label-text">
          Time slot
        </label>
        <select
          id="reading-slot"
          aria-invalid={errors.slot ? 'true' : 'false'}
          aria-describedby={errors.slot ? 'reading-slot-error' : undefined}
          className={`input-field ${errors.slot ? 'input-field-error' : ''}`}
          {...register('slot', {
            required: 'Please select a reading time slot.',
          })}
        >
          <option value="">Select a time slot</option>
          {SLOT_OPTIONS.map((option) => {
            const isOccupied = occupiedSet.has(option.value);
            return (
              <option key={option.value} value={option.value} disabled={isOccupied}>
                {option.label}
                {isOccupied ? ' (already recorded)' : ''}
              </option>
            );
          })}
        </select>
        {errors.slot && (
          <p id="reading-slot-error" role="alert" className="mt-1.5 text-xs font-medium text-error">
            {errors.slot.message}
          </p>
        )}
        {selectedSlot && occupiedSet.has(selectedSlot) && (
          <p className="mt-1.5 text-xs text-text-secondary">
            This slot already has a reading for the selected date.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="reading-value" className="label-text">
          Glucose value (mg/dL)
        </label>
        <input
          id="reading-value"
          type="text"
          inputMode="numeric"
          placeholder="e.g. 115"
          aria-invalid={errors.value ? 'true' : 'false'}
          aria-describedby={errors.value ? 'reading-value-error' : 'reading-value-hint'}
          className={`input-field ${errors.value ? 'input-field-error' : ''}`}
          {...register('value', {
            validate: (raw) => {
              const trimmed = String(raw ?? '').trim();
              if (trimmed === '') {
                return 'Please enter a glucose value.';
              }
              if (!/^-?\d+$/.test(trimmed)) {
                return `Value must be between ${MIN_GLUCOSE} and ${MAX_GLUCOSE} mg/dl.`;
              }
              const parsed = Number(trimmed);
              if (!Number.isSafeInteger(parsed) || parsed < MIN_GLUCOSE || parsed > MAX_GLUCOSE) {
                return `Value must be between ${MIN_GLUCOSE} and ${MAX_GLUCOSE} mg/dl.`;
              }
              return true;
            },
          })}
        />
        {errors.value ? (
          <p id="reading-value-error" role="alert" className="mt-1.5 text-xs font-medium text-error">
            {errors.value.message}
          </p>
        ) : (
          <p id="reading-value-hint" className="mt-1.5 text-xs text-text-secondary">
            Enter a whole number between {MIN_GLUCOSE} and {MAX_GLUCOSE} mg/dL.
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          {submitLabel || (isEditing ? 'Save changes' : 'Save reading')}
        </Button>
      </div>
    </form>
  );
}
