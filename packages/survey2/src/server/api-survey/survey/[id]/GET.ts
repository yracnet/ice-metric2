import { Answer, Participant } from "../../../db";
import type { ApiFunction } from "../../../types";
import { validateRequestWithSchema } from "../../../shared/zodMiddleware";
import { surveyIdParamsSchema, type SurveyIdParams } from "./id.schema";

const validateSurveyIdParams = validateRequestWithSchema(
    { params: surveyIdParamsSchema },
    "validatedSurveyIdParams",
    { statusCode: 400 },
);

const getSurveyById: ApiFunction = async (_req, res) => {
    const validated = res.locals.validatedSurveyIdParams as { params: SurveyIdParams } | undefined;
    if (!validated) {
        res.status(500).json({ error: "No validated params found" });
        return;
    }

    const participantId = validated.params.id;

    try {
        const [participant, answers] = await Promise.all([
            Participant.findByPk(participantId, { raw: true }),
            Answer.findAll({ where: { participantId }, raw: true }),
        ]);

        if (!participant) {
            res.status(404).json({ error: "Participant not found" });
            return;
        }

        res.status(200).json({ participant, answers });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to load survey";
        res.status(500).json({ error: message });
    }
};

export default [validateSurveyIdParams, getSurveyById];