import { useState } from 'react';
import { Minus, Plus, Printer, Trash2, Check, Pencil, WifiOff } from 'lucide-react';
import { useGenerateFamilyPlan, type FamilyProfile } from '@workspace/api-client-react';
import { Shell } from '@/components/shell';
import { useApp } from '@/context/app';
import { LANG_NAMES, formatStamp, type TKey } from '@/lib/i18n';

type NumKey = 'adults' | 'children' | 'elderly' | 'disabled' | 'pets' | 'floor';
const FIELDS: { k: NumKey; hint?: TKey }[] = [
  { k: 'adults' }, { k: 'children' }, { k: 'elderly' },
  { k: 'disabled', hint: 'disabledHint' }, { k: 'pets' }, { k: 'floor', hint: 'floorHint' },
];
const DEFAULT: Omit<FamilyProfile, 'language'> = { adults: 2, children: 0, elderly: 0, disabled: 0, pets: 0, floor: 0, hazard: 'both' };

function Stepper({ k, value, onChange, label, hint }: { k: NumKey; value: number; onChange: (n: number) => void; label: string; hint?: string }) {
  const max = k === 'floor' ? 50 : 30;
  const set = (n: number) => onChange(Math.min(max, Math.max(0, Number.isFinite(n) ? Math.round(n) : 0)));
  return (
    <div className="stepper">
      <div><label htmlFor={`n-${k}`}>{label}</label>{hint && <small>{hint}</small>}</div>
      <div className="ctl">
        <button type="button" aria-label="-" onClick={() => set(value - 1)} disabled={value <= 0} data-testid={`button-dec-${k}`}><Minus size={22} /></button>
        <input id={`n-${k}`} type="number" inputMode="numeric" min={0} max={max} value={value} onChange={(e) => set(Number(e.target.value))} data-testid={`input-${k}`} />
        <button type="button" aria-label="+" onClick={() => set(value + 1)} disabled={value >= max} data-testid={`button-inc-${k}`}><Plus size={22} /></button>
      </div>
    </div>
  );
}

export default function PlanPage() {
  const { t, lang, record, checks, savePlan, toggleCheck, deletePlan } = useApp();
  const gen = useGenerateFamilyPlan();
  const [editing, setEditing] = useState(!record);
  const [form, setForm] = useState<Omit<FamilyProfile, 'language'>>(() => (record ? { ...record.profile } : DEFAULT));
  const [err, setErr] = useState<TKey | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  const members = form.adults + form.children + form.elderly;

  const submit = async (profile: Omit<FamilyProfile, 'language'>) => {
    setErr(null);
    if (profile.adults + profile.children + profile.elderly < 1) return setErr('needMember');
    if (!navigator.onLine) return setErr('needsInternet');
    const full: FamilyProfile = { ...profile, language: lang };
    try {
      const plan = await gen.mutateAsync({ data: full });
      if (!plan || !Array.isArray(plan.sections)) throw new Error('bad');
      savePlan(full, plan);
      setEditing(false);
    } catch {
      setErr(navigator.onLine ? 'errPlanServer' : 'needsInternet');
    }
  };

  const busy = gen.isPending;
  const errBox = err && <p className="note warn" role="alert" data-testid="status-plan-error">{t(err)}</p>;

  if (editing || !record) {
    return (
      <Shell title={t('planTitle')}>
        <p className="lead">{t('planIntro')}</p>
        <form className="card form" onSubmit={(e) => { e.preventDefault(); void submit(form); }}>
          {FIELDS.map(({ k, hint }) => (
            <Stepper key={k} k={k} value={form[k]} label={t(k)} hint={hint && t(hint)} onChange={(n) => setForm((f) => ({ ...f, [k]: n }))} />
          ))}
          <fieldset className="hz">
            <legend>{t('hazard')}</legend>
            <div className="seg">
              {(['flood', 'earthquake', 'both'] as const).map((h) => (
                <button key={h} type="button" aria-pressed={form.hazard === h} className={form.hazard === h ? 'on' : ''} onClick={() => setForm((f) => ({ ...f, hazard: h }))} data-testid={`button-hazard-${h}`}>
                  {t(`hz_${h}` as const)}
                </button>
              ))}
            </div>
          </fieldset>
          {members < 1 && <p className="inline-warn">{t('needMember')}</p>}
          {errBox}
          {busy && <p className="pending" aria-live="polite">{t('generating')}</p>}
          <button type="submit" className="btn primary big" disabled={busy || members < 1} data-testid="button-generate">
            {busy ? t('generating') : record ? t('regenerate') : t('generate')}
          </button>
          {record && (
            <button type="button" className="btn ghost" onClick={() => { setEditing(false); setErr(null); }} data-testid="button-cancel-edit">{t('cancel')}</button>
          )}
          <p className="privacy">{t('privacy')}</p>
        </form>
      </Shell>
    );
  }

  const { plan, profile } = record;
  const total = plan.sections.reduce((s, x) => s + x.items.length, 0);
  const done = plan.sections.reduce((s, x) => s + x.items.filter((_, i) => checks[`${x.key}:${i}`]).length, 0);
  const mismatch = plan.language !== lang;
  const created = Date.parse(plan.createdAt);

  return (
    <Shell title={t('planTitle')}>
      <div className="screen-only">
        <div className="planhead card">
          <div className="prog">
            <strong><bdi>{done}/{total}</bdi> {t('progress')}</strong>
            <div className="ptrack"><span style={{ transform: `scaleX(${total ? done / total : 0})` }} /></div>
          </div>
          {Number.isFinite(created) && <p className="meta">{t('createdOn')}: <bdi>{formatStamp(created)}</bdi></p>}
          <p className="meta"><WifiOff size={14} aria-hidden /> {t('homeOffline')}</p>
          <div className="row">
            <button type="button" className="btn primary" onClick={() => window.print()} data-testid="button-print"><Printer size={18} aria-hidden /> {t('print')}</button>
            <button type="button" className="btn ghost" onClick={() => { setForm({ ...profile }); setEditing(true); }} data-testid="button-edit"><Pencil size={18} aria-hidden /> {t('editDetails')}</button>
          </div>
        </div>

        {mismatch && (
          <div className="note info" data-testid="status-lang-mismatch">
            <p>{t('savedIn')} <strong>{LANG_NAMES[lang][plan.language]}</strong></p>
            <button type="button" className="btn" disabled={busy} onClick={() => void submit(profile)} data-testid="button-regenerate-lang">
              {busy ? t('generating') : t('regenerateIn')}
            </button>
          </div>
        )}
        {errBox}

        <div lang={plan.language} dir={plan.language === 'en' ? 'ltr' : 'rtl'}>
          {plan.sections.map((s) => (
            <section key={s.key} className="card sec">
              <h2>{s.title || t(`sec_${s.key}` as TKey)}</h2>
              <ul className="checks">
                {s.items.map((it, i) => {
                  const id = `${s.key}:${i}`;
                  return (
                    <li key={id}>
                      <button type="button" role="checkbox" aria-checked={!!checks[id]} className={checks[id] ? 'done' : ''} onClick={() => toggleCheck(id)} data-testid={`check-${s.key}-${i}`}>
                        <span className="box">{checks[id] && <Check size={18} aria-hidden />}</span>
                        <span>{it}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <button type="button" className={`btn danger-ghost ${confirmDel ? 'confirm' : ''}`} onClick={() => { if (confirmDel) { deletePlan(); setEditing(true); setConfirmDel(false); } else setConfirmDel(true); }} onBlur={() => setConfirmDel(false)} data-testid="button-delete-plan">
          <Trash2 size={18} aria-hidden /> {confirmDel ? t('deleteConfirm') : t('deletePlan')}
        </button>
      </div>

      <PrintCard />
    </Shell>
  );
}

function PrintCard() {
  const { t, record } = useApp();
  if (!record) return null;
  const { plan, profile } = record;
  const created = Date.parse(plan.createdAt);
  const hh: [TKey, number][] = [['adults', profile.adults], ['children', profile.children], ['elderly', profile.elderly], ['disabled', profile.disabled], ['pets', profile.pets], ['floor', profile.floor]];
  return (
    <article className="print-card" aria-hidden lang={plan.language} dir={plan.language === 'en' ? 'ltr' : 'rtl'}>
      <header>
        <h1>{t('appName')} · {t('planTitle')}</h1>
        {Number.isFinite(created) && <p>{t('createdOn')}: {formatStamp(created)}</p>}
      </header>
      <div className="pc-nums">
        <strong>{t('cardNumbers')}:</strong> <span>Rescue 1122</span> <span>NDMA 1700</span>
      </div>
      <p className="pc-hh"><strong>{t('cardHousehold')}:</strong> {hh.map(([k, v]) => `${t(k)} ${v}`).join(' · ')} · {t(`hz_${profile.hazard}` as const)}</p>
      <div className="pc-grid">
        {plan.sections.map((s) => (
          <section key={s.key}>
            <h2>{s.title}</h2>
            <ul>{s.items.map((it, i) => <li key={i}>{it}</li>)}</ul>
          </section>
        ))}
      </div>
      <footer>{t('footerNote')}</footer>
    </article>
  );
}
