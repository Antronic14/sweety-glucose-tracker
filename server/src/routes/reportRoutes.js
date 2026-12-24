import { Router } from 'express';
import { daily, monthly, monthToDate, trends } from '../controllers/reportController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/daily', daily);
router.get('/month-to-date', monthToDate);
router.get('/monthly', monthly);
router.get('/trends', trends);

export default router;
