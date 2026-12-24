import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();

const DEMO_USER = {
  name: 'Demo Patient',
  email: 'demo@sweety.example',
  password: 'SweetyDemo@123',
};

const SLOTS = ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];

function getTodayInTimezone(timezone) {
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

function dateStringToDbDate(dateStr) {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

function formatParts(year, monthIndex, day) {
  return `${String(year).padStart(4, '0')}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Deterministic pseudo-random generator for reproducible demo data
function deterministicValue(seed, base, spread) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const fraction = x - Math.floor(x);
  return Math.round(base + fraction * spread);
}

function getSlotBaseAndSpread(slot) {
  switch (slot) {
    case 'MORNING_FASTING':
      return { base: 88, spread: 28 };
    case 'AFTER_BREAKFAST':
      return { base: 122, spread: 42 };
    case 'AFTER_LUNCH':
      return { base: 118, spread: 48 };
    case 'AFTER_DINNER':
      return { base: 114, spread: 44 };
    default:
      return { base: 110, spread: 30 };
  }
}

function buildSeedReadings(todayStr) {
  const [yearStr, monthStr, dayStr] = todayStr.split('-');
  const currentYear = Number(yearStr);
  const currentMonthIndex = Number(monthStr) - 1;
  const currentDay = Number(dayStr);

  const prevMonthYear = currentMonthIndex === 0 ? currentYear - 1 : currentYear;
  const prevMonthIndex = currentMonthIndex === 0 ? 11 : currentMonthIndex - 1;
  const prevMonthLastDay = new Date(Date.UTC(currentYear, currentMonthIndex, 0)).getUTCDate();

  const readings = [];
  let counter = 1;

  // Previous calendar month: cover most days, intentionally leave a few days sparse/empty
  for (let day = 1; day <= prevMonthLastDay; day += 1) {
    if (day === 6 || day === 14 || day === 23) {
      continue; // Days with no readings to demonstrate realistic gaps
    }
    const dateStr = formatParts(prevMonthYear, prevMonthIndex, day);
    const slotCount = day % 5 === 0 ? 2 : day % 3 === 0 ? 3 : 4;

    for (let i = 0; i < slotCount; i += 1) {
      const slot = SLOTS[i];
      const { base, spread } = getSlotBaseAndSpread(slot);
      readings.push({
        date: dateStringToDbDate(dateStr),
        slot,
        value: deterministicValue(counter, base, spread),
      });
      counter += 1;
    }
  }

  // Current month: from day 1 through today (never creates future readings)
  for (let day = 1; day <= currentDay; day += 1) {
    if (day !== currentDay && day % 7 === 0) {
      continue; // Realistic missed day
    }
    const dateStr = formatParts(currentYear, currentMonthIndex, day);

    let slotsForDay;
    if (day === currentDay) {
      // Leave 2 slots empty today so the dashboard shows active progress ("2 of 4 readings recorded")
      slotsForDay = ['MORNING_FASTING', 'AFTER_BREAKFAST'];
    } else if (day % 4 === 0) {
      slotsForDay = ['MORNING_FASTING', 'AFTER_LUNCH', 'AFTER_DINNER'];
    } else if (day % 3 === 0) {
      slotsForDay = ['MORNING_FASTING', 'AFTER_BREAKFAST'];
    } else {
      slotsForDay = SLOTS;
    }

    for (const slot of slotsForDay) {
      const { base, spread } = getSlotBaseAndSpread(slot);
      readings.push({
        date: dateStringToDbDate(dateStr),
        slot,
        value: deterministicValue(counter, base, spread),
      });
      counter += 1;
    }
  }

  return readings;
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    console.log('Skipping seed script in production environment.');
    return;
  }

  const timezone = process.env.APP_TIMEZONE || 'Asia/Kolkata';
  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 12);
  const todayStr = getTodayInTimezone(timezone);

  const passwordHash = await bcrypt.hash(DEMO_USER.password, saltRounds);

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: {
      name: DEMO_USER.name,
    },
    create: {
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  const readingData = buildSeedReadings(todayStr).map((item) => ({
    ...item,
    userId: user.id,
  }));

  const result = await prisma.reading.createMany({
    data: readingData,
    skipDuplicates: true,
  });

  const totalReadings = await prisma.reading.count({
    where: { userId: user.id },
  });

  console.log(`Seed complete for ${user.email} (timezone: ${timezone}, reference date: ${todayStr})`);
  console.log(`Inserted ${result.count} new readings; total demo readings: ${totalReadings}`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
