import { Request, Response } from "express";
const f1 = () => { }

export class Service19a {
    logMiddleware2(req: Request, res: Response) {
        f1();
        res.json("1");
    }
}

export const service19a = new Service19a();