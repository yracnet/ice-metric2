import { z } from "zod";

export const surveyIdParamsSchema = z.object({
    id: z.string().trim().min(1, "id is required"),
});

export type SurveyIdParams = z.infer<typeof surveyIdParamsSchema>;
