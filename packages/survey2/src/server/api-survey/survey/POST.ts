import {
    Answer,
    Participant,
    sequelize,
} from "../../db";
import type { AnswerCreateInput, ParticipantCreateInput } from "../../db";
import type { ApiFunction } from "../../types";
import { ulid } from "ulid";
import { validateBodyWithSchema } from "../../shared/zodMiddleware";
import { surveySubmissionSchema, type ValidatedSurveyPayload } from "./POST.schema";

const validateSurvey = validateBodyWithSchema(
    surveySubmissionSchema,
    "validatedSurvey",
    { statusCode: 400 },
);

const nextDefaultParticipantName = async () => {
    const rows = await Participant.findAll({
        attributes: ["name"],
        raw: true,
    });

    const max = rows.reduce((acc, row) => {
        const name = String(row.name ?? "").trim().toUpperCase();
        const match = /^DEV(\d+)$/.exec(name);
        if (!match) return acc;
        return Math.max(acc, Number(match[1]));
    }, 0);

    return `DEV${String(max + 1).padStart(3, "0")}`;
};

const saveSurvey: ApiFunction = async (_req, res) => {
    const validated = res.locals.validatedSurvey as ValidatedSurveyPayload | undefined;
    if (!validated) {
        res.status(500).json({ error: "No validated survey payload found" });
        return;
    }

    try {
        const participantId = ulid();
        const createdAt = new Date().toISOString();
        const generatedName = await nextDefaultParticipantName();
        const participantDoc: ParticipantCreateInput = {
            id: participantId,
            createdAt,
            deviceCode: validated.deviceCode,
            name: validated.participantName || generatedName,
        };

        const answerDocs: AnswerCreateInput[] = validated.entries.map(([questionId, answer]) => ({
            id: ulid(),
            participantId,
            questionId,
            answer,
        }));

        await sequelize.transaction(async (tx) => {
            await Participant.create(participantDoc, { transaction: tx });
            if (answerDocs.length > 0) {
                await Answer.bulkCreate(answerDocs, { transaction: tx });
            }
        });

        res.status(201).json({
            participantId,
            participantName: participantDoc.name,
            savedAnswers: answerDocs.length,
            createdAt,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "No se pudo guardar la encuesta";
        res.status(500).json({ error: message });
    }
};

export default [validateSurvey, saveSurvey];