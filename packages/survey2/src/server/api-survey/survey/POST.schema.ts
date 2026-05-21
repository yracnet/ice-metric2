import rawSurveySchema from "../../../client/data/survey.json";
import { z } from "zod";

const surveySchema = rawSurveySchema as {
    sections?: Array<{ id?: string; visible?: boolean }>;
    questions?: Array<{ id?: string; visible?: boolean; sectionId?: string }>;
};

const visibleSectionIds = new Set(
    (surveySchema.sections ?? [])
        .filter((item) => item.visible !== false)
        .map((item) => String(item.id ?? "").trim())
        .filter(Boolean),
);

export const requiredQuestionIds = (surveySchema.questions ?? [])
    .filter((item) => {
        const sectionId = String(item.sectionId ?? "").trim();
        if (!sectionId) return true;
        return visibleSectionIds.has(sectionId);
    })
    .filter((item) => item.visible !== false)
    .map((item) => String(item.id ?? "").trim())
    .filter(Boolean);

const normalizeAnswer = (value: string | string[]) => {
    if (Array.isArray(value)) {
        const normalized = value.map((item) => item.trim()).filter(Boolean);
        return normalized.length > 0 ? JSON.stringify(normalized) : "";
    }

    return value.trim();
};

export type ValidatedSurveyPayload = {
    participantName: string;
    deviceCode: string;
    entries: ReadonlyArray<readonly [string, string]>;
};

export const surveySubmissionSchema = z.object({
    participantName: z.string().trim().optional().default(""),
    deviceCode: z.string().trim().min(1, "Falta codigo de equipo. Recarga la pagina e intenta nuevamente."),
    answers: z.record(z.string(), z.union([
        z.string(),
        z.array(z.string()),
    ])).default({}),
}).superRefine((data, ctx) => {
    if (requiredQuestionIds.length === 0) {
        ctx.addIssue({
            code: "custom",
            message: "No hay preguntas configuradas en la encuesta",
            path: ["answers"],
        });
        return;
    }

    for (const questionId of requiredQuestionIds) {
        const normalized = normalizeAnswer(data.answers[questionId] ?? "");
        if (!normalized) {
            ctx.addIssue({
                code: "custom",
                message: `La pregunta ${questionId} es obligatoria`,
                path: ["answers", questionId],
            });
        }
    }
}).transform((data): ValidatedSurveyPayload => ({
    participantName: data.participantName,
    deviceCode: data.deviceCode,
    entries: requiredQuestionIds.map((questionId) => [
        questionId,
        normalizeAnswer(data.answers[questionId] ?? ""),
    ] as const),
}));
