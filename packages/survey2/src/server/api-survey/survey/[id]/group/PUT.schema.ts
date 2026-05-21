import { z } from "zod";
import { surveyIdParamsSchema } from "../id.schema";

export { surveyIdParamsSchema };

export type ValidatedSurveyGroupUpdatePayload = {
    groupName: string;
    participantName: string;
};

export const surveyGroupUpdateSchema = z.object({
    groupName: z.string().trim().optional().default(""),
    participantName: z.string().trim().optional().default(""),
}).transform((data): ValidatedSurveyGroupUpdatePayload => ({
    groupName: data.groupName,
    participantName: data.participantName,
}));
