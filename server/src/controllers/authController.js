import { registerSchema, loginSchema } from '../validators/authValidators.js';
import { getUserById, loginUser, registerUser } from '../services/authService.js';
import { clearAuthCookie, setAuthCookie } from '../utils/cookies.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const input = registerSchema.parse(req.body);
  const { user, token } = await registerUser(input);

  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body);
  const { user, token } = await loginUser(input);

  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: { user },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await getUserById(req.userId);

  res.status(200).json({
    success: true,
    data: { user },
  });
});
