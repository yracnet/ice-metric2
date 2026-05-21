import { Answer, Participant } from "../../db";
import type { ApiFunction } from "../../types";
import { transformAndRespondFromLocals } from "../../shared/zodMiddleware";
import { surveyResultSchema } from "./GET.schema";

const getSurvey: ApiFunction = async (_req, res, next) => {
    try {
        const [participants, answers] = await Promise.all([
            Participant.findAll({ raw: true, order: [["createdAt", "ASC"]] }),
            Answer.findAll({ raw: true }),
        ]);

        res.locals.surveyRows = {
            participants,
            answers,
        };
        next();
    } catch (error) {
        const message = error instanceof Error ? error.message : "No se pudo leer la encuesta";
        res.status(500).json({ error: message });
    }
};

const transformResult: ApiFunction = transformAndRespondFromLocals(
    surveyResultSchema,
    "surveyRows",
    { statusCode: 500, errorMessage: "Failed to transform survey result" },
);

export default [getSurvey, transformResult];
