import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env, hasAuthConfig } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { requireDb } from '../utils/requireDb.js';

const SALT_ROUNDS = 12;

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  educationLevel: true,
  createdAt: true,
};

const signAccessToken = (user) => {
  if (!hasAuthConfig()) {
    throw new ApiError(
      503,
      'Authentication is not configured. Set JWT_SECRET (at least 16 characters) in backend/.env.',
    );
  }

  return jwt.sign({ sub: user.id, email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

export const registerUser = async ({ name, email, password, educationLevel }) => {
  const prisma = requireDb();

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      educationLevel,
    },
    select: USER_PUBLIC_SELECT,
  });

  const token = signAccessToken(user);
  return { user, token };
};

export const loginUser = async ({ email, password }) => {
  const prisma = requireDb();

  const account = await prisma.user.findUnique({
    where: { email },
    select: {
      ...USER_PUBLIC_SELECT,
      password: true,
    },
  });

  if (!account) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const passwordValid = await bcrypt.compare(password, account.password);
  if (!passwordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const { password: _password, ...user } = account;
  const token = signAccessToken(user);
  return { user, token };
};

export const getUserProfile = async (userId) => {
  const prisma = requireDb();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: USER_PUBLIC_SELECT,
  });

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return user;
};
