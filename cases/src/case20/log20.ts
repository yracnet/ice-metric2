// fn declarations — no external deps; used by other modules as fn→fn or method→fn targets

export const logInfo = (msg: string) => {
    console.log(`[INFO] ${msg}`);
};

export const logError = (msg: string, err?: unknown) => {
    console.error(`[ERROR] ${msg}`, err ?? "");
};
