import { hash as argonHash, verify as argonVerify, argon2id } from 'argon2';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/prisma';
import { env, JWT_ACCESS_TTL_SECONDS, JWT_REFRESH_TTL_SECONDS, DEFAULT_MAX_HISTORY_SIZE } from '../../config';
import { errors } from '../../common/errors';
import { sha256, randomToken } from '../../common/utils/crypto';
import { AuthUser, PublicUser } from '../../common/types';
import { AccessTokenPayload } from '../../middleware/authenticate';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: number;
  user?: PublicUser;
}

const ACCESS_TOKEN_TTL_SECONDS = JWT_ACCESS_TTL_SECONDS;
const REFRESH_TOKEN_TTL_SECONDS = JWT_REFRESH_TTL_SECONDS;

export const toPublicUser = (user: {
  id: string;
  email: string;
  name: string | null;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}): PublicUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role as AuthUser['role'],
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString()
});

export const issueTokens = async (userId: string): Promise<TokenPair> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw errors.unauthorized('User no longer exists');
  }
  const accessToken = jwt.sign(
    { sub: user.id, email: user.email, role: user.role } satisfies AccessTokenPayload,
    env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL_SECONDS }
  );
  const refreshToken = randomToken(64);
  const tokenHash = sha256(refreshToken);
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000)
    }
  });
  return { accessToken, refreshToken, accessExpiresIn: ACCESS_TOKEN_TTL_SECONDS };
};

export const register = async (input: {
  email: string;
  name?: string;
  password: string;
}): Promise<{ user: PublicUser } & TokenPair> => {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw errors.conflict('Email is already registered');
  }
  const passwordHash = await argonHash(input.password, {
    type: argon2id,
    timeCost: 2,
    memoryCost: 19456,
    parallelism: 1
  });
  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      role: 'USER'
    }
  });
  await prisma.aIUserLimit.create({
    data: {
      userId: user.id,
      dailyTokenLimit: 50_000,
      monthlyTokenLimit: 1_500_000,
      maxMessageLength: 4_000,
      maxHistorySize: DEFAULT_MAX_HISTORY_SIZE,
      maxOutputTokens: 4_096,
      concurrentRequests: 3
    }
  });
  const tokens = await issueTokens(user.id);
  return { user: toPublicUser(user), ...tokens };
};

export const login = async (input: { email: string; password: string }): Promise<TokenPair> => {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw errors.unauthorized('Invalid credentials');
  }
  const valid = await argonVerify(user.passwordHash, input.password);
  if (!valid) {
    throw errors.unauthorized('Invalid credentials');
  }
  const tokens = await issueTokens(user.id);
  const publicUser = toPublicUser(user);
  return { ...tokens, user: publicUser } as TokenPair & { user: PublicUser };
};

export const refresh = async (refreshToken: string): Promise<TokenPair> => {
  const tokenHash = sha256(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
    throw errors.unauthorized('Invalid refresh token');
  }
  const user = await prisma.user.findUnique({ where: { id: stored.userId } });
  if (!user) {
    throw errors.unauthorized('Invalid refresh token');
  }
  await prisma.refreshToken.update({
    where: { tokenHash },
    data: { revokedAt: new Date() }
  });
  const tokens = await issueTokens(user.id);
  return tokens;
};

export const logout = async (userId: string, refreshToken: string): Promise<void> => {
  const tokenHash = sha256(refreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, userId },
    data: { revokedAt: new Date() }
  });
};

export const getMe = async (userId: string): Promise<PublicUser> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw errors.unauthorized('User no longer exists');
  }
  return toPublicUser(user);
};
