import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { FamilyPlan, FamilyProfile } from '@workspace/api-client-react';
import { DICTS, isRtl, type Lang, type TKey } from '@/lib/i18n';
import { K, readLang, readPlanRecord, readRaw, remove, write, type PlanRecord } from '@/lib/storage';

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: TKey) => string;
  steps: (h: 'flood' | 'earthquake') => string[];
  record: PlanRecord | null;
  checks: Record<string, boolean>;
  storageError: boolean;
  flagStorageError: () => void;
  savePlan: (profile: FamilyProfile, plan: FamilyPlan) => void;
  toggleCheck: (id: string) => void;
  deletePlan: () => void;
}

const AppCtx = createContext<Ctx | null>(null);

function initial() {
  let storageError = false;
  let record: PlanRecord | null = null;
  let checks: Record<string, boolean> = {};
  try {
    record = readPlanRecord();
  } catch {
    storageError = true;
  }
  try {
    const c = readRaw<unknown>(K.checks);
    if (c && typeof c === 'object' && !Array.isArray(c)) checks = c as Record<string, boolean>;
  } catch {
    storageError = true;
  }
  return { storageError, record, checks, lang: readLang() };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [init] = useState(initial);
  const [lang, setLangState] = useState<Lang>(init.lang);
  const [record, setRecord] = useState(init.record);
  const [checks, setChecks] = useState(init.checks);
  const [storageError, setStorageError] = useState(init.storageError);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl(lang) ? 'rtl' : 'ltr';
  }, [lang]);

  const safe = useCallback((fn: () => void) => {
    try {
      fn();
      return true;
    } catch {
      setStorageError(true);
      return false;
    }
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    safe(() => write(K.lang, l));
  }, [safe]);

  const savePlan = useCallback((profile: FamilyProfile, plan: FamilyPlan) => {
    setRecord({ profile, plan });
    setChecks({});
    safe(() => {
      write(K.plan, { profile, plan });
      write(K.checks, {});
    });
  }, [safe]);

  const toggleCheck = useCallback((id: string) => {
    setChecks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      safe(() => write(K.checks, next));
      return next;
    });
  }, [safe]);

  const deletePlan = useCallback(() => {
    setRecord(null);
    setChecks({});
    safe(() => {
      remove(K.plan);
      remove(K.checks);
    });
  }, [safe]);

  const value = useMemo<Ctx>(() => {
    const d = DICTS[lang];
    return {
      lang, setLang, record, checks, storageError, savePlan, toggleCheck, deletePlan,
      flagStorageError: () => setStorageError(true),
      t: (k) => d[k] as string,
      steps: (h) => (h === 'flood' ? d.flood_steps : d.earthquake_steps),
    };
  }, [lang, setLang, record, checks, storageError, savePlan, toggleCheck, deletePlan]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside provider');
  return c;
}
