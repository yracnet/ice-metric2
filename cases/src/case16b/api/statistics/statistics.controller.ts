import { Request, Response, NextFunction } from "express";


class StatisticsController {

  public async getSummary(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    res.status(200).json({});
  }

  public async getPlans(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    res.status(200).json([]);
  }
}

export const statisticsController = new StatisticsController();
