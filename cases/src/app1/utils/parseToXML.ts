export const parseToXML = (data: object): string => {
    return `<root>${JSON.stringify(data)}</root>`;
};
