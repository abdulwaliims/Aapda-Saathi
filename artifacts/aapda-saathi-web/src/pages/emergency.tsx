import { useState } from 'react';
import { Phone, Waves, Activity } from 'lucide-react';
import { Shell } from '@/components/shell';
import { useApp } from '@/context/app';

export default function Emergency() {
  const { t, steps } = useApp();
  const [hz, setHz] = useState<'flood' | 'earthquake'>('flood');
  return (
    <Shell title={t('emTitle')} tone="alarm">
      <div className="calls">
        <a href="tel:1122" className="call primary" data-testid="link-call-1122">
          <Phone size={30} aria-hidden />
          <span><strong>{t('call1122')}</strong><small>{t('call1122Sub')}</small></span>
          <bdi className="num">1122</bdi>
        </a>
        <a href="tel:1700" className="call" data-testid="link-call-1700">
          <Phone size={26} aria-hidden />
          <span><strong>{t('call1700')}</strong><small>{t('call1700Sub')}</small></span>
          <bdi className="num">1700</bdi>
        </a>
        <p className="callnote">{t('callNote')}</p>
      </div>
      <h2 className="em-q">{t('emChoose')}</h2>
      <div className="seg em" role="tablist">
        {(['flood', 'earthquake'] as const).map((h) => (
          <button key={h} type="button" role="tab" aria-selected={hz === h} className={hz === h ? 'on' : ''} onClick={() => setHz(h)} data-testid={`button-em-${h}`}>
            {h === 'flood' ? <Waves size={22} aria-hidden /> : <Activity size={22} aria-hidden />}
            {h === 'flood' ? t('emFlood') : t('emEarthquake')}
          </button>
        ))}
      </div>
      <h2 className="em-steps-title">{t('emSteps')}</h2>
      <ol className="steps" data-testid={`list-steps-${hz}`}>
        {steps(hz).slice(0, 5).map((s, i) => (
          <li key={i}><span className="n">{i + 1}</span><span>{s}</span></li>
        ))}
      </ol>
    </Shell>
  );
}
