import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { getTodayInTimezone } from '../src/utils/dateUtils.js';

const ALLOWED_TEST_DATABASES = new Set(['sweety_test']);

export async function resetDatabase() {
  const dbUrl = process.env.DATABASE_URL || '';
  if (process.env.NODE_ENV !== 'test') {
    throw new Error(
      `Refusing to run destructive test reset when NODE_ENV is "${process.env.NODE_ENV}". Expected "test".`
    );
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(dbUrl);
  } catch {
    throw new Error('Refusing to run destructive test reset: DATABASE_URL is missing or invalid.');
  }

  if (parsedUrl.protocol !== 'postgresql:' && parsedUrl.protocol !== 'postgres:') {
    throw new Error(
      `Refusing to run destructive test reset: unsupported protocol "${parsedUrl.protocol}".`
    );
  }

  const dbName = decodeURIComponent(parsedUrl.pathname.replace(/^\/+/, '').split('/')[0] || '');
  if (!ALLOWED_TEST_DATABASES.has(dbName)) {
    throw new Error(
      `Refusing to run destructive test reset against database "${dbName}". Allowed test databases: ${Array.from(ALLOWED_TEST_DATABASES).join(', ')}.`
    );
  }

  await prisma.reading.deleteMany();
  await prisma.user.deleteMany();
}

export async function createAuthenticatedAgent(userOverrides = {}) {
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const userData = {
    name: userOverrides.name || 'Test Patient',
    email: userOverrides.email || `patient-${unique}@example.com`,
    password: userOverrides.password || 'SecurePass@123',
  };

  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/register').send(userData);

  if (res.status !== 201) {
    throw new Error(`Failed to register test user: ${res.status} ${JSON.stringify(res.body)}`);
  }

  return {
    agent,
    user: res.body.data.user,
    credentials: userData,
    cookie: res.headers['set-cookie'],
  };
}

export function getOffsetDate(daysOffset = 0) {
  const todayStr = getTodayInTimezone();
  const [y, m, d] = todayStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + daysOffset));
  return date.toISOString().slice(0, 10);
}

export async function seedReadingsForUser(userId, items) {
  const data = items.map((item) => ({
    userId,
    date: new Date(`${item.date}T00:00:00.000Z`),
    slot: item.slot,
    value: item.value,
  }));
  await prisma.reading.createMany({ data });
}
