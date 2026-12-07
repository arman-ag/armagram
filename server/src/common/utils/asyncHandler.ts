import { RequestHandler } from 'express';

/**
 * Wraps an async Express middleware / controller so that rejected promises are
 * forwarded to the Express error handling chain.
 */
export const asyncHandler =
  (fn: (req: any, res: any, next: (err?: unknown) => void) => Promise<unknown> | void): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
