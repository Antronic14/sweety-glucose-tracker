import { z } from 'zod';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_GLUCOSE,
  MAX_PAGE_LIMIT,
  MIN_GLUCOSE,
  READING_SLOTS,
} from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { getTodayInTimezone, isFutureDate, isValidDateString } from '../utils/dateUtils.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateReadingId(id) {
  if (typeof id !== 'string' || !UUID_REGEX.test(id)) {
    throw new AppError('Invalid reading identifier.', 400, 'INVALID_ID');
  }
  return id;
}

export function validateGlucoseValue(rawValue) {
  if (rawValue === undefined || rawValue === null) {
    throw new AppError('Please enter a glucose value.', 400, 'VALUE_REQUIRED');
  }

  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (trimmed === '') {
      throw new AppError('Please enter a glucose value.', 400, 'VALUE_REQUIRED');
    }
    if (!/^-?\d+$/.test(trimmed)) {
      throw new AppError(
        `Value must be between ${MIN_GLUCOSE} and ${MAX_GLUCOSE} mg/dl.`,
        400,
        'INVALID_GLUCOSE_VALUE'
      );
    }
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed) || parsed < MIN_GLUCOSE || parsed > MAX_GLUCOSE) {
      throw new AppError(
        `Value must be between ${MIN_GLUCOSE} and ${MAX_GLUCOSE} mg/dl.`,
        400,
        'INVALID_GLUCOSE_VALUE'
      );
    }
    return parsed;
  }

  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
      throw new AppError(
        `Value must be between ${MIN_GLUCOSE} and ${MAX_GLUCOSE} mg/dl.`,
        400,
        'INVALID_GLUCOSE_VALUE'
      );
    }
    if (rawValue < MIN_GLUCOSE || rawValue > MAX_GLUCOSE) {
      throw new AppError(
        `Value must be between ${MIN_GLUCOSE} and ${MAX_GLUCOSE} mg/dl.`,
        400,
        'INVALID_GLUCOSE_VALUE'
      );
    }
    return rawValue;
  }

  throw new AppError(
    `Value must be between ${MIN_GLUCOSE} and ${MAX_GLUCOSE} mg/dl.`,
    400,
    'INVALID_GLUCOSE_VALUE'
  );
}

export function validateDateField(rawDate, { disallowFuture = true, fieldName = 'date' } = {}) {
  if (typeof rawDate !== 'string' || rawDate.trim() === '') {
    throw new AppError(`Please provide a valid ${fieldName}.`, 400, 'INVALID_DATE');
  }
  const dateStr = rawDate.trim();
  if (!isValidDateString(dateStr)) {
    throw new AppError(
      'Please enter a valid date in YYYY-MM-DD format.',
      400,
      'INVALID_DATE'
    );
  }
  if (disallowFuture && isFutureDate(dateStr)) {
    throw new AppError('Date cannot be in the future.', 400, 'FUTURE_DATE');
  }
  return dateStr;
}

export function validateSlotField(rawSlot) {
  if (typeof rawSlot !== 'string' || rawSlot.trim() === '') {
    throw new AppError('Please select a reading time slot.', 400, 'SLOT_REQUIRED');
  }
  const slot = rawSlot.trim();
  if (!READING_SLOTS.includes(slot)) {
    throw new AppError('Please select a valid reading time slot.', 400, 'INVALID_SLOT');
  }
  return slot;
}

export function validateCreateReading(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Invalid request body.', 400, 'VALIDATION_ERROR');
  }
  const date = validateDateField(body.date, { disallowFuture: true, fieldName: 'date' });
  const slot = validateSlotField(body.slot);
  const value = validateGlucoseValue(body.value);
  return { date, slot, value };
}

export function validateUpdateReading(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Invalid request body.', 400, 'VALIDATION_ERROR');
  }

  const update = {};
  if (Object.prototype.hasOwnProperty.call(body, 'date')) {
    update.date = validateDateField(body.date, { disallowFuture: true, fieldName: 'date' });
  }
  if (Object.prototype.hasOwnProperty.call(body, 'slot')) {
    update.slot = validateSlotField(body.slot);
  }
  if (Object.prototype.hasOwnProperty.call(body, 'value')) {
    update.value = validateGlucoseValue(body.value);
  }

  if (Object.keys(update).length === 0) {
    throw new AppError(
      'Please provide at least one field to update (date, slot, or value).',
      400,
      'VALIDATION_ERROR'
    );
  }

  return update;
}

const positiveIntQuery = (defaultValue, maxValue) =>
  z.preprocess(
    (val) => (val === undefined || val === '' ? defaultValue : val),
    z.coerce
      .number()
      .int('Pagination parameters must be whole numbers.')
      .min(1, 'Pagination parameters must be at least 1.')
      .max(maxValue, `Maximum allowed value is ${maxValue}.`)
  );

export function validateListReadingsQuery(query) {
  const result = {};

  if (query.date !== undefined && query.date !== '') {
    result.date = validateDateField(String(query.date), {
      disallowFuture: false,
      fieldName: 'date',
    });
  }

  if (query.startDate !== undefined && query.startDate !== '') {
    result.startDate = validateDateField(String(query.startDate), {
      disallowFuture: false,
      fieldName: 'startDate',
    });
  }

  if (query.endDate !== undefined && query.endDate !== '') {
    result.endDate = validateDateField(String(query.endDate), {
      disallowFuture: false,
      fieldName: 'endDate',
    });
  }

  if (result.startDate && result.endDate && result.startDate > result.endDate) {
    throw new AppError(
      'Start date cannot be after end date.',
      400,
      'INVALID_DATE_RANGE'
    );
  }

  if (query.slot !== undefined && query.slot !== '') {
    result.slot = validateSlotField(String(query.slot));
  }

  const paginationSchema = z.object({
    page: positiveIntQuery(1, 100000),
    limit: positiveIntQuery(DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT),
  });

  const parsedPagination = paginationSchema.safeParse({
    page: query.page,
    limit: query.limit,
  });

  if (!parsedPagination.success) {
    throw new AppError(
      parsedPagination.error.issues[0]?.message || 'Invalid pagination parameters.',
      400,
      'INVALID_PAGINATION'
    );
  }

  result.page = parsedPagination.data.page;
  result.limit = parsedPagination.data.limit;
  return result;
}

export function validateReportDateQuery(query) {
  if (query.date === undefined || query.date === '') {
    return getTodayInTimezone();
  }
  return validateDateField(String(query.date), { disallowFuture: false, fieldName: 'date' });
}

export function validateTrendsQuery(query) {
  const date = validateReportDateQuery(query);
  const range =
    query.range === undefined || query.range === '' ? 'month-to-date' : String(query.range);

  if (!['month-to-date', 'monthly', 'daily'].includes(range)) {
    throw new AppError(
      'Invalid trends range. Allowed values: daily, month-to-date, monthly.',
      400,
      'INVALID_RANGE'
    );
  }

  return { date, range };
}
