export const parseToYml = (data: object): string => {
    return Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
};
