import { prisma } from '../config/prisma.js';
import {
  dateStringToDbDate,
  getMonthToDateRange,
  getPreviousCalendarMonthRange,
  roundToOneDecimal,
} from '../utils/dateUtils.js';
import { serializeReading } from './readingService.js';

async function computeAggregates(userId, startDateStr, endDateStr) {
  const agg = await prisma.reading.aggregate({
    where: {
      userId,
      date: {
        gte: dateStringToDbDate(startDateStr),
        lte: dateStringToDbDate(endDateStr),
      },
    },
    _max: { value: true },
    _min: { value: true },
    _avg: { value: true },
    _count: { _all: true },
  });

  const count = agg._count._all;

  return {
    highest: count === 0 ? null : agg._max.value,
    lowest: count === 0 ? null : agg._min.value,
    average: count === 0 ? null : roundToOneDecimal(agg._avg.value),
    count,
  };
}

export async function getDailyReport(userId, dateStr) {
  const dbDate = dateStringToDbDate(dateStr);

  const [stats, records] = await Promise.all([
    computeAggregates(userId, dateStr, dateStr),
    prisma.reading.findMany({
      where: { userId, date: dbDate },
      orderBy: [{ slot: 'asc' }],
    }),
  ]);

  return {
    type: 'daily',
    selectedDate: dateStr,
    startDate: dateStr,
    endDate: dateStr,
    ...stats,
    readings: records.map(serializeReading),
  };
}

export async function getMonthToDateReport(userId, dateStr) {
  const { startDate, endDate } = getMonthToDateRange(dateStr);
  const stats = await computeAggregates(userId, startDate, endDate);

  return {
    type: 'month-to-date',
    selectedDate: dateStr,
    startDate,
    endDate,
    ...stats,
  };
}

export async function getMonthlyReport(userId, dateStr) {
  const { startDate, endDate } = getPreviousCalendarMonthRange(dateStr);
  const stats = await computeAggregates(userId, startDate, endDate);

  return {
    type: 'monthly',
    selectedDate: dateStr,
    startDate,
    endDate,
    ...stats,
  };
}

export async function getTrendsReport(userId, dateStr, range = 'month-to-date') {
  let startDate = dateStr;
  let endDate = dateStr;

  if (range === 'month-to-date') {
    ({ startDate, endDate } = getMonthToDateRange(dateStr));
  } else if (range === 'monthly') {
    ({ startDate, endDate } = getPreviousCalendarMonthRange(dateStr));
  }

  const records = await prisma.reading.findMany({
    where: {
      userId,
      date: {
        gte: dateStringToDbDate(startDate),
        lte: dateStringToDbDate(endDate),
      },
    },
    orderBy: [{ date: 'asc' }, { slot: 'asc' }],
  });

  return {
    type: 'trends',
    range,
    selectedDate: dateStr,
    startDate,
    endDate,
    count: records.length,
    points: records.map(serializeReading),
  };
}
