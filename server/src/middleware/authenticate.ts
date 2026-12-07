import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { env, JWT_ACCESS_TTL_SECONDS } from '../config';
import { errors } from '../common/errors';
import { getLogger } from '../common/logger';
import { AuthUser } from '../common/types';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: string;
  jti?: string;
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw errors.unauthorized('Missing or malformed Authorization header');
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    if (!decoded.sub) {
      throw errors.unauthorized('Invalid token payload');
    }
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, email: true, name: true, role: true, createdAt: true, updatedAt: true }
    });
    if (!user) {
      throw errors.unauthorized('User no longer exists');
    }
    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as AuthUser['role']
    };
    next();
  } catch (error) {
    const logger = getLogger('auth');
    if (error instanceof jwt.TokenExpiredError) {
      return next(errors.tokenExpired('Access token expired'));
    }
    if (error instanceof jwt.JsonWebTokenError) {
      return next(errors.unauthorized('Invalid access token'));
    }
    return next(error);
  }
};
