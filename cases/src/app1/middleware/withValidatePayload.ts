import { NextFunction, Request, Response } from "express";

export const withValidatePayload = (schema: { query?: object; body?: object }) =>
    (req: Request, res: Response, next: NextFunction) => {
        res.locals.schema = schema;
        next();
    };
