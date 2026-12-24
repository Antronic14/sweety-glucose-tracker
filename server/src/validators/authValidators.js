import { z } from 'zod';
import {
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_LENGTH,
} from '../config/constants.js';

const normalizeEmail = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : value);

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required.' })
    .trim()
    .min(1, 'Name is required.')
    .max(MAX_NAME_LENGTH, `Name must be at most ${MAX_NAME_LENGTH} characters.`),
  email: z
    .preprocess(
      normalizeEmail,
      z
        .string({ required_error: 'Email address is required.' })
        .min(1, 'Email address is required.')
        .max(MAX_EMAIL_LENGTH, `Email address must be at most ${MAX_EMAIL_LENGTH} characters.`)
        .email('Please enter a valid email address.')
    ),
  password: z
    .string({ required_error: 'Password is required.' })
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
    .refine(
      (val) => Buffer.byteLength(val, 'utf8') <= MAX_PASSWORD_BYTES,
      `Password must not exceed ${MAX_PASSWORD_BYTES} bytes.`
    ),
});

export const loginSchema = z.object({
  email: z.preprocess(
    normalizeEmail,
    z
      .string({ required_error: 'Email address is required.' })
      .min(1, 'Email address is required.')
      .email('Please enter a valid email address.')
  ),
  password: z
    .string({ required_error: 'Password is required.' })
    .min(1, 'Password is required.')
    .refine(
      (val) => Buffer.byteLength(val, 'utf8') <= MAX_PASSWORD_BYTES,
      'Invalid email or password.'
    ),
});
