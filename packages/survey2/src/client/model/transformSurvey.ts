import type { OptionData, QuestionData, SectionData, SurveyData } from "./typesData";
import type { QuestionRaw, SurveyRaw } from "./typesRaw";

const toOptionData = (value: { value: string; label: string }): OptionData => ({
    value: value.value,
    label: value.label,
});

const resolveQuestionOptions = (raw: SurveyRaw, question: QuestionRaw): OptionData[] => {
    const fromScale = question.scaleName
        ? raw.meta.scales[question.scaleName]?.map(toOptionData)
        : undefined;

    if (fromScale && fromScale.length > 0) {
        return fromScale;
    }

    return question.options?.map(toOptionData) ?? [];
};

export const transformSurvey = (raw: SurveyRaw): SurveyData => {
    const questionsBySection = raw.questions
        .filter((it) => it.visible !== false)
        .reduce<Record<string, QuestionRaw[]>>((acc, question) => {
            if (!acc[question.sectionId]) acc[question.sectionId] = [];
            acc[question.sectionId].push(question);
            return acc;
        }, {});

    let visibleQuestionSectionIndex = 0;

    const sections: SectionData[] = raw.sections
        .filter((it) => it.visible !== false)
        .map((section) => {
            const isQuestionSection = section.type === "question";
            const code = isQuestionSection
                ? String(++visibleQuestionSectionIndex)
                : "";

            const questions: QuestionData[] = (questionsBySection[section.id] || [])
                .map((question, questionIndex) => {
                    return {
                        id: question.id,
                        code: `${code}.${questionIndex + 1}`,
                        text: question.text,
                        description: question.description ?? "",
                        type: question.type,
                        options: resolveQuestionOptions(raw, question),
                    };
                });

            return {
                id: section.id,
                code: code,
                type: section.type,
                name: section.name ?? "",
                level: section.level,
                lines: section.lines ?? [],
                questions,
            };
        });

    return {
        meta: {
            title: raw.meta.title,
            description: raw.meta.description,
        },
        sections,
    };
};