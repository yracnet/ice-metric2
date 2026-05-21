import { NextFunction, Request, Response } from "express";
import { Service1 } from "./Service1";

const service1 = new Service1();

export const middleware2a = (req: Request, res: Response, next: NextFunction) => {
    next();
};

export const handler2a = (req: Request, res: Response) => {
    const data = service1.getData();
    res.json({ case: 1, ...data });
};


export default [middleware2a, handler2a]; 