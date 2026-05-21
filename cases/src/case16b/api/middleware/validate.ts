import { Request, Response, NextFunction } from 'express';
import { ZodObject, ZodError } from 'zod';

export const validate =
  (schema: ZodObject<any>) =>
    async (req: Request, res: Response, next: NextFunction) => {
      return next();
    };
