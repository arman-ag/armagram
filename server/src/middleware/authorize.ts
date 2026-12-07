import { NextFunction, Request, Response } from 'express';
import { Role } from '../common/types';
import { errors } from '../common/errors';

export const authorize =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(errors.unauthorized());
    }
    if (!roles.includes(req.user.role)) {
      return next(errors.forbidden('Insufficient permissions'));
    }
    return next();
  };

export type AdminAuthorize = ReturnType<typeof authorize>;
