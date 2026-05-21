import { Request, Response, NextFunction } from "express";
import { orchestratorService } from "./orchestrator.service";
import type { PromptType } from "./orchestrator.service";

type AnyError = Error & { code?: string };

const hasCode = (err: unknown): err is { code: string } =>
  typeof err === "object" && err !== null && "code" in err;

const logger = {
  info: (...args: unknown[]) => console.log(...args),
  error: (...args: unknown[]) => console.error(...args),
};

class OrchestratorController {
  public getResult(req: Request, res: Response, next: NextFunction) {
    try {
      res.status(200).send("Here's the result.");
    } catch (error) {
      next(error);
    }
  }

  public getResultFromExecuter(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const message = orchestratorService.getMessageFromFileGenerator();
      res.status(200).json({ message });
    } catch (error) {
      next(error);
    }
  }
  async getPrompts(req: Request, res: Response) {
    try {
      const { type } = req.body as {
        type: PromptType[];
      };
      const data = await orchestratorService.getPrompts(type);
      return res.status(200).json(data);
    } catch (err: any) {
      logger.error(
        {
          message: err?.message,
          stack: err?.stack,
        },
        "[get-prompts] error"
      );
      return res.status(500).json({ message: "Internal Server Error" });
    }
  }
  public async createPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        company_name: companyName,
        company_tags: tags,
        username = "system",
        optional_prompts: optionalPrompts = [],
        regenerate = false,
        orphans = false,
      } = req.body as {
        company_name: string;
        company_tags: string[];
        username: string;
        optional_prompts?: string[];
        regenerate?: boolean;
        orphans?: boolean;
      };
      logger.info(
        { companyName, username, optionalPrompts, regenerate },
        "Orchestrating new company creation"
      );

      const result = await orchestratorService.requestPlan(
        companyName,
        tags,
        optionalPrompts,
        regenerate,
        username,
        orphans
      );
      res.status(202).json(result);
    } catch (err) {
      logger.error({ err }, "[request-plan] error");
      return res.status(500).json({ message: "Internal error" });
      next(err);
    }
  }
  public async regeneratePlanPrompt(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { username, plan_prompt_id: planPromptId } = req.body as {
        username: string;
        plan_prompt_id: string;
      };
      logger.info({ planPromptId }, "Orchestrating regenerate plan prompt");
      const result = await orchestratorService.regeneratePlanPrompt(
        planPromptId,
        username
      );
      res.status(202).json(result);
    } catch (err) {
      next(err);
    }
  }
  public async getPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const search = (req.query.search as string | undefined) ?? undefined;
      const limit =
        req.query.limit != null ? Number(req.query.limit) : undefined;
      const last_document =
        (req.query.last_document as string | undefined) ?? undefined;

      const result = await orchestratorService.getPlans({
        search,
        limit,
        last_document,
      });
      res.status(200).json(result.plans);
    } catch (err) {
      logger.error({ err }, "[get-plans] error");
      return res.status(500).json({ message: "Internal error" });
      next(err);
    }
  }

  public async getPlanVersions(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const search = (req.query.search as string | undefined) ?? undefined;
      const limit =
        req.query.limit != null ? Number(req.query.limit) : undefined;
      const last_document =
        (req.query.last_document as string | undefined) ?? undefined;

      const result = await orchestratorService.getPlanVersions({
        search,
        limit,
        last_document,
      });
      res.status(200).json(result);
    } catch (err) {
      logger.error({ err }, "[get-plan-versions] error");
      return res.status(500).json({ message: "Internal error" });
      next(err);
    }
  }
  public async getPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { plan_id, plan_version_id } = req.query as {
        plan_id: string;
        plan_version_id?: string;
      };
      const versionOrNull = plan_version_id ?? null;

      const result = await orchestratorService.getPlan(plan_id, versionOrNull);
      return res.status(200).json(result);
    } catch (err: unknown) {
      logger.error({ err }, "[get-plan] error");
      if (hasCode(err) && err.code == "not-found") {
        const e = err as AnyError;
        const plan_id = req.query.plan_id as string;
        return res
          .status(404)
          .json({ id: plan_id, message: e.message ?? "Not found" });
      }
      return next(err);
    }
  }

  public async deletePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const { plan_id, plan_version_id } = req.params as {
        plan_id: string;
        plan_version_id?: string;
      };
      await orchestratorService.deletePlan(plan_id, plan_version_id ?? "latest");
      console.log("OK!!!!");
      return res.status(204).send();
    } catch (err: unknown) {
      logger.error({ err }, "[get-plan] error");
      if (hasCode(err) && err.code == "not-found") {
        const e = err as AnyError;
        const plan_id = req.query.plan_id as string;
        return res
          .status(404)
          .json({ id: plan_id, message: e.message ?? "Not found" });
      }
      return next(err);
    }
  }

  public async getPlanStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { plan_id, plan_version_id } = req.query as {
        plan_id: string;
        plan_version_id?: string;
      };
      if (!plan_id) {
        throw new Error("Plan is required");
      }
      const result = await orchestratorService.getPlanStatus(
        plan_id,
        plan_version_id
      );
      res.status(200).json(result);
    } catch (err: unknown) {
      if (hasCode(err) && err.code == "not-found") {
        const e = err as AnyError;
        return res.status(200).json({
          id: req.query.plan_id as string,
          status: "NOT-FOUND",
          message: e.message ?? "Not found",
        });
      }
      logger.error({ err }, "[get-plan-status] error");
      return res.status(500).json({ message: "Internal error" });
      next(err);
    }
  }
  public async reprocessOrphanPlans(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const result = await orchestratorService.reprocessOrphans();
      res.status(200).json({ success: true, result });
    } catch (err) {
      logger.error({ err }, "[reprocess-orphans] error");
      return res.status(500).json({ message: "Internal error" });
    }
  }

  public async getSimilarCompanies(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { company_name } = req.query as {
        company_name: string;
      };
      const result = await orchestratorService.getSimilarCompanies(
        company_name
      );
      res.status(200).json({
        success: true,
        result,
      });
    } catch (err) {
      logger.error({ err }, "[reprocess-orphans] error");
      return res.status(500).json({ message: "Internal error" });
    }
  }
}

export const orchestratorController = new OrchestratorController();
