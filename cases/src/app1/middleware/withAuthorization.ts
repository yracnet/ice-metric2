import { NextFunction, Request, Response } from "express";

export const withAuthorization = (roles: string[]) =>
    (req: Request, res: Response, next: NextFunction) => {
        res.locals.roles = roles;
        next();
    };
