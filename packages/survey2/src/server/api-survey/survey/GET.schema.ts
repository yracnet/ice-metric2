import { z } from "zod";

const participantSchema = z.object({
    id: z.string(),
    name: z.string().nullable().optional(),
    groupName: z.string().nullable().optional(),
    createdAt: z.string().nullable().optional(),
    deviceCode: z.string().nullable().optional(),
}).transform((item) => ({
    id: item.id,
    name: item.name ?? undefined,
    groupName: item.groupName ?? undefined,
    createdAt: item.createdAt ?? undefined,
    deviceCode: item.deviceCode ?? undefined,
}));

const answerSchema = z.object({
    id: z.string(),
    participantId: z.string(),
    questionId: z.string(),
    answer: z.string(),
});

export const surveyResultSchema = z.object({
    participants: z.array(participantSchema),
    answers: z.array(answerSchema),
});
