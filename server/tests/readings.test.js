import './setupEnv.js';
import { prisma, disconnectPrisma } from '../src/config/prisma.js';
import { createAuthenticatedAgent, getOffsetDate, resetDatabase } from './helpers.js';

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await disconnectPrisma();
});

describe('Readings CRUD and Validation API', () => {
  test('creates a valid reading and accepts boundary values 40 and 600', async () => {
    const { agent } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);

    const r1 = await agent.post('/api/v1/readings').send({
      date: today,
      slot: 'MORNING_FASTING',
      value: 40,
    });
    expect(r1.status).toBe(201);
    expect(r1.body.success).toBe(true);
    expect(r1.body.data.value).toBe(40);
    expect(r1.body.data.slotLabel).toBe('Morning (fasting)');
    expect(r1.body.data.date).toBe(today);

    const r2 = await agent.post('/api/v1/readings').send({
      date: today,
      slot: 'AFTER_BREAKFAST',
      value: 600,
    });
    expect(r2.status).toBe(201);
    expect(r2.body.data.value).toBe(600);
  });

  test('validates required glucose value', async () => {
    const { agent } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);

    for (const badVal of [undefined, null, '', '   ']) {
      const res = await agent.post('/api/v1/readings').send({
        date: today,
        slot: 'MORNING_FASTING',
        value: badVal,
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Please enter a glucose value.');
    }
  });

  test('rejects out-of-range, negative, decimal, and non-numeric glucose values', async () => {
    const { agent } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);

    const invalidValues = [39, 601, -100, 0, 120.5, '120.5', '120.0', 'abc', true, {}];

    for (const val of invalidValues) {
      const res = await agent.post('/api/v1/readings').send({
        date: today,
        slot: 'MORNING_FASTING',
        value: val,
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
      expect(res.body.code).toBe('INVALID_GLUCOSE_VALUE');
    }
  });

  test('rejects invalid time slot, future date, and invalid calendar date', async () => {
    const { agent } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);
    const tomorrow = getOffsetDate(1);

    const badSlot = await agent.post('/api/v1/readings').send({
      date: today,
      slot: 'MIDNIGHT_SNACK',
      value: 110,
    });
    expect(badSlot.status).toBe(400);

    const futureDate = await agent.post('/api/v1/readings').send({
      date: tomorrow,
      slot: 'MORNING_FASTING',
      value: 110,
    });
    expect(futureDate.status).toBe(400);
    expect(futureDate.body.message).toBe('Date cannot be in the future.');

    const invalidCalendar = await agent.post('/api/v1/readings').send({
      date: '2026-02-30',
      slot: 'MORNING_FASTING',
      value: 110,
    });
    expect(invalidCalendar.status).toBe(400);
  });

  test('enforces duplicate slot error with human-readable slot label', async () => {
    const { agent } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);

    const first = await agent.post('/api/v1/readings').send({
      date: today,
      slot: 'AFTER_LUNCH',
      value: 135,
    });
    expect(first.status).toBe(201);

    const dup = await agent.post('/api/v1/readings').send({
      date: today,
      slot: 'AFTER_LUNCH',
      value: 140,
    });
    expect(dup.status).toBe(409);
    expect(dup.body.message).toBe('You already have an After lunch reading for this date.');
    expect(dup.body.code).toBe('DUPLICATE_SLOT');
  });

  test('enforces maximum four readings per day with correct precedence', async () => {
    const { agent } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);

    const slots = [
      ['MORNING_FASTING', 95],
      ['AFTER_BREAKFAST', 130],
      ['AFTER_LUNCH', 142],
      ['AFTER_DINNER', 128],
    ];

    for (const [slot, value] of slots) {
      const res = await agent.post('/api/v1/readings').send({ date: today, slot, value });
      expect(res.status).toBe(201);
    }

    const fifth = await agent.post('/api/v1/readings').send({
      date: today,
      slot: 'AFTER_LUNCH',
      value: 150,
    });
    expect(fifth.status).toBe(409);
    expect(fifth.body.message).toBe('You can add only 4 readings per day.');
    expect(fifth.body.code).toBe('DAILY_LIMIT_REACHED');
  });

  test('handles editing: same slot succeeds, occupied slot fails, moving to full day fails', async () => {
    const { agent } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);
    const yesterday = getOffsetDate(-1);

    const r1 = await agent.post('/api/v1/readings').send({
      date: today,
      slot: 'MORNING_FASTING',
      value: 98,
    });
    await agent.post('/api/v1/readings').send({
      date: today,
      slot: 'AFTER_BREAKFAST',
      value: 135,
    });

    // Updating without changing slot/date succeeds
    const editSame = await agent.patch(`/api/v1/readings/${r1.body.data.id}`).send({
      date: today,
      slot: 'MORNING_FASTING',
      value: 102,
    });
    expect(editSame.status).toBe(200);
    expect(editSame.body.data.value).toBe(102);

    // Updating to occupied slot fails
    const editConflict = await agent.patch(`/api/v1/readings/${r1.body.data.id}`).send({
      slot: 'AFTER_BREAKFAST',
    });
    expect(editConflict.status).toBe(409);
    expect(editConflict.body.code).toBe('DUPLICATE_SLOT');

    // Fill yesterday with 4 readings
    for (const slot of ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']) {
      await agent.post('/api/v1/readings').send({ date: yesterday, slot, value: 120 });
    }

    // Moving today's reading to full yesterday fails with daily limit
    const moveToFullDay = await agent.patch(`/api/v1/readings/${r1.body.data.id}`).send({
      date: yesterday,
      slot: 'MORNING_FASTING',
    });
    expect(moveToFullDay.status).toBe(409);
    expect(moveToFullDay.body.code).toBe('DAILY_LIMIT_REACHED');
  });

  test('deletes a reading successfully', async () => {
    const { agent } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);

    const created = await agent.post('/api/v1/readings').send({
      date: today,
      slot: 'AFTER_DINNER',
      value: 118,
    });
    const id = created.body.data.id;

    const del = await agent.delete(`/api/v1/readings/${id}`);
    expect(del.status).toBe(200);

    const getAfter = await agent.get(`/api/v1/readings/${id}`);
    expect(getAfter.status).toBe(404);
  });

  test('prevents concurrent duplicate creation requests via database constraint', async () => {
    const { agent } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);

    const requests = Array.from({ length: 5 }, () =>
      agent.post('/api/v1/readings').send({
        date: today,
        slot: 'MORNING_FASTING',
        value: 105,
      })
    );

    const responses = await Promise.all(requests);
    const createdCount = responses.filter((r) => r.status === 201).length;
    const conflictCount = responses.filter((r) => r.status === 409).length;

    expect(createdCount).toBe(1);
    expect(conflictCount).toBe(4);
  });

  test('enforces glucose CHECK constraint directly at the PostgreSQL database level', async () => {
    const { user } = await createAuthenticatedAgent();
    const today = getOffsetDate(0);

    await expect(
      prisma.$executeRaw`
        INSERT INTO readings (id, user_id, date, slot, value, created_at, updated_at)
        VALUES (gen_random_uuid(), ${user.id}::uuid, ${today}::date, 'MORNING_FASTING', 25, NOW(), NOW())
      `
    ).rejects.toThrow();

    await expect(
      prisma.$executeRaw`
        INSERT INTO readings (id, user_id, date, slot, value, created_at, updated_at)
        VALUES (gen_random_uuid(), ${user.id}::uuid, ${today}::date, 'MORNING_FASTING', 750, NOW(), NOW())
      `
    ).rejects.toThrow();
  });

  test('supports server-side pagination, filtering, and deterministic sorting', async () => {
    const { agent } = await createAuthenticatedAgent();
    const d1 = getOffsetDate(-2);
    const d2 = getOffsetDate(-1);

    await agent.post('/api/v1/readings').send({ date: d1, slot: 'AFTER_DINNER', value: 120 });
    await agent.post('/api/v1/readings').send({ date: d1, slot: 'MORNING_FASTING', value: 90 });
    await agent.post('/api/v1/readings').send({ date: d2, slot: 'AFTER_LUNCH', value: 140 });
    await agent.post('/api/v1/readings').send({ date: d2, slot: 'MORNING_FASTING', value: 92 });
    await agent.post('/api/v1/readings').send({ date: d2, slot: 'AFTER_BREAKFAST', value: 132 });

    const page1 = await agent.get('/api/v1/readings?page=1&limit=3');
    expect(page1.status).toBe(200);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 3,
      total: 5,
      totalPages: 2,
    });
    // Newest date first, natural slot order inside same date
    expect(page1.body.data.map((r) => `${r.date}:${r.slot}`)).toEqual([
      `${d2}:MORNING_FASTING`,
      `${d2}:AFTER_BREAKFAST`,
      `${d2}:AFTER_LUNCH`,
    ]);

    const filtered = await agent.get(`/api/v1/readings?startDate=${d1}&endDate=${d2}&slot=MORNING_FASTING`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(2);
    expect(filtered.body.pagination.total).toBe(2);
  });
});
