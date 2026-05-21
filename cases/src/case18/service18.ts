import { Request, Response, NextFunction } from "express";


class Service18B {

    public async methodB(req: Request, res: Response, next: NextFunction) {
        next();
    }

    public async methodBs(req: Request, res: Response, next: NextFunction) {
        next();
    }
}

export const service18b = new Service18B();


class Service18A {

    public async methodA1(req: Request, res: Response, next: NextFunction) {
        next();
    }
    public async methodA2(req: Request, res: Response, next: NextFunction) {
        next();
    }
}
export const service18a = new Service18A();
