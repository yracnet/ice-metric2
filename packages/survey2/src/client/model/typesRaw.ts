export type SurveyRaw = {
    meta: MetaRaw;
    sections: SectionRaw[];
    questions: QuestionRaw[];
};

export type ScaleRaw = Record<string, ScaleOptionRaw[]>;

export type MetaRaw = {
    title: string;
    description: string;
    scales: ScaleRaw;
};

export type ScaleOptionRaw = {
    value: string;
    label: string;
};

export type SectionRaw = {
    id: string;
    type: "note" | "question";
    name?: string;
    level?: "info" | "warning" | "error";
    lines?: string[];
    visible?: boolean;
};

export type QuestionRaw = {
    id: string;
    sectionId: string;
    text: string;
    description?: string;
    type: "single_choice" | "multiple_choice" | "text";
    visible?: boolean;

    options?: OptionRaw[];

    scaleName?: string;
};

export type OptionRaw = {
    value: string;
    label: string;
};