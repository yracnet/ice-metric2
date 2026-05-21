import type { Participant, Answer } from "./types";

const API_BASE = "/api";

const jsonHeaders = {
    "Content-Type": "application/json",
};

const safeFetch = async <T>(url: string): Promise<T | undefined> => {
    try {
        const response = await fetch(url);
        if (!response.ok) return undefined;
        return (await response.json()) as T;
    } catch {
        return undefined;
    }
};

const fetchOrThrow = async (url: string, init?: RequestInit) => {
    const response = await fetch(url, init);
    if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    return response;
};

type SurveyReadPayload = {
    participants: Participant[];
    answers: Answer[];
};

type SaveSurveyPayload = {
    participantName: string;
    answers: Record<string, string | string[]>;
    deviceCode: string;
};

type EditSessionPayload = {
    participantId: string;
    participantName: string;
    answers: Record<string, string | string[]>;
};

const fetchSurveyData = async () => {
    return await safeFetch<SurveyReadPayload>(`${API_BASE}/survey`);
};

export const saveSurveySubmission = async (
    participantName: string,
    answers: Record<string, string | string[]>,
    deviceCode: string,
) => {
    const response = await fetchOrThrow(`${API_BASE}/survey`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({
            participantName,
            answers,
            deviceCode,
        } satisfies SaveSurveyPayload),
    });

    const data = (await response.json()) as { participantId?: string; participantName?: string };
    if (!data.participantId || !data.participantName) {
        throw new Error("Respuesta invalida del servidor");
    }

    return data;
};

export const fetchParticipants = async () => {
    return (await fetchSurveyData())?.participants ?? [];
};

export const fetchAnswers = async () => {
    return (await fetchSurveyData())?.answers ?? [];
};

export const generateEditLinkToken = async (participantId: string) => {
    const response = await fetchOrThrow(`${API_BASE}/survey/${encodeURIComponent(participantId)}/token`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({}),
    });

    const data = (await response.json()) as { editToken?: string };
    if (!data.editToken) {
        throw new Error("Invalid edit link response");
    }

    return data.editToken;
};

export const fetchEditSession = async (token: string) => {
    const response = await fetchOrThrow(`${API_BASE}/survey/edit-session?token=${encodeURIComponent(token)}`);
    const data = (await response.json()) as EditSessionPayload;
    if (!data.participantId || !data.answers) {
        throw new Error("Invalid edit session payload");
    }
    return data;
};

export const submitSurveyEdit = async (
    participantId: string,
    token: string,
    participantName: string,
    answers: Record<string, string | string[]>,
    deviceCode: string,
) => {
    const response = await fetchOrThrow(`${API_BASE}/survey/${encodeURIComponent(participantId)}`, {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({
            token,
            participantName,
            answers,
            deviceCode,
        }),
    });

    const data = (await response.json()) as { participantId?: string; participantName?: string; updatedAnswers?: number };
    if (!data.participantId || !data.participantName) {
        throw new Error("Invalid edit submit response");
    }
    return data;
};

export const updateParticipantGroupName = async (
    participantId: string,
    groupName: string,
    participantName: string,
) => {
    const response = await fetchOrThrow(`${API_BASE}/survey/${encodeURIComponent(participantId)}/group`, {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({ groupName, participantName }),
    });

    const data = (await response.json()) as { participantId?: string; groupName?: string; participantName?: string };
    if (!data.participantId) {
        throw new Error("Invalid group update response");
    }

    return {
        participantId: data.participantId,
        groupName: data.groupName ?? "",
        participantName: data.participantName ?? "",
    };
};
