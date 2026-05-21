import { randomUUID } from "node:crypto";
import { EditLink, Participant } from "../../../../db";
import type { EditLinkCreateInput } from "../../../../db";
import type { ApiFunction } from "../../../../types";
import { validateRequestWithSchema } from "../../../../shared/zodMiddleware";
import { surveyIdParamsSchema, type SurveyIdParams } from "../id.schema";

const validateSurveyIdParams = validateRequestWithSchema(
    { params: surveyIdParamsSchema },
    "validatedSurveyIdParams",
    { statusCode: 400 },
);

const createSurveyEditToken: ApiFunction = async (_req, res) => {
    const validated = res.locals.validatedSurveyIdParams as { params: SurveyIdParams } | undefined;
    if (!validated) {
        res.status(500).json({ error: "No validated params found" });
        return;
    }

    const participantId = validated.params.id;

    try {
        const participant = await Participant.findByPk(participantId);
        if (!participant) {
            res.status(404).json({ error: "Participant not found" });
            return;
        }

        const token = randomUUID().replace(/-/g, "");
        const link: EditLinkCreateInput = {
            token,
            participantId,
            createdAt: new Date().toISOString(),
        };

        await EditLink.create(link);
        res.status(201).json({ editToken: token, participantId });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create edit token";
        res.status(500).json({ error: message });
    }
};

export default [validateSurveyIdParams, createSurveyEditToken];
