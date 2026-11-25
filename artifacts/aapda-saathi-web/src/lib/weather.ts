export interface Forecast {
  districtId: string;
  days: { date: string; mm: number }[];
  total: number;
  fetchedAt: number;
}

export type Risk = 'low' | 'medium' | 'high';
export type WeatherErrorKind = 'timeout' | 'network' | 'server';

export class WeatherError extends Error {
  constructor(public kind: WeatherErrorKind) {
    super(kind);
  }
}

export const riskOf = (total: number): Risk => (total >= 100 ? 'high' : total >= 50 ? 'medium' : 'low');
export const STALE_MS = 6 * 60 * 60 * 1000;

async function once(url: string, timeoutMs: number) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new WeatherError('server');
    return await res.json();
  } catch (e) {
    if (e instanceof WeatherError) throw e;
    if ((e as Error)?.name === 'AbortError') throw new WeatherError('timeout');
    throw new WeatherError('network');
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchForecast(districtId: string, lat: number, lon: number): Promise<Forecast> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&daily=precipitation_sum&timezone=Asia%2FKarachi&forecast_days=7`;
  let json: { daily?: { time?: string[]; precipitation_sum?: (number | null)[] } } | undefined;
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      json = await once(url, 12000);
      break;
    } catch (e) {
      lastErr = e;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 800));
    }
  }
  if (!json) throw lastErr instanceof WeatherError ? lastErr : new WeatherError('network');
  const time = json.daily?.time ?? [];
  const p = json.daily?.precipitation_sum ?? [];
  // Unknown precipitation is not zero rainfall: never turn missing data into a low-risk result.
  if (time.length !== 7 || p.length !== 7 ||
    time.some(date => typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) ||
    p.some(value => typeof value !== 'number' || !Number.isFinite(value) || value < 0)) {
    throw new WeatherError('server');
  }
  const days = time.map((date, i) => ({ date, mm: p[i] as number }));
  const total = Math.round(days.reduce((s, d) => s + d.mm, 0) * 10) / 10;
  return { districtId, days, total, fetchedAt: Date.now() };
}
