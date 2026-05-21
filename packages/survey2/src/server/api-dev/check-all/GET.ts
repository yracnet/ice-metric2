import { Answer, EditLink, Participant, sequelize } from "../../db";
import type { ApiFunction } from "../../types";

const toInt = (value: unknown, fallback: number, min: number, max: number) => {
    const raw = Array.isArray(value) ? value[0] : value;
    const parsed = Number.parseInt(String(raw ?? ""), 10);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
};

const delay = async (ms: number) => {
    if (ms <= 0) return;
    await new Promise((resolve) => setTimeout(resolve, ms));
};

const runCountsRound = async () => {
    const [participantsCount, answersCount, editLinksCount] = await Promise.all([
        Participant.count(),
        Answer.count(),
        EditLink.count(),
    ]);

    return {
        participantsCount,
        answersCount,
        editLinksCount,
        totalRows: participantsCount + answersCount + editLinksCount,
    };
};

const runFullRound = async () => {
    const [participants, answers, editLinks] = await Promise.all([
        Participant.findAll({ raw: true }),
        Answer.findAll({ raw: true }),
        EditLink.findAll({ raw: true }),
    ]);

    return {
        participantsCount: participants.length,
        answersCount: answers.length,
        editLinksCount: editLinks.length,
        totalRows: participants.length + answers.length + editLinks.length,
    };
};

const checkAll: ApiFunction = async (req, res) => {
    const rounds = toInt(req.query.rounds, 1, 1, 100);
    const sleepMs = toInt(req.query.sleepMs, 0, 0, 5000);
    const rawMode = Array.isArray(req.query.mode) ? req.query.mode[0] : req.query.mode;
    const mode = String(rawMode ?? "full").trim().toLowerCase() === "counts" ? "counts" : "full";

    console.log(`[api] GET /api/dev/check-all?rounds=${rounds}&sleepMs=${sleepMs}&mode=${mode}`);

    try {
        await sequelize.authenticate();

        const startedAt = Date.now();
        const roundsSummary: Array<{
            round: number;
            mode: "counts" | "full";
            durationMs: number;
            participantsCount: number;
            answersCount: number;
            editLinksCount: number;
            totalRows: number;
        }> = [];

        for (let i = 1; i <= rounds; i++) {
            const roundStart = Date.now();
            const result = mode === "counts"
                ? await runCountsRound()
                : await runFullRound();

            roundsSummary.push({
                round: i,
                mode,
                durationMs: Date.now() - roundStart,
                ...result,
            });

            await delay(sleepMs);
        }

        const elapsedMs = Date.now() - startedAt;
        const totalRowsRead = roundsSummary.reduce((acc, row) => acc + row.totalRows, 0);

        res.status(200).json({
            ok: true,
            rounds,
            sleepMs,
            mode,
            elapsedMs,
            totalRowsRead,
            roundsSummary,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to run check-all";
        res.status(500).json({
            ok: false,
            error: message,
            rounds,
            sleepMs,
            mode,
        });
    }
};

export default checkAll;
