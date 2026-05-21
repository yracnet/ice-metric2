import raw from "../data/survey.json";
import { transformSurvey } from "../model/transformSurvey";
import type {
    OptionData,
    QuestionData,
    SectionData,
} from "../model/typesData";
import type { SurveyRaw } from "../model/typesRaw";

const isQuestionSection = (
    section: SectionData,
): section is SectionData & { type: "question" } => section.type === "question";

const surveyRaw: SurveyRaw = raw as SurveyRaw;
const data = transformSurvey(surveyRaw);

export const surveySchema = surveyRaw;
export const surveySections = data.sections;
export const surveyQuestions = surveySections
    .filter(isQuestionSection)
    .flatMap((section) => section.questions);

const optionsByQuestionId = surveyQuestions.reduce<Record<string, OptionData[]>>(
    (acc, question) => {
        acc[question.id] = question.options ?? [];
        return acc;
    },
    {},
);

export const optionsForQuestion = (questionId: string) => {
    return optionsByQuestionId[questionId] ?? [];
};

export const normalizeAnswerCode = (questionId: string, rawValue: string) => {
    const value = String(rawValue ?? "").trim();
    if (!value) return "";

    const options = optionsForQuestion(questionId);
    const direct = options.find((option) => option.value === value);
    if (direct) return direct.value;

    const byLabel = options.find((option) => option.label === value);
    if (byLabel) return byLabel.value;

    return value;
};

export const labelForAnswerValue = (questionId: string, rawValue: string) => {
    const normalized = normalizeAnswerCode(questionId, rawValue);
    if (!normalized) return "";

    const options = optionsForQuestion(questionId);
    const byValue = options.find((option) => option.value === normalized);
    if (byValue) return byValue.label;

    const byLabel = options.find((option) => option.label === rawValue);
    if (byLabel) return byLabel.label;

    return rawValue;
};

export type { QuestionData, SectionData };