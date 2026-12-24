import './setupEnv.js';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import app from '../src/app.js';
import { prisma, disconnectPrisma } from '../src/config/prisma.js';
import { AUTH_COOKIE_NAME } from '../src/config/constants.js';
import { env } from '../src/config/env.js';
import { resetDatabase } from './helpers.js';

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await disconnectPrisma();
});

describe('Authentication API', () => {
  test('registers a new user, normalizes email, hashes password, sets HttpOnly cookie', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: '  Aarav Sharma  ',
      email: '  Aarav.Sharma@Example.COM  ',
      password: 'StrongPassword@123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.name).toBe('Aarav Sharma');
    expect(res.body.data.user.email).toBe('aarav.sharma@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const setCookie = res.headers['set-cookie'];
    expect(setCookie).toBeDefined();
    expect(setCookie.join(';')).toMatch(/HttpOnly/i);
    expect(setCookie.join(';')).toContain(`${AUTH_COOKIE_NAME}=`);

    const dbUser = await prisma.user.findUnique({
      where: { email: 'aarav.sharma@example.com' },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser.passwordHash).not.toBe('StrongPassword@123');
    const matches = await bcrypt.compare('StrongPassword@123', dbUser.passwordHash);
    expect(matches).toBe(true);
  });

  test('rejects duplicate email registration (case-insensitive)', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'First User',
      email: 'duplicate@example.com',
      password: 'Password@123',
    });

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Second User',
      email: '  DUPLICATE@EXAMPLE.COM ',
      password: 'Password@456',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  test('rejects invalid registration input', async () => {
    const emptyName = await request(app).post('/api/v1/auth/register').send({
      name: '   ',
      email: 'valid@example.com',
      password: 'Password@123',
    });
    expect(emptyName.status).toBe(400);

    const invalidEmail = await request(app).post('/api/v1/auth/register').send({
      name: 'User',
      email: 'not-an-email',
      password: 'Password@123',
    });
    expect(invalidEmail.status).toBe(400);

    const shortPass = await request(app).post('/api/v1/auth/register').send({
      name: 'User',
      email: 'short@example.com',
      password: 'short',
    });
    expect(shortPass.status).toBe(400);

    const tooLongPass = await request(app).post('/api/v1/auth/register').send({
      name: 'User',
      email: 'long@example.com',
      password: 'a'.repeat(73),
    });
    expect(tooLongPass.status).toBe(400);
  });

  test('logs in with valid credentials and rejects wrong password with generic message', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Login Tester',
      email: 'login@example.com',
      password: 'ValidPassword@123',
    });

    const okRes = await request(app).post('/api/v1/auth/login').send({
      email: 'LOGIN@example.com',
      password: 'ValidPassword@123',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.user.passwordHash).toBeUndefined();
    expect(okRes.headers['set-cookie']).toBeDefined();

    const wrongPassRes = await request(app).post('/api/v1/auth/login').send({
      email: 'login@example.com',
      password: 'WrongPassword@123',
    });
    expect(wrongPassRes.status).toBe(401);
    expect(wrongPassRes.body.message).toBe('Invalid email or password.');

    const missingEmailRes = await request(app).post('/api/v1/auth/login').send({
      email: 'unknown@example.com',
      password: 'WrongPassword@123',
    });
    expect(missingEmailRes.status).toBe(401);
    expect(missingEmailRes.body.message).toBe('Invalid email or password.');
  });

  test('logs out and clears cookie', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send({
      name: 'Logout User',
      email: 'logout@example.com',
      password: 'Password@123',
    });

    const meBefore = await agent.get('/api/v1/auth/me');
    expect(meBefore.status).toBe(200);

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const meAfter = await agent.get('/api/v1/auth/me');
    expect(meAfter.status).toBe(401);
  });

  test('rejects unauthenticated requests to protected endpoints', async () => {
    const endpoints = [
      '/api/v1/auth/me',
      '/api/v1/readings',
      '/api/v1/reports/daily',
      '/api/v1/reports/month-to-date',
      '/api/v1/reports/monthly',
    ];

    for (const url of endpoints) {
      const res = await request(app).get(url);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    }
  });

  test('rejects invalid and expired JWT tokens', async () => {
    const invalidRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', `${AUTH_COOKIE_NAME}=not-a-valid-jwt`);
    expect(invalidRes.status).toBe(401);

    const expiredToken = jwt.sign({ sub: '11111111-1111-1111-1111-111111111111' }, env.JWT_SECRET, {
      expiresIn: -10,
    });
    const expiredRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', `${AUTH_COOKIE_NAME}=${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.code).toBe('TOKEN_EXPIRED');
  });

  test('rejects state-changing cross-origin requests via CSRF origin check', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil-attacker.example')
      .send({ email: 'a@b.com', password: 'password123' });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('CSRF_ORIGIN_REJECTED');
  });
});
