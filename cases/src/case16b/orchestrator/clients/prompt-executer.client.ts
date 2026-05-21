class PromptExecuterClient {
  async requestPlan(
    companyName: string,
    tags: string[],
    optionalPrompts: string[],
    regenerate: boolean,
    username: string,
    orphans: boolean
  ) {
    return {
      id: "plan_hardcoded_001",
      status: regenerate ? "REGENERATED" : "PROCESSING",
      company_name: companyName,
      tags,
      optional_prompts: optionalPrompts,
      username,
      orphans,
    };
  }

  async regeneratePlanPrompt(planPromptId: string, username: string) {
    return {
      id: planPromptId,
      status: "PROCESSING",
      regenerated_by: username,
    };
  }

  async getPrompts(type: string[]) {
    return [
      {
        prompt_id: "prompt_default_001",
        prompt_title: "Hardcoded Prompt",
        prompt_type: type?.[0] ?? "DEFAULT",
      },
    ];
  }

  async getPlans(params: any) {
    return {
      plans: [
        {
          client_name: "Hardcoded Client",
          plan_id: "plan_hardcoded_001",
          plan_version_id: "version_hardcoded_001",
          updated_at: "2026-03-08 00:00:00",
          updated_by: "system",
        },
      ],
      cursor: params?.last_document ?? null,
    };
  }

  async getPlanVersions(params: any) {
    return {
      versions: [
        {
          plan_id: "plan_hardcoded_001",
          plan_version_id: "version_hardcoded_001",
          created_by: "system",
        },
      ],
      cursor: params?.last_document ?? null,
    };
  }

  async getPlan(plan_id: string, plan_version_id?: string | null) {
    return {
      metadata: {
        id: plan_id,
        plan_version_id: plan_version_id ?? "version_hardcoded_001",
        status: "COMPLETED",
      },
      prompts_executed: [],
    };
  }

  async deletePlan(plan_id: string, plan_version_id: string) {
    return {
      deleted: true,
      plan_id,
      plan_version_id,
    };
  }

  async getPlanStatus(plan_id: string, plan_version_id?: string | null) {
    return {
      id: plan_id,
      plan_version_id: plan_version_id ?? "version_hardcoded_001",
      status: "COMPLETED",
    };
  }

  async reprocessOrphans() {
    return {
      reprocessingCount: 0,
      plans: [],
    };
  }

  // async hasOrphans(minutes: number = 120) {
  //   return {
  //     minutes,
  //     has_orphans: false,
  //   };
  // }

  async getSimilarCompanies(company_name: string) {
    return [
      {
        company_name,
        company_search_tags: ["hardcoded", "demo"],
      },
      {
        company_name: `${company_name} Labs`,
        company_search_tags: ["hardcoded", "demo", "labs"],
      },
    ];
  }
}

export const promptExecuterClient = new PromptExecuterClient();
