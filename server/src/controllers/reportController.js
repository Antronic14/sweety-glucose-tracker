import {
  getDailyReport,
  getMonthlyReport,
  getMonthToDateReport,
  getTrendsReport,
} from '../services/reportService.js';
import {
  validateReportDateQuery,
  validateTrendsQuery,
} from '../validators/readingValidators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const daily = asyncHandler(async (req, res) => {
  const dateStr = validateReportDateQuery(req.query);
  const report = await getDailyReport(req.userId, dateStr);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const monthToDate = asyncHandler(async (req, res) => {
  const dateStr = validateReportDateQuery(req.query);
  const report = await getMonthToDateReport(req.userId, dateStr);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const monthly = asyncHandler(async (req, res) => {
  const dateStr = validateReportDateQuery(req.query);
  const report = await getMonthlyReport(req.userId, dateStr);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const trends = asyncHandler(async (req, res) => {
  const { date, range } = validateTrendsQuery(req.query);
  const report = await getTrendsReport(req.userId, date, range);

  res.status(200).json({
    success: true,
    data: report,
  });
});
