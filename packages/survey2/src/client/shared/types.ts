export type {
    MetaData,
    OptionData,
    QuestionData,
    SectionData,
    SurveyData,
} from "../model/typesData";

export type {
    MetaRaw,
    OptionRaw,
    QuestionRaw,
    ScaleOptionRaw,
    ScaleRaw,
    SectionRaw,
    SurveyRaw,
} from "../model/typesRaw";

export interface Participant {
    id: string;
    name?: string;
    groupName?: string;
    createdAt?: string;
    deviceCode?: string;
}

export interface Answer {
    id: string;
    questionId: string;
    participantId: string;
    answer: string;
}

export interface ResponseViewRow {
    id: string;
    participantId: string;
    participantName: string;
    questionId: string;
    question: string;
    answer: string;
}
