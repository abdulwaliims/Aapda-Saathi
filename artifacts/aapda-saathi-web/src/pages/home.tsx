import { Link } from 'wouter';
import { CloudRain, ClipboardCheck, Siren, ChevronLeft, ChevronRight } from 'lucide-react';
import { Shell } from '@/components/shell';
import { useApp } from '@/context/app';
import { isRtl } from '@/lib/i18n';

export default function Home() {
  const { t, record, lang } = useApp();
  const Chev = isRtl(lang) ? ChevronLeft : ChevronRight;
  return (
    <Shell back={false}>
      <section className="hero rise">
        <p className="eyebrow">{t('appNameSub')}</p>
        <h1 className="hero-title">{t('appName')}</h1>
        <p className="hero-tag">{t('tagline')}</p>
      </section>
      <nav className="actions">
        <Link href="/flood" className="action rise d1" data-testid="link-flood">
          <span className="ic"><CloudRain size={28} aria-hidden /></span>
          <span className="txt"><strong>{t('homeFlood')}</strong><small>{t('homeFloodSub')}</small></span>
          <Chev className="chev" aria-hidden />
        </Link>
        <Link href="/plan" className="action rise d2" data-testid="link-plan">
          <span className="ic"><ClipboardCheck size={28} aria-hidden /></span>
          <span className="txt"><strong>{record ? t('homePlanSaved') : t('homePlan')}</strong><small>{record ? t('homeOffline') : t('homePlanSub')}</small></span>
          <Chev className="chev" aria-hidden />
        </Link>
        <Link href="/emergency" className="action alarm rise d3" data-testid="link-emergency">
          <span className="ic"><Siren size={28} aria-hidden /></span>
          <span className="txt"><strong>{t('homeEmergency')}</strong><small>{t('homeEmergencySub')}</small></span>
          <Chev className="chev" aria-hidden />
        </Link>
      </nav>
    </Shell>
  );
}
