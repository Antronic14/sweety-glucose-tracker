import './setupEnv.js';
import { disconnectPrisma } from '../src/config/prisma.js';
import {
  createAuthenticatedAgent,
  resetDatabase,
  seedReadingsForUser,
} from './helpers.js';

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await disconnectPrisma();
});

describe('Reports API', () => {
  test('calculates daily report accurately with slot order and 1-decimal average', async () => {
    const { agent, user } = await createAuthenticatedAgent();

    await seedReadingsForUser(user.id, [
      { date: '2026-10-15', slot: 'AFTER_DINNER', value: 150 },
      { date: '2026-10-15', slot: 'MORNING_FASTING', value: 100 },
      { date: '2026-10-15', slot: 'AFTER_LUNCH', value: 135 },
      { date: '2026-10-15', slot: 'AFTER_BREAKFAST', value: 121 },
      { date: '2026-10-14', slot: 'MORNING_FASTING', value: 299 },
    ]);

    const res = await agent.get('/api/v1/reports/daily?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      type: 'daily',
      selectedDate: '2026-10-15',
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      highest: 150,
      lowest: 100,
      average: 126.5,
      count: 4,
    });
    expect(res.body.data.readings.map((r) => r.slot)).toEqual([
      'MORNING_FASTING',
      'AFTER_BREAKFAST',
      'AFTER_LUNCH',
      'AFTER_DINNER',
    ]);
  });

  test('calculates month-to-date boundaries inclusively and excludes later dates', async () => {
    const { agent, user } = await createAuthenticatedAgent();

    await seedReadingsForUser(user.id, [
      { date: '2026-09-30', slot: 'MORNING_FASTING', value: 300 }, // excluded (previous month)
      { date: '2026-10-01', slot: 'MORNING_FASTING', value: 100 }, // included
      { date: '2026-10-10', slot: 'AFTER_LUNCH', value: 130 }, // included
      { date: '2026-10-15', slot: 'AFTER_DINNER', value: 160 }, // included
      { date: '2026-10-16', slot: 'MORNING_FASTING', value: 400 }, // excluded (after selectedDate)
    ]);

    const res = await agent.get('/api/v1/reports/month-to-date?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      type: 'month-to-date',
      selectedDate: '2026-10-15',
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      highest: 160,
      lowest: 100,
      average: 130,
      count: 3,
    });
  });

  test('calculates previous calendar month for monthly report', async () => {
    const { agent, user } = await createAuthenticatedAgent();

    await seedReadingsForUser(user.id, [
      { date: '2026-08-31', slot: 'AFTER_DINNER', value: 500 }, // excluded
      { date: '2026-09-01', slot: 'MORNING_FASTING', value: 90 }, // included
      { date: '2026-09-15', slot: 'AFTER_LUNCH', value: 140 }, // included
      { date: '2026-09-30', slot: 'AFTER_DINNER', value: 121 }, // included
      { date: '2026-10-01', slot: 'MORNING_FASTING', value: 450 }, // excluded (selected month)
    ]);

    const res = await agent.get('/api/v1/reports/monthly?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      type: 'monthly',
      selectedDate: '2026-10-15',
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      highest: 140,
      lowest: 90,
      average: 117,
      count: 3,
    });
  });

  test('handles January to December previous year transition', async () => {
    const { agent, user } = await createAuthenticatedAgent();

    await seedReadingsForUser(user.id, [
      { date: '2025-12-01', slot: 'MORNING_FASTING', value: 100 },
      { date: '2025-12-31', slot: 'AFTER_DINNER', value: 151 },
      { date: '2026-01-01', slot: 'MORNING_FASTING', value: 300 },
    ]);

    const res = await agent.get('/api/v1/reports/monthly?date=2026-01-15');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      type: 'monthly',
      selectedDate: '2026-01-15',
      startDate: '2025-12-01',
      endDate: '2025-12-31',
      highest: 151,
      lowest: 100,
      average: 125.5,
      count: 2,
    });
  });

  test('handles leap-year February (29 days) and non-leap February (28 days)', async () => {
    const { agent, user } = await createAuthenticatedAgent();

    await seedReadingsForUser(user.id, [
      { date: '2024-02-01', slot: 'MORNING_FASTING', value: 90 },
      { date: '2024-02-29', slot: 'AFTER_DINNER', value: 150 },
      { date: '2024-03-01', slot: 'MORNING_FASTING', value: 300 },
      { date: '2026-02-01', slot: 'MORNING_FASTING', value: 110 },
      { date: '2026-02-28', slot: 'AFTER_DINNER', value: 130 },
      { date: '2026-03-01', slot: 'MORNING_FASTING', value: 300 },
    ]);

    const leapRes = await agent.get('/api/v1/reports/monthly?date=2024-03-10');
    expect(leapRes.status).toBe(200);
    expect(leapRes.body.data.startDate).toBe('2024-02-01');
    expect(leapRes.body.data.endDate).toBe('2024-02-29');
    expect(leapRes.body.data.count).toBe(2);
    expect(leapRes.body.data.average).toBe(120);

    const nonLeapRes = await agent.get('/api/v1/reports/monthly?date=2026-03-10');
    expect(nonLeapRes.status).toBe(200);
    expect(nonLeapRes.body.data.startDate).toBe('2026-02-01');
    expect(nonLeapRes.body.data.endDate).toBe('2026-02-28');
    expect(nonLeapRes.body.data.count).toBe(2);
    expect(nonLeapRes.body.data.average).toBe(120);
  });

  test('returns null stats and count 0 for empty reports', async () => {
    const { agent } = await createAuthenticatedAgent();

    for (const path of [
      '/api/v1/reports/daily?date=2026-10-15',
      '/api/v1/reports/month-to-date?date=2026-10-15',
      '/api/v1/reports/monthly?date=2026-10-15',
    ]) {
      const res = await agent.get(path);
      expect(res.status).toBe(200);
      expect(res.body.data.count).toBe(0);
      expect(res.body.data.highest).toBeNull();
      expect(res.body.data.lowest).toBeNull();
      expect(res.body.data.average).toBeNull();
    }
  });

  test('aggregates over all records beyond default pagination size (20)', async () => {
    const { agent, user } = await createAuthenticatedAgent();

    const items = [];
    // Create 24 readings across 6 days in September 2026
    for (let day = 1; day <= 6; day += 1) {
      const dateStr = `2026-09-0${day}`;
      items.push({ date: dateStr, slot: 'MORNING_FASTING', value: 100 });
      items.push({ date: dateStr, slot: 'AFTER_BREAKFAST', value: 120 });
      items.push({ date: dateStr, slot: 'AFTER_LUNCH', value: 140 });
      items.push({ date: dateStr, slot: 'AFTER_DINNER', value: day === 6 ? 260 : 120 });
    }
    await seedReadingsForUser(user.id, items);

    const res = await agent.get('/api/v1/reports/monthly?date=2026-10-05');
    expect(res.status).toBe(200);
    expect(res.body.data.count).toBe(24);
    expect(res.body.data.highest).toBe(260);
    expect(res.body.data.lowest).toBe(100);
    // Sum = 5*(100+120+140+120) + (100+120+140+260) = 2400 + 620 = 3020; 3020/24 = 125.833... -> 125.8
    expect(res.body.data.average).toBe(125.8);
  });
});
