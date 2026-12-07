/** The API key lives ONLY in this module variable (memory). Never persisted, logged or exported. */
let key: string | null = null;
export const setKeyInMemory = (k: string) => { key = k.trim() || null; };
export const getKeyForRequest = (): string | null => key;
export const hasKey = (): boolean => key !== null;
export const clearKey = () => { key = null; };
