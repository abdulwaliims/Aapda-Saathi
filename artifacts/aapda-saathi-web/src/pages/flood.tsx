import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, RefreshCw, AlertTriangle, MapPin } from 'lucide-react';
import { Shell } from '@/components/shell';
import { useApp } from '@/context/app';
import { KP_DISTRICTS, OTHER_CITIES, findDistrict, type District } from '@/lib/districts';
import { formatStamp, weekdayOf, type Lang } from '@/lib/i18n';
import { fetchForecast, riskOf, STALE_MS, WeatherError, type Forecast } from '@/lib/weather';
import { K, readForecasts, readRaw, write } from '@/lib/storage';

const dName = (d: District, lang: Lang) => (lang === 'en' ? d.en : d.ur);

function Picker({ onPick }: { onPick: (d: District) => void }) {
  const { t, lang } = useApp();
  const [q, setQ] = useState('');
  const match = (d: District) => !q.trim() || d.en.toLowerCase().includes(q.trim().toLowerCase()) || d.ur.includes(q.trim());
  const groups: [string, District[]][] = [[t('kp'), KP_DISTRICTS.filter(match)], [t('other'), OTHER_CITIES.filter(match)]];
  const none = groups.every(([, l]) => l.length === 0);
  return (
    <div>
      <p className="lead">{t('floodIntro')}</p>
      <label className="search">
        <Search size={20} aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} aria-label={t('search')} data-testid="input-search-district" />
      </label>
      {none && <p className="empty">{t('noMatch')}</p>}
      {groups.map(([label, list]) => list.length > 0 && (
        <section key={label} className="dgroup">
          <h2>{label}</h2>
          <div className="dgrid">
            {list.map((d) => (
              <button key={d.id} type="button" className="dbtn" onClick={() => onPick(d)} data-testid={`button-district-${d.id}`}>
                <span>{dName(d, lang)}</span>
                {lang !== 'en' && <small lang="en">{d.en}</small>}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function Flood() {
  const { t, lang, flagStorageError } = useApp();
  const flagRef = useRef(flagStorageError);
  flagRef.current = flagStorageError;
  const [district, setDistrict] = useState<District | null>(() => {
    try {
      const id = readRaw<string>(K.district);
      return (typeof id === 'string' && findDistrict(id)) || null;
    } catch {
      return null;
    }
  });
  const [cache, setCache] = useState<Record<string, Forecast>>(() => {
    try {
      return readForecasts();
    } catch {
      return {};
    }
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<WeatherError['kind'] | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);

  const load = useCallback(async (d: District) => {
    setLoading(true);
    setErr(null);
    try {
      const f = await fetchForecast(d.id, d.lat, d.lon);
      setCache((prev) => {
        const next = { ...prev, [d.id]: f };
        try { write(K.forecast, next); } catch { flagRef.current(); }
        return next;
      });
      setFresh(d.id);
    } catch (e) {
      setErr(e instanceof WeatherError ? e.kind : 'network');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (district) void load(district);
  }, [district, load]);

  const pick = (d: District | null) => {
    setDistrict(d);
    setFresh(null);
    try { write(K.district, d ? d.id : null); } catch { flagRef.current(); }
  };

  const f = district ? cache[district.id] : undefined;
  const max = useMemo(() => Math.max(10, ...(f?.days.map((x) => x.mm) ?? [0])), [f]);

  if (!district) return <Shell title={t('floodTitle')}><Picker onPick={pick} /></Shell>;

  const risk = f ? riskOf(f.total) : null;
  const isCached = f && fresh !== district.id;
  const stale = f && Date.now() - f.fetchedAt > STALE_MS;
  const errKey = err === 'timeout' ? 'errTimeout' : err === 'server' ? 'errServer' : 'errNetwork';

  return (
    <Shell title={t('floodTitle')}>
      <div className="dhead">
        <h2 data-testid="text-district"><MapPin size={22} aria-hidden /> {dName(district, lang)}</h2>
        <button type="button" className="btn ghost" onClick={() => pick(null)} data-testid="button-change-district">{t('changeDistrict')}</button>
      </div>

      {loading && !f && (
        <div className="skel" aria-busy="true"><p>{t('loading')}</p><div className="sk-bars">{Array.from({ length: 7 }, (_, i) => <span key={i} style={{ height: `${30 + ((i * 37) % 60)}%` }} />)}</div></div>
      )}

      {err && (
        <div className="note warn" role="alert" data-testid="status-weather-error">
          <p>{t(errKey)}</p>
          <button type="button" className="btn" onClick={() => load(district)} data-testid="button-retry">{t('retry')}</button>
        </div>
      )}

      {f && risk && (
        <>
          <div className={`risk risk-${risk}`} data-testid="status-risk">
            <div>
              <small>{t('riskLabel')}</small>
              <strong>{t(`risk_${risk}` as const)}</strong>
            </div>
            <div className="total">
              <small>{t('total7')}</small>
              <strong><bdi>{f.total}</bdi> {t('mm')}</strong>
            </div>
          </div>
          <div className="card">
            <h3>{t('todo')}</h3>
            <p>{t(`todo_${risk}` as const)}</p>
          </div>
          <div className="card">
            <h3>{t('chartTitle')}</h3>
            <ul className="chart" aria-label={t('chartTitle')}>
              {f.days.map((d) => (
                <li key={d.date} aria-label={`${weekdayOf(d.date, lang)}: ${d.mm} ${t('mm')}`}>
                  <span className="val" aria-hidden><bdi>{d.mm}</bdi></span>
                  <span className="track" aria-hidden><span className="bar" style={{ transform: `scaleY(${Math.max(0.02, d.mm / max)})` }} /></span>
                  <span className="day" aria-hidden>{weekdayOf(d.date, lang)}</span>
                </li>
              ))}
            </ul>
            <p className="meta">
              {isCached ? t('cached') : t('updated')}: <bdi>{formatStamp(f.fetchedAt)}</bdi> · {t('source')}
            </p>
            {isCached && <p className="meta">{t('cachedNote')}</p>}
            {stale && <p className="meta strong">{t('stale')}</p>}
            <button type="button" className="btn ghost" disabled={loading} onClick={() => load(district)} data-testid="button-refresh">
              <RefreshCw size={18} className={loading ? 'spin' : ''} aria-hidden /> {t('refresh')}
            </button>
          </div>
          <div className="note disclaimer">
            <AlertTriangle size={20} aria-hidden />
            <div><strong>{t('heuristicTitle')}</strong><p>{t('heuristic')}</p><p>{t('thresholds')}</p></div>
          </div>
        </>
      )}
    </Shell>
  );
}
