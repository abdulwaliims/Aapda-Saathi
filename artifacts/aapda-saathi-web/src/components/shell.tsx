import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, ArrowRight, Phone } from 'lucide-react';
import { useApp } from '@/context/app';
import { LANGS, isRtl } from '@/lib/i18n';

export function LangSwitch() {
  const { lang, setLang } = useApp();
  return (
    <div className="lang" role="group" aria-label="Language">
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={lang === l.code}
          className={lang === l.code ? 'on' : ''}
          onClick={() => setLang(l.code)}
          data-testid={`button-lang-${l.code}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

export function Shell({ children, title, back = true, tone = 'calm' }: { children: ReactNode; title?: string; back?: boolean; tone?: 'calm' | 'alarm' }) {
  const { t, lang, storageError } = useApp();
  const Arrow = isRtl(lang) ? ArrowRight : ArrowLeft;
  return (
    <div className={`shell ${tone}`}>
      <header className="topbar no-print">
        <div className="topbar-in">
          {back ? (
            <Link href="/" className="back" data-testid="link-back">
              <Arrow size={22} aria-hidden />
              <span>{t('back')}</span>
            </Link>
          ) : (
            <Link href="/" className="brand" data-testid="link-home">
              <span className="mark" aria-hidden />
              <span>{t('appName')}</span>
            </Link>
          )}
          <LangSwitch />
        </div>
      </header>
      <main className="page no-print-wrap">
        {title && <h1 className="page-title">{title}</h1>}
        {storageError && (
          <p className="note warn no-print" role="alert" data-testid="status-storage-error">{t('storageError')}</p>
        )}
        {children}
      </main>
      <footer className="foot no-print">
        <a href="tel:1122" className="foot-call" data-testid="link-footer-1122">
          <Phone size={16} aria-hidden /> <bdi>1122</bdi>
        </a>
        <span>{t('footerNote')}</span>
      </footer>
    </div>
  );
}
