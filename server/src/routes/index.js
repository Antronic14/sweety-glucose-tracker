import { Router } from 'express';
import authRoutes from './authRoutes.js';
import readingRoutes from './readingRoutes.js';
import reportRoutes from './reportRoutes.js';
import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTodayInTimezone } from '../utils/dateUtils.js';
import { env } from '../config/env.js';

const router = Router();

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        service: 'sweety-api',
        database: 'connected',
        timezone: env.APP_TIMEZONE,
        today: getTodayInTimezone(),
      },
    });
  })
);

router.use('/auth', authRoutes);
router.use('/readings', readingRoutes);
router.use('/reports', reportRoutes);

export default router;
