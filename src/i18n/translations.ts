import { readFileSync } from 'node:fs';

export type Language = 'de' | 'en';
type TranslationCatalog = Record<string, string>;

function loadCatalog(language: Language): TranslationCatalog {
  const url = new URL(`../../lang/locales/${language}.json`, import.meta.url);
  const value: unknown = JSON.parse(readFileSync(url, 'utf8'));
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    !Object.values(value).every((entry) => typeof entry === 'string')
  ) {
    throw new Error(`Invalid translation catalog for language ${language}`);
  }
  return value as TranslationCatalog;
}

export function resolveLanguage(language: string): Language {
  return language === 'en' ? 'en' : 'de';
}

export function createTranslator(language: string): (key: string) => string {
  const locale = resolveLanguage(language);
  const catalog = loadCatalog(locale);
  return (key) => catalog[key] ?? key;
}

export function translate(language: string, key: string): string {
  return createTranslator(language)(key);
}
