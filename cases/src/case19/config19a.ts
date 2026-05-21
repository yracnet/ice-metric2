import { Router } from "express";
import { Request, Response } from "express";

export const config2Setting = (req: Request, res: Response) => {
    res.json({ case: 2 });
};

export const doConfig2 = (router: Router) => {
    router.get("/api/", config2Setting);

}