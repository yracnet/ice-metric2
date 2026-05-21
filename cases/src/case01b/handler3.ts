import { NextFunction, Request, Response } from "express";
import { Service1 } from "./Service1";

const service1 = new Service1();

export const middleware3a = (req: Request, res: Response, next: NextFunction) => {
    next();
};

export const validate3a = (req: Request, res: Response, next: NextFunction) => {
    next();
};

export const logger3c = (req: Request, res: Response, next: NextFunction) => {
    next();
};

export const handler3a = (req: Request, res: Response) => {
    const data = service1.getData();
    res.json({ case: 1, ...data });
};


export default [middleware3a, handler3a]; 