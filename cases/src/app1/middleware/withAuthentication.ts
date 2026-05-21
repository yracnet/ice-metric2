import { NextFunction, Request, Response } from "express";

export const withAuthentication = (scheme: string) =>
    (req: Request, res: Response, next: NextFunction) => {
        const token = req.headers["authorization"];
        if (!token) return res.status(401).json({ error: "Unauthorized" });
        res.locals.token = token;
        res.locals.scheme = scheme;
        next();
    };
