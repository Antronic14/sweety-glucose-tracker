import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'sweety_test_jwt_secret_at_least_32_characters_long';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
process.env.BCRYPT_SALT_ROUNDS = process.env.BCRYPT_SALT_ROUNDS || '4';
process.env.APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
