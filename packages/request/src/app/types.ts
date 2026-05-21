export type RequestOption = {
    id: number;
    name: string;
    cb: () => Promise<Response>;
};

export type QueueItemStatus = "pending" | "running" | "success" | "error";

export type QueueItem = {
    queueId: number;
    optionId: number;
    optionName: string;
    createdAt: number;
    startedAt?: number;
    finishedAt?: number;
    status: QueueItemStatus;
    httpStatus?: number;
    errorMessage?: string;
};
