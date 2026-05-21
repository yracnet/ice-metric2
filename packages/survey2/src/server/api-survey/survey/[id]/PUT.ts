import { Answer, EditLink, Participant, sequelize } from "../../../db";
import type { AnswerCreateInput } from "../../../db";
import type { ApiFunction } from "../../../types";
import { validateRequestWithSchema } from "../../../shared/zodMiddleware";
import { requiredQuestionIds, surveyIdParamsSchema, surveyUpdateSchema, type ValidatedSurveyUpdatePayload } from "./PUT.schema";
import type { SurveyIdParams } from "./id.schema";
import { ulid } from "ulid";

const validateSurveyUpdate = validateRequestWithSchema(
    {
        params: surveyIdParamsSchema,
        body: surveyUpdateSchema,
    },
    "validatedSurveyUpdate",
    { statusCode: 400 },
);

const updateSurveyById: ApiFunction = async (_req, res) => {
    const validated = res.locals.validatedSurveyUpdate as {
        params: SurveyIdParams;
        body: ValidatedSurveyUpdatePayload;
    } | undefined;
    if (!validated) {
        res.status(500).json({ error: "No validated update payload found" });
        return;
    }

    const participantId = validated.params.id;
    const payload = validated.body;

    try {
        const participant = await Participant.findByPk(participantId);
        if (!participant) {
            res.status(404).json({ error: "Participant not found" });
            return;
        }

        let editLinkToken: string | null = null;
        if (payload.token) {
            const link = await EditLink.findByPk(payload.token);
            if (!link || link.usedAt || link.participantId !== participantId) {
                res.status(404).json({ error: "Edit token is invalid or already used" });
                return;
            }
            editLinkToken = link.token;
        }

        const answerDocs: AnswerCreateInput[] = payload.entries.map(([questionId, answer]) => ({
            id: ulid(),
            participantId,
            questionId,
            answer,
        }));

        const existingAnswers = await Answer.findAll({ where: { participantId } });
        const preservedAnswers = existingAnswers
            .filter((item) => !requiredQuestionIds.includes(item.questionId))
            .map((item) => ({
                id: item.id || ulid(),
                participantId,
                questionId: item.questionId,
                answer: item.answer,
            }));

        const participantUpdate: Record<string, string> = {
            ...(payload.deviceCode ? { deviceCode: payload.deviceCode } : {}),
            ...(payload.participantName ? { name: payload.participantName } : {}),
        };

        await sequelize.transaction(async (tx) => {
            await Answer.destroy({ where: { participantId }, transaction: tx });
            if (preservedAnswers.length + answerDocs.length > 0) {
                await Answer.bulkCreate([...preservedAnswers, ...answerDocs], { transaction: tx });
            }

            if (Object.keys(participantUpdate).length > 0) {
                await Participant.update(participantUpdate, {
                    where: { id: participantId },
                    transaction: tx,
                });
            }

            if (editLinkToken) {
                await EditLink.update(
                    { usedAt: new Date().toISOString() },
                    { where: { token: editLinkToken }, transaction: tx },
                );
            }
        });

        res.status(200).json({
            participantId,
            participantName: payload.participantName || participant.name || participantId,
            updatedAnswers: answerDocs.length,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update survey";
        res.status(500).json({ error: message });
    }
};

export default [validateSurveyUpdate, updateSurveyById];
