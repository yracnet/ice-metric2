import { Router } from "express";
import { Request, Response } from "express";

const infoHandler = (req: Request, res: Response) => {
    res.json({ app: "case20", version: 1 });
};

export const doConfig = (router: Router) => {
    router.get("/api/info", infoHandler);
};
