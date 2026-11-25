import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FamilyPlan, FamilyProfile } from '@workspace/api-client-react';
import { DICTS, isRtl, type Lang, type TKey } from '@/lib/i18n';
import type { Forecast } from '@/lib/weather';

const K = {
  lang: 'as.lang',
  profile: 'as.profile',
  plan: 'as.plan',
  checks: 'as.checks',
  forecast: 'as.forecast',
};

export type ProfileDraft = Omit<FamilyProfile, 'language'>;

interface AppState {
  ready: boolean;
  storageError: boolean;
  lang: Lang;
  rtl: boolean;
  setLang: (l: Lang) => void;
  t: (k: TKey) => string;
  steps: (h: 'flood' | 'earthquake') => string[];
  profile: ProfileDraft | null;
  plan: FamilyPlan | null;
  checks: Record<string, boolean>;
  savePlan: (profile: ProfileDraft, plan: FamilyPlan) => void;
  saveProfile: (profile: ProfileDraft) => void;
  toggleCheck: (key: string) => void;
  deletePlan: () => void;
  forecast: Forecast | null;
  saveForecast: (f: Forecast) => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [lang, setLangState] = useState<Lang>('ur');
  const [profile, setProfile] = useState<ProfileDraft | null>(null);
  const [plan, setPlan] = useState<FamilyPlan | null>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const persist = useCallback((key: string, value: unknown) => {
    AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => setStorageError(true));
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const vals = await AsyncStorage.multiGet([K.lang, K.profile, K.plan, K.checks, K.forecast]);
        const m = Object.fromEntries(vals);
        const parse = (v: string | null | undefined) => (v ? JSON.parse(v) : null);
        const l = parse(m[K.lang]);
        if (l === 'en' || l === 'ur' || l === 'ps') setLangState(l);
        const saved = parse(m[K.plan]);
        const fp = saved?.plan ?? saved;
        if (fp && (!Array.isArray(fp.sections) || fp.sections.some((s: { items?: unknown }) => !Array.isArray(s.items)))) {
          throw new Error('Invalid stored plan');
        }
        setProfile(saved?.profile ?? parse(m[K.profile]));
        setPlan(fp);
        setChecks(parse(m[K.checks]) ?? {});
        setForecast(parse(m[K.forecast]));
      } catch {
        setStorageError(true);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    persist(K.lang, l);
  }, [persist]);

  const t = useCallback((k: TKey) => DICTS[lang][k] as string, [lang]);
  const steps = useCallback((h: 'flood' | 'earthquake') => DICTS[lang][`${h}_steps`], [lang]);

  const savePlan = useCallback((p: ProfileDraft, fp: FamilyPlan) => {
    setProfile(p);
    setPlan(fp);
    setChecks({});
    persist(K.profile, p);
    // Profile and generated plan are one atomic record, so they never disagree after a failed write.
    persist(K.plan, { profile: p, plan: fp });
    persist(K.checks, {});
  }, [persist]);

  const saveProfile = useCallback((p: ProfileDraft) => {
    setProfile(p);
    persist(K.profile, p);
  }, [persist]);

  const toggleCheck = useCallback((key: string) => {
    setChecks((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      persist(K.checks, next);
      return next;
    });
  }, [persist]);

  const deletePlan = useCallback(() => {
    setPlan(null);
    setChecks({});
    AsyncStorage.multiRemove([K.plan, K.checks]).catch(() => setStorageError(true));
  }, []);

  const saveForecast = useCallback((f: Forecast) => {
    setForecast(f);
    persist(K.forecast, f);
  }, [persist]);

  const value = useMemo<AppState>(
    () => ({
      ready, storageError, lang, rtl: isRtl(lang), setLang, t, steps, profile, plan, checks,
      savePlan, saveProfile, toggleCheck, deletePlan, forecast, saveForecast,
    }),
    [ready, storageError, lang, setLang, t, steps, profile, plan, checks, savePlan, saveProfile, toggleCheck, deletePlan, forecast, saveForecast],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp must be used inside AppProvider');
  return c;
}
