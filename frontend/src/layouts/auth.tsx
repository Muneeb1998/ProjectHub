import {
  ArrowUpRight,
  Check,
  CheckCheck,
  CircleDashed,
  Clock3,
  Layers2,
  LockKeyhole,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Brand } from '@/components/brand';
import { Preferences } from '@/components/preferences';
import { usePreferences } from '@/lib/preferences';
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  return (
    <div className="auth-shell">
      <aside className="story-panel">
        <Brand />
        <div className="story-content">
          <div className="eyebrow">
            <span />
            {t('tagline')}
          </div>
          <h1>
            {t('heroTitle')
              .split('\n')
              .map((line, i) => (
                <span key={line} className={i === 1 ? 'hero-second' : ''}>
                  {line}
                </span>
              ))}
          </h1>
          <p className="story-description">{t('heroText')}</p>
          <div className="project-preview" aria-label={t('previewLabel')}>
            <div className="preview-kicker">
              <span>{t('preview')}</span>
              <ArrowUpRight size={14} />
            </div>
            <div className="preview-head">
              <div className="project-icon">
                <Layers2 size={22} />
              </div>
              <div>
                <h2>{t('previewProject')}</h2>
                <p>{t('previewTeam')}</p>
              </div>
              <span className="preview-menu">•••</span>
            </div>
            <div className="preview-tabs">
              <span className="active">Board</span>
              <span>{t('previewLabel')}</span>
              <Plus size={14} />
            </div>
            <div className="mini-board">
              {[
                {
                  label: 'boardTodo',
                  title: 'task1',
                  icon: CircleDashed,
                  tone: 'gray',
                  tag: 'Design',
                  initials: 'AS',
                },
                {
                  label: 'boardProgress',
                  title: 'task2',
                  icon: Clock3,
                  tone: 'purple',
                  tag: 'Web',
                  initials: 'ML',
                },
                {
                  label: 'boardDone',
                  title: 'task3',
                  icon: CheckCheck,
                  tone: 'green',
                  tag: 'Plan',
                  initials: 'JK',
                },
              ].map(({ label, title, icon: Icon, tone, tag, initials }) => (
                <div className="mini-column" key={label}>
                  <div className={`column-label ${tone}`}>
                    <Icon size={12} />
                    <span>{t(label)}</span>
                    <b>1</b>
                  </div>
                  <div className="mini-task">
                    <span className={`task-tag ${tone}`}>{tag}</span>
                    <p>{t(title)}</p>
                    <div className="mini-task-bottom">
                      <span className="tiny-lines">☰</span>
                      <span className={`avatar ${tone}`}>{initials}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="preview-bottom">
              <span>{t('progress')}</span>
              <strong>68%</strong>
            </div>
            <div className="progress-track">
              <i />
            </div>
          </div>
          <div className="story-proof">
            <div className="avatars">
              <span>AS</span>
              <span>ML</span>
              <span>JK</span>
              <span>
                <Check size={12} />
              </span>
            </div>
            <p>{t('team')}</p>
          </div>
        </div>
        <div className="story-footer">
          <span>
            <ShieldCheck size={14} />
            {t('secure')}
          </span>
          <span>
            <Check size={14} />
            {t('organized')}
          </span>
        </div>
      </aside>
      <section className="form-panel">
        <header className="form-top">
          <div className="mobile-brand">
            <Brand />
          </div>
          <Preferences />
        </header>
        <main className="form-content">{children}</main>
        <footer className="form-footer">
          <span>© {new Date().getFullYear()} ProjectHub</span>
          <span>
            <LockKeyhole size={12} />
            {t('connection')}
          </span>
        </footer>
      </section>
    </div>
  );
}
