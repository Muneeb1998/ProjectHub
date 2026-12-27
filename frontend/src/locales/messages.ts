import deCatalog from '../../../lang/locales/de.json';
import enCatalog from '../../../lang/locales/en.json';

export const de = deCatalog;
export type MessageKey = keyof typeof de;
export const en: Record<MessageKey, string> = enCatalog;
