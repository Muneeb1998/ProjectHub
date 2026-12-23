import { Globe2, Monitor, Moon, Sun } from 'lucide-react';
import { usePreferences, type Language, type Theme } from '@/lib/preferences';
export function Preferences() {
  const { language, theme, setLanguage, setTheme, t } = usePreferences();
  return (
    <div className="preference-controls">
      <div className="select-wrap">
        <Globe2 size={15} aria-hidden="true" />
        <select
          aria-label={t('language')}
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
        >
          <option value="de">Deutsch</option>
          <option value="en">English</option>
        </select>
      </div>
      <span className="control-divider" />
      <div className="select-wrap">
        {theme === 'system' ? (
          <Monitor size={15} />
        ) : theme === 'dark' ? (
          <Moon size={15} />
        ) : (
          <Sun size={15} />
        )}
        <select
          aria-label={t('theme')}
          value={theme}
          onChange={(e) => setTheme(e.target.value as Theme)}
        >
          <option value="system">{t('system')}</option>
          <option value="light">{t('light')}</option>
          <option value="dark">{t('dark')}</option>
        </select>
      </div>
    </div>
  );
}
