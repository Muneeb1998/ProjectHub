import { Globe2, Monitor, Moon, Sun } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePreferences, type Language, type Theme } from '@/lib/preferences';
export function Preferences() {
  const { language, theme, setLanguage, setTheme, t } = usePreferences();
  return (
    <div className="flex items-center gap-2.5 text-muted-foreground max-[480px]:gap-1.5">
      <Select value={language} onValueChange={(value) => setLanguage(value as Language)}>
        <SelectTrigger
          aria-label={t('language')}
          className="h-9 w-auto min-w-[110px] gap-1.5 px-2.5 text-xs max-[640px]:min-w-0 max-[640px]:text-[10px] max-[480px]:gap-1 max-[480px]:px-1.5"
        >
          <Globe2 size={15} aria-hidden="true" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          <SelectItem value="de">Deutsch</SelectItem>
          <SelectItem value="en">English</SelectItem>
        </SelectContent>
      </Select>
      <span className="h-3.5 w-px bg-border" aria-hidden="true" />
      <Select value={theme} onValueChange={(value) => setTheme(value as Theme)}>
        <SelectTrigger
          aria-label={t('theme')}
          className="h-9 w-auto min-w-[110px] gap-1.5 px-2.5 text-xs max-[640px]:min-w-0 max-[640px]:text-[10px] max-[480px]:gap-1 max-[480px]:px-1.5"
        >
          {theme === 'system' ? (
            <Monitor size={15} aria-hidden="true" />
          ) : theme === 'dark' ? (
            <Moon size={15} aria-hidden="true" />
          ) : (
            <Sun size={15} aria-hidden="true" />
          )}
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          <SelectItem value="system">{t('system')}</SelectItem>
          <SelectItem value="light">{t('light')}</SelectItem>
          <SelectItem value="dark">{t('dark')}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
