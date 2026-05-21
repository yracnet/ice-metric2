import { fileGeneratorClient } from "./clients/file-generator.client";
import { promptExecuterClient } from "./clients/prompt-executer.client";

export type PromptType = "DEFAULT" | "OPTIONAL" | "CUSTOM" | "SUMMARY";

class OrchestratorService {
  public getMessageFromFileGenerator(): string {
    return fileGeneratorClient.getGenerationMessage();
  }

  async requestPlan(
    companyName: string,
    tags: string[],
    optionalPrompts: string[],
    regenerate: boolean,
    username: string,
    orphans: boolean
  ) {
    return promptExecuterClient.requestPlan(
      companyName,
      tags,
      optionalPrompts,
      regenerate,
      username,
      orphans
    );
  }

  async regeneratePlanPrompt(planPromptId: string, username: string) {
    return promptExecuterClient.regeneratePlanPrompt(planPromptId, username);
  }

  async getPrompts(type: PromptType[]) {
    return promptExecuterClient.getPrompts(type);
  }

  async getPlans(params: {
    search?: string;
    limit?: number;
    last_document?: string;
  }) {
    return promptExecuterClient.getPlans(params);
  }

  async getPlanVersions(params: {
    search?: string;
    limit?: number;
    last_document?: string;
  }) {
    return promptExecuterClient.getPlanVersions(params);
  }

  async getPlan(plan_id: string, plan_version_id: string | null = null) {
    return promptExecuterClient.getPlan(plan_id, plan_version_id);
  }

  async deletePlan(plan_id: string, plan_version_id: string) {
    return promptExecuterClient.deletePlan(plan_id, plan_version_id);
  }

  async getPlanStatus(plan_id: string, plan_version_id: string | null = null) {
    return promptExecuterClient.getPlanStatus(plan_id, plan_version_id);
  }
  async reprocessOrphans() {
    return promptExecuterClient.reprocessOrphans();
  }
  // async hasOrphans(minutes: number = 60) {
  //   return promptExecuterClient.hasOrphans(minutes);
  // }
  async getSimilarCompanies(company_name: string) {
    return promptExecuterClient.getSimilarCompanies(company_name);
  }
}

export const orchestratorService = new OrchestratorService();
