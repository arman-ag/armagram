import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { errors } from '../../common/errors';
import { getLogger } from '../../common/logger';
import { env } from '../../config';
import { login, logout, refresh, register, getMe, TokenPair } from './auth.service';

const logger = getLogger('auth-controller');

export const registerHandler = asyncHandler(async (req, res) => {
  const result = await register({
    email: req.body.email,
    name: req.body.name,
    password: req.body.password
  });
  return res.status(201).json({ user: result.user, accessToken: result.accessToken, refreshToken: result.refreshToken });
});

export const loginHandler = asyncHandler(async (req, res) => {
  const tokens = await login({ email: req.body.email, password: req.body.password });
  return res.status(200).json({
    user: tokens.user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken
  });
});

export const refreshHandler = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body as { refreshToken?: string };
  if (!refreshToken) {
    throw errors.unauthorized('Refresh token is required');
  }
  const tokens = await refresh(refreshToken);
  return res.status(200).json(tokens);
});

export const logoutHandler = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body as { refreshToken?: string };
  if (req.user) {
    if (refreshToken) {
      await logout(req.user.id, refreshToken);
    } else {
      // revoke every refresh token of the user (best effort full logout)
      const { prisma } = await import('../../config/prisma');
      await prisma.refreshToken.updateMany({
        where: { userId: req.user.id, revokedAt: null },
        data: { revokedAt: new Date() }
      });
    }
  }
  return res.status(200).json({ success: true });
});

export const meHandler = asyncHandler(async (req, res) => {
  const user = await getMe(req.user!.id);
  return res.status(200).json({ user });
});
