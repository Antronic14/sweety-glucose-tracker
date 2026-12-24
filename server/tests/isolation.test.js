import './setupEnv.js';
import { disconnectPrisma } from '../src/config/prisma.js';
import { createAuthenticatedAgent, getOffsetDate, resetDatabase } from './helpers.js';

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await disconnectPrisma();
});

describe('User Data Isolation (IDOR protection)', () => {
  test('prevents User A from accessing, modifying, deleting, or aggregating User B data', async () => {
    const userA = await createAuthenticatedAgent({ email: 'usera@example.com' });
    const userB = await createAuthenticatedAgent({ email: 'userb@example.com' });
    const today = getOffsetDate(0);

    // User B adds readings
    const bReadingRes = await userB.agent.post('/api/v1/readings').send({
      date: today,
      slot: 'MORNING_FASTING',
      value: 250,
    });
    const bReadingId = bReadingRes.body.data.id;

    // User A attempts to spoof userId during creation (must be ignored)
    const aReadingRes = await userA.agent.post('/api/v1/readings').send({
      date: today,
      slot: 'MORNING_FASTING',
      value: 100,
      userId: userB.user.id,
    });
    expect(aReadingRes.status).toBe(201);

    // User A cannot view User B's reading
    const getB = await userA.agent.get(`/api/v1/readings/${bReadingId}`);
    expect(getB.status).toBe(404);

    // User A cannot update User B's reading
    const patchB = await userA.agent.patch(`/api/v1/readings/${bReadingId}`).send({ value: 80 });
    expect(patchB.status).toBe(404);

    // User A cannot delete User B's reading
    const deleteB = await userA.agent.delete(`/api/v1/readings/${bReadingId}`);
    expect(deleteB.status).toBe(404);

    // User A's list contains only User A's reading
    const listA = await userA.agent.get('/api/v1/readings');
    expect(listA.status).toBe(200);
    expect(listA.body.data).toHaveLength(1);
    expect(listA.body.data[0].value).toBe(100);

    // User A's daily report excludes User B's reading
    const reportA = await userA.agent.get(`/api/v1/reports/daily?date=${today}`);
    expect(reportA.status).toBe(200);
    expect(reportA.body.data.count).toBe(1);
    expect(reportA.body.data.highest).toBe(100);
    expect(reportA.body.data.lowest).toBe(100);
    expect(reportA.body.data.average).toBe(100);

    // User B's reading is untouched
    const getBByB = await userB.agent.get(`/api/v1/readings/${bReadingId}`);
    expect(getBByB.status).toBe(200);
    expect(getBByB.body.data.value).toBe(250);
  });
});
