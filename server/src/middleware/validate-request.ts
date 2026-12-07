import { Request, Response, NextFunction } from 'express';
import { ZodType } from 'zod';

/**
 * Validates req[source] (body | query | params) against the provided Zod schema.
 * On success the parsed (and coerced) value replaces the original value.
 */
export const validate =
  (schema: ZodType<unknown>, source: 'body' | 'query' | 'params' = 'body') =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: result.error.flatten().fieldErrors
        }
      });
    }
    req.validated = result.data;
    req[source] = result.data as Request[typeof source];
    return next();
  };
