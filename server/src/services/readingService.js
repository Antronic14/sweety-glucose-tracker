import { prisma } from '../config/prisma.js';
import { MAX_DAILY_READINGS, SLOT_LABELS } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import {
  dateStringToDbDate,
  dbDateToDateString,
  getDuplicateSlotMessage,
} from '../utils/dateUtils.js';

export function serializeReading(record) {
  return {
    id: record.id,
    date: dbDateToDateString(record.date),
    slot: record.slot,
    slotLabel: SLOT_LABELS[record.slot],
    value: record.value,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

async function resolveUniqueConflictError(userId, dbDate, slot, excludeReadingId = undefined) {
  const countWhere = {
    userId,
    date: dbDate,
    ...(excludeReadingId ? { id: { not: excludeReadingId } } : {}),
  };
  const count = await prisma.reading.count({ where: countWhere });
  if (count >= MAX_DAILY_READINGS) {
    return new AppError(
      `You can add only ${MAX_DAILY_READINGS} readings per day.`,
      409,
      'DAILY_LIMIT_REACHED'
    );
  }
  return new AppError(
    getDuplicateSlotMessage(SLOT_LABELS[slot]),
    409,
    'DUPLICATE_SLOT'
  );
}

export async function createReading(userId, { date, slot, value }) {
  const dbDate = dateStringToDbDate(date);

  // Validation precedence:
  // 1. Check daily maximum first (4 readings per day).
  // 2. Then check duplicate slot for the date.
  const existingCount = await prisma.reading.count({
    where: { userId, date: dbDate },
  });

  if (existingCount >= MAX_DAILY_READINGS) {
    throw new AppError(
      `You can add only ${MAX_DAILY_READINGS} readings per day.`,
      409,
      'DAILY_LIMIT_REACHED'
    );
  }

  const existingSlot = await prisma.reading.findUnique({
    where: {
      userId_date_slot: {
        userId,
        date: dbDate,
        slot,
      },
    },
    select: { id: true },
  });

  if (existingSlot) {
    throw new AppError(
      getDuplicateSlotMessage(SLOT_LABELS[slot]),
      409,
      'DUPLICATE_SLOT'
    );
  }

  try {
    const reading = await prisma.reading.create({
      data: {
        userId,
        date: dbDate,
        slot,
        value,
      },
    });
    return serializeReading(reading);
  } catch (err) {
    if (err.code === 'P2002') {
      throw await resolveUniqueConflictError(userId, dbDate, slot);
    }
    throw err;
  }
}

export async function listReadings(userId, query) {
  const where = { userId };

  if (query.date) {
    where.date = dateStringToDbDate(query.date);
  } else if (query.startDate || query.endDate) {
    where.date = {};
    if (query.startDate) {
      where.date.gte = dateStringToDbDate(query.startDate);
    }
    if (query.endDate) {
      where.date.lte = dateStringToDbDate(query.endDate);
    }
  }

  if (query.slot) {
    where.slot = query.slot;
  }

  const skip = (query.page - 1) * query.limit;

  const [total, records] = await Promise.all([
    prisma.reading.count({ where }),
    prisma.reading.findMany({
      where,
      orderBy: [{ date: 'desc' }, { slot: 'asc' }],
      skip,
      take: query.limit,
    }),
  ]);

  return {
    data: records.map(serializeReading),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getReadingById(userId, id) {
  const record = await prisma.reading.findFirst({
    where: { id, userId },
  });

  if (!record) {
    throw new AppError('Reading not found.', 404, 'READING_NOT_FOUND');
  }

  return serializeReading(record);
}

export async function updateReading(userId, id, update) {
  const existing = await prisma.reading.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new AppError('Reading not found.', 404, 'READING_NOT_FOUND');
  }

  const currentDateStr = dbDateToDateString(existing.date);
  const targetDateStr = update.date ?? currentDateStr;
  const targetSlot = update.slot ?? existing.slot;
  const targetDbDate = dateStringToDbDate(targetDateStr);
  const dateChanged = targetDateStr !== currentDateStr;
  const slotChanged = targetSlot !== existing.slot;

  if (dateChanged) {
    const otherCountOnTargetDate = await prisma.reading.count({
      where: {
        userId,
        date: targetDbDate,
        id: { not: id },
      },
    });
    if (otherCountOnTargetDate >= MAX_DAILY_READINGS) {
      throw new AppError(
        `You can add only ${MAX_DAILY_READINGS} readings per day.`,
        409,
        'DAILY_LIMIT_REACHED'
      );
    }
  }

  if (dateChanged || slotChanged) {
    const conflicting = await prisma.reading.findFirst({
      where: {
        userId,
        date: targetDbDate,
        slot: targetSlot,
        id: { not: id },
      },
      select: { id: true },
    });

    if (conflicting) {
      throw new AppError(
        getDuplicateSlotMessage(SLOT_LABELS[targetSlot]),
        409,
        'DUPLICATE_SLOT'
      );
    }
  }

  try {
    const updated = await prisma.reading.update({
      where: { id },
      data: {
        date: targetDbDate,
        slot: targetSlot,
        value: update.value ?? existing.value,
      },
    });
    return serializeReading(updated);
  } catch (err) {
    if (err.code === 'P2002') {
      throw await resolveUniqueConflictError(userId, targetDbDate, targetSlot, id);
    }
    throw err;
  }
}

export async function deleteReading(userId, id) {
  const result = await prisma.reading.deleteMany({
    where: { id, userId },
  });

  if (result.count === 0) {
    throw new AppError('Reading not found.', 404, 'READING_NOT_FOUND');
  }

  return { id };
}
