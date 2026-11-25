import type { FamilyPlan, FamilyProfile } from '@workspace/api-client-react';
import type { Lang } from './i18n';
import type { Forecast } from './weather';

export const K = {
  lang: 'as.lang',
  plan: 'as.plan',
  checks: 'as.checks',
  forecast: 'as.forecast',
  district: 'as.district',
};

export interface PlanRecord {
  profile: FamilyProfile;
  plan: FamilyPlan;
}

export class StorageFail extends Error {}

export function readRaw<T>(key: string): T | null {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    throw new StorageFail('read');
  }
  if (raw == null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new StorageFail('corrupt');
  }
}

export function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new StorageFail('write');
  }
}

export function remove(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    throw new StorageFail('write');
  }
}

const isNum = (v: unknown, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;

export function validProfile(p: unknown): p is FamilyProfile {
  if (!p || typeof p !== 'object') return false;
  const o = p as Record<string, unknown>;
  return (
    ['adults', 'children', 'elderly', 'disabled', 'pets'].every((k) => isNum(o[k], 30)) &&
    isNum(o.floor, 50) &&
    ['flood', 'earthquake', 'both'].includes(o.hazard as string) &&
    ['en', 'ur', 'ps'].includes(o.language as string)
  );
}

export function validPlan(p: unknown): p is FamilyPlan {
  if (!p || typeof p !== 'object') return false;
  const o = p as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    ['en', 'ur', 'ps'].includes(o.language as string) &&
    Array.isArray(o.sections) &&
    o.sections.every(
      (s) => s && typeof s.key === 'string' && typeof s.title === 'string' && Array.isArray(s.items) && s.items.every((i: unknown) => typeof i === 'string'),
    )
  );
}

/** Reads the atomic profile+plan record. Accepts legacy shapes. Throws StorageFail on corrupt data. */
export function readPlanRecord(): PlanRecord | null {
  const v = readRaw<unknown>(K.plan);
  if (v == null) return null;
  const o = v as Record<string, unknown>;
  if (validPlan(o.plan) && validProfile(o.profile)) return { plan: o.plan, profile: o.profile };
  if (validPlan(o)) {
    const legacyProfile = readRaw<unknown>('as.profile');
    if (validProfile(legacyProfile)) return { plan: o, profile: legacyProfile };
  }
  throw new StorageFail('corrupt');
}

export function readLang(): Lang {
  try {
    const v = readRaw<unknown>(K.lang);
    if (v === 'en' || v === 'ur' || v === 'ps') return v;
  } catch {
    /* fall through */
  }
  return 'ur';
}

export function readForecasts(): Record<string, Forecast> {
  const v = readRaw<unknown>(K.forecast);
  if (!v || typeof v !== 'object') return {};
  const out: Record<string, Forecast> = {};
  const add = (f: unknown) => {
    const x = f as Forecast;
    if (x && typeof x.districtId === 'string' && Array.isArray(x.days) && x.days.length === 7 && typeof x.total === 'number' && typeof x.fetchedAt === 'number')
      out[x.districtId] = x;
  };
  if ('districtId' in (v as object)) add(v);
  else Object.values(v as object).forEach(add);
  return out;
}
