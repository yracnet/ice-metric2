export type SurveyData = {
    meta: MetaData;
    sections: SectionData[];
};

export type MetaData = {
    title: string;
    description: string;
};

export type SectionData = {
    id: string;
    code: string;
    type: "note" | "question";
    name: string;
    level?: "info" | "warning" | "error";
    lines: string[];
    questions: QuestionData[];
};

export type QuestionData = {
    id: string;
    code: string;
    text: string;
    description: string;
    type: "single_choice" | "multiple_choice" | "text";
    options: OptionData[];
};

export type OptionData = {
    value: string;
    label: string;
};