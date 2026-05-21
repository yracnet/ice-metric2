import { Router } from "express";
import { Request, Response } from "express";

export const config1Setting = (req: Request, res: Response) => {
    res.json({ case: 2 });
};

export const doConfig1 = (router: Router) => {
    router.get("/api/", config1Setting);

}