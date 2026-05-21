import { Answer, EditLink, Participant } from "../../../db";
import type { ApiFunction } from "../../../types";

const parseStoredAnswer = (value: string) => {
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
            return parsed.map((item) => String(item));
        }
        return String(parsed);
    } catch {
        return value;
    }
};

const getEditSession: ApiFunction = async (req, res) => {
    const token =
        typeof req.query.token === "string" ? req.query.token.trim() : "";

    if (!token) {
        res.status(400).json({ error: "token is required" });
        return;
    }

    try {
        const editLink = await EditLink.findByPk(token);
        if (!editLink || editLink.usedAt) {
            res.status(404).json({ error: "Edit token is invalid or already used" });
            return;
        }

        const [participant, participantAnswers] = await Promise.all([
            Participant.findByPk(editLink.participantId),
            Answer.findAll({
                where: { participantId: editLink.participantId },
                attributes: ["questionId", "answer"],
            }),
        ]);

        if (!participant) {
            res.status(404).json({ error: "Participant not found" });
            return;
        }

        const answers = participantAnswers.reduce<Record<string, string | string[]>>(
            (acc, item) => {
                acc[item.questionId] = parseStoredAnswer(item.answer);
                return acc;
            },
            {},
        );

        res.status(200).json({
            participantId: participant.id,
            participantName: participant.name ?? "",
            answers,
        });
    } catch (error) {
        const message =
            error instanceof Error ? error.message : "Failed to load edit session";
        res.status(500).json({ error: message });
    }
};

export default getEditSession;
