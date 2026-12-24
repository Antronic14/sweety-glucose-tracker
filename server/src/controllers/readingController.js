import {
  createReading,
  deleteReading,
  getReadingById,
  listReadings,
  updateReading,
} from '../services/readingService.js';
import {
  validateCreateReading,
  validateListReadingsQuery,
  validateReadingId,
  validateUpdateReading,
} from '../validators/readingValidators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const create = asyncHandler(async (req, res) => {
  const input = validateCreateReading(req.body);
  const reading = await createReading(req.userId, input);

  res.status(201).json({
    success: true,
    message: 'Reading added successfully.',
    data: reading,
  });
});

export const list = asyncHandler(async (req, res) => {
  const query = validateListReadingsQuery(req.query);
  const result = await listReadings(req.userId, query);

  res.status(200).json({
    success: true,
    data: result.data,
    pagination: result.pagination,
  });
});

export const getById = asyncHandler(async (req, res) => {
  const id = validateReadingId(req.params.id);
  const reading = await getReadingById(req.userId, id);

  res.status(200).json({
    success: true,
    data: reading,
  });
});

export const update = asyncHandler(async (req, res) => {
  const id = validateReadingId(req.params.id);
  const input = validateUpdateReading(req.body);
  const reading = await updateReading(req.userId, id, input);

  res.status(200).json({
    success: true,
    message: 'Reading updated successfully.',
    data: reading,
  });
});

export const remove = asyncHandler(async (req, res) => {
  const id = validateReadingId(req.params.id);
  await deleteReading(req.userId, id);

  res.status(200).json({
    success: true,
    message: 'Reading deleted successfully.',
  });
});
