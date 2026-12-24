import { env } from '../config/env.js';
import * as authService from '../services/auth.service.js';

export const getAuthCookieOptions = () => ({
  httpOnly: true,
  sameSite: env.isProduction ? 'none' : 'lax',
  secure: env.isProduction,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
});

export const register = async (req, res, next) => {
  try {
    const result = await authService.registerUser(req.validatedBody);
    res.cookie(env.authCookieName, result.token, getAuthCookieOptions());
    res.status(201).json({ success: true, data: { user: result.user } });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await authService.loginUser(req.validatedBody);
    res.cookie(env.authCookieName, result.token, getAuthCookieOptions());
    res.status(200).json({ success: true, data: { user: result.user } });
  } catch (error) {
    next(error);
  }
};

export const logout = (_req, res) => {
  const { maxAge: _maxAge, ...clearOpts } = getAuthCookieOptions();
  res.clearCookie(env.authCookieName, clearOpts);
  res.status(200).json({ success: true, message: 'Logged out successfully.' });
};

export const getMe = async (req, res, next) => {
  try {
    const user = await authService.getUserProfile(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};
