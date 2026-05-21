import { Request, Response } from 'express';
import { runHealthCheck } from './health.service';

export const healthCheck = async (req: Request, res: Response) => {
  try {
    const result = await runHealthCheck();
    res.status(200).json(result);
  } catch (error) {
    console.error("Firestore init failed:", error);
    res.status(500).json({ status: 'FIRESTORE ERROR' });
  }
};