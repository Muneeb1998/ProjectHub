import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { de, en, type MessageKey } from '@/locales/messages';
export type Language = 'de' | 'en';
export type Theme = 'system' | 'light' | 'dark';
function stored(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
const Context = createContext<{
  language: Language;
  theme: Theme;
  setLanguage: (v: Language) => void;
  setTheme: (v: Theme) => void;
  t: (key: string) => string;
} | null>(null);
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(
    stored('projecthub-language') === 'en' ? 'en' : 'de',
  );
  const [theme, setTheme] = useState<Theme>(() => {
    const t = stored('projecthub-theme');
    return t === 'light' || t === 'dark' ? t : 'system';
  });
  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem('projecthub-language', language);
    } catch {
      /* Storage may be disabled. */
    }
  }, [language]);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () =>
      document.documentElement.classList.toggle(
        'dark',
        theme === 'dark' || (theme === 'system' && media.matches),
      );
    apply();
    media.addEventListener('change', apply);
    try {
      localStorage.setItem('projecthub-theme', theme);
    } catch {
      /* Storage may be disabled. */
    }
    return () => media.removeEventListener('change', apply);
  }, [theme]);
  const t = (key: string) =>
    (language === 'de' ? de : en)[key as MessageKey] ||
    (language === 'de' ? de.genericError : en.genericError);
  return (
    <Context.Provider value={{ language, theme, setLanguage, setTheme, t }}>
      {children}
    </Context.Provider>
  );
}
export function usePreferences() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing preferences provider');
  return value;
}
