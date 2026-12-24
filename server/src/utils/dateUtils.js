import { env } from '../config/env.js';

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDateString(value) {
  if (typeof value !== 'string') {
    return false;
  }
  const match = DATE_REGEX.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

export function getTodayInTimezone(timezone = env.APP_TIMEZONE) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(new Date());
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function isFutureDate(dateStr, timezone = env.APP_TIMEZONE) {
  return dateStr > getTodayInTimezone(timezone);
}

export function dateStringToDbDate(dateStr) {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function dbDateToDateString(dateValue) {
  if (dateValue instanceof Date) {
    return dateValue.toISOString().slice(0, 10);
  }
  return String(dateValue).slice(0, 10);
}

export function formatDateParts(year, monthIndex, day) {
  const y = String(year).padStart(4, '0');
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthToDateRange(dateStr) {
  const match = DATE_REGEX.exec(dateStr);
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  return {
    startDate: formatDateParts(year, monthIndex, 1),
    endDate: dateStr,
  };
}

export function getPreviousCalendarMonthRange(dateStr) {
  const match = DATE_REGEX.exec(dateStr);
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;

  const prevMonthYear = monthIndex === 0 ? year - 1 : year;
  const prevMonthIndex = monthIndex === 0 ? 11 : monthIndex - 1;

  // Day 0 of the selected month gives the last calendar day of the previous month
  const lastDay = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();

  return {
    startDate: formatDateParts(prevMonthYear, prevMonthIndex, 1),
    endDate: formatDateParts(prevMonthYear, prevMonthIndex, lastDay),
  };
}

export function roundToOneDecimal(value) {
  if (value === null || value === undefined) {
    return null;
  }
  return Math.round((Number(value) + Number.EPSILON) * 10) / 10;
}

export function getDuplicateSlotMessage(slotLabel) {
  const startsWithVowel = /^[aeiou]/i.test(slotLabel);
  const article = startsWithVowel ? 'an' : 'a';
  return `You already have ${article} ${slotLabel} reading for this date.`;
}
