import rawSurveySchema from "../../../../client/data/survey.json";
import { Answer, EditLink, Participant, sequelize } from "../../../db";
import type { AnswerCreateInput } from "../../../db";
import type { ApiFunction } from "../../../types";
import { ulid } from "ulid";

const surveySchema = rawSurveySchema as {
    sections?: Array<{ id?: string; visible?: boolean }>;
    questions?: Array<{ id?: string; visible?: boolean; sectionId?: string }>;
};

const VISIBLE_SECTION_IDS = new Set(
    (surveySchema.sections ?? [])
        .filter((item) => item.visible !== false)
        .map((item) => String(item.id ?? "").trim())
        .filter(Boolean),
);

const REQUIRED_QUESTION_IDS = (surveySchema.questions ?? [])
    .filter((item) => {
        const sectionId = String(item.sectionId ?? "").trim();
        if (!sectionId) return true;
        return VISIBLE_SECTION_IDS.has(sectionId);
    })
    .filter((item) => item.visible !== false)
    .map((item) => String(item.id ?? "").trim())
    .filter(Boolean);

const normalizeAnswer = (value: unknown) => {
    if (Array.isArray(value)) {
        const normalized = value.map((item) => String(item).trim()).filter(Boolean);
        return normalized.length > 0 ? JSON.stringify(normalized) : "";
    }

    return typeof value === "string" ? value.trim() : "";
};

const submitEdit: ApiFunction = async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const token = typeof body.token === "string" ? body.token.trim() : "";
    const participantName =
        typeof body.participantName === "string" ? body.participantName.trim() : "";
    const deviceCode =
        typeof body.deviceCode === "string" ? body.deviceCode.trim() : "";
    const rawAnswers = body.answers && typeof body.answers === "object" ? body.answers : {};

    if (!token) {
        res.status(400).json({ error: "token is required" });
        return;
    }

    const normalizedByQuestion = new Map(
        REQUIRED_QUESTION_IDS.map((questionId) => [
            questionId,
            normalizeAnswer((rawAnswers as Record<string, unknown>)[questionId]),
        ]),
    );
    const missingQuestionIds = REQUIRED_QUESTION_IDS.filter(
        (questionId) => (normalizedByQuestion.get(questionId) ?? "").length === 0,
    );

    if (missingQuestionIds.length > 0) {
        res.status(400).json({
            error: "Survey is incomplete. All questions are required.",
            missingQuestionIds,
        });
        return;
    }

    try {
        const editLink = await EditLink.findByPk(token);
        if (!editLink || editLink.usedAt) {
            res.status(404).json({ error: "Edit token is invalid or already used" });
            return;
        }

        const answerDocs: AnswerCreateInput[] = REQUIRED_QUESTION_IDS.map((questionId) => ({
            id: ulid(),
            participantId: editLink.participantId,
            questionId,
            answer: normalizedByQuestion.get(questionId) ?? "",
        }));

        const existingAnswers = await Answer.findAll({ where: { participantId: editLink.participantId } });
        const preservedAnswers = existingAnswers
            .filter((item) => !REQUIRED_QUESTION_IDS.includes(item.questionId))
            .map((item) => ({
                id: item.id || ulid(),
                participantId: editLink.participantId,
                questionId: item.questionId,
                answer: item.answer,
            }));

        const participantUpdate: Record<string, string> = {
            ...(deviceCode ? { deviceCode } : {}),
            ...(participantName ? { name: participantName } : {}),
        };

        await sequelize.transaction(async (tx) => {
            await Answer.destroy({ where: { participantId: editLink.participantId }, transaction: tx });
            if (preservedAnswers.length + answerDocs.length > 0) {
                await Answer.bulkCreate([...preservedAnswers, ...answerDocs], { transaction: tx });
            }

            if (Object.keys(participantUpdate).length > 0) {
                await Participant.update(participantUpdate, {
                    where: { id: editLink.participantId },
                    transaction: tx,
                });
            }

            await EditLink.update(
                { usedAt: new Date().toISOString() },
                { where: { token }, transaction: tx },
            );
        });

        res.status(200).json({
            participantId: editLink.participantId,
            updatedAnswers: answerDocs.length,
        });
    } catch (error) {
        const message =
            error instanceof Error ? error.message : "Failed to update survey";
        res.status(500).json({ error: message });
    }
};

export default submitEdit;
