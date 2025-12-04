export const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat("en-US").format(date);
};

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export * from "./env";
