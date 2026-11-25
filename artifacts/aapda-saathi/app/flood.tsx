import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, FONTS, Header, Notice, Row, T, bottomPad, tap } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { KP_DISTRICTS, OTHER_CITIES, findDistrict, type District } from '@/lib/districts';
import { formatStamp, weekdayOf, type TKey } from '@/lib/i18n';
import { STALE_MS, WeatherError, fetchForecast, riskOf, type Forecast } from '@/lib/weather';

export default function Flood() {
  const { t, lang, forecast: saved, saveForecast } = useApp();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [picking, setPicking] = useState(!saved);
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState<District | undefined>(saved ? findDistrict(saved.districtId) : undefined);
  const [fresh, setFresh] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<TKey | null>(null);

  const load = useCallback(
    async (d: District) => {
      setLoading(true);
      setErr(null);
      try {
        const f = await fetchForecast(d.id, d.lat, d.lon);
        setFresh(f);
        saveForecast(f);
      } catch (e) {
        const kind = e instanceof WeatherError ? e.kind : 'network';
        setErr(kind === 'timeout' ? 'errTimeout' : kind === 'server' ? 'errServer' : 'errNetwork');
      } finally {
        setLoading(false);
      }
    },
    [saveForecast],
  );

  const choose = (d: District) => {
    setDistrict(d);
    setPicking(false);
    setFresh(null);
    load(d);
  };

  const name = (d: District) => (lang === 'en' ? d.en : d.ur);
  const q = query.trim().toLowerCase();
  const filter = (list: District[]) => list.filter((d) => !q || d.en.toLowerCase().includes(q) || d.ur.includes(query.trim()));
  const kp = useMemo(() => filter(KP_DISTRICTS), [q, query]); // eslint-disable-line react-hooks/exhaustive-deps
  const other = useMemo(() => filter(OTHER_CITIES), [q, query]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown: Forecast | null = fresh?.districtId === district?.id && fresh
    ? fresh : (saved && district && saved.districtId === district.id ? saved : null);
  const isCached = !fresh && !!shown;
  const isStale = !!shown && Date.now() - shown.fetchedAt > STALE_MS;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header title={t('floodTitle')} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottomPad(insets.bottom), gap: 14 }}
      >
        {picking ? (
          <>
            <T size={16} color={c.mutedForeground}>{t('floodIntro')}</T>
            <Row gap={10} style={[styles.search, { backgroundColor: c.card, borderColor: c.input }]}>
              <Feather name="search" size={20} color={c.mutedForeground} />
              <TextInput
                testID="district-search"
                value={query}
                onChangeText={setQuery}
                placeholder={t('search')}
                placeholderTextColor={c.mutedForeground}
                style={[styles.input, { color: c.foreground, fontFamily: lang === 'en' ? FONTS.latin : FONTS.naskh, textAlign: lang === 'en' ? 'left' : 'right' }]}
                returnKeyType="search"
              />
            </Row>
            {[{ title: t('kp'), list: kp }, { title: t('other'), list: other }].map((g) =>
              g.list.length ? (
                <View key={g.title} style={{ gap: 8 }}>
                  <T bold size={14} color={c.primary} style={{ marginTop: 6 }}>{g.title}</T>
                  <View style={[styles.list, { backgroundColor: c.card, borderColor: c.border }]}>
                    {g.list.map((d, i) => (
                      <Pressable
                        key={d.id}
                        testID={`district-${d.id}`}
                        accessibilityRole="button"
                        accessibilityLabel={`${d.en} ${d.ur}`}
                        onPress={() => {
                          tap();
                          choose(d);
                        }}
                        style={({ pressed }) => [
                          styles.item,
                          { borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: c.border, backgroundColor: pressed ? c.primarySoft : 'transparent' },
                        ]}
                      >
                        <Row>
                          <Feather name="map-pin" size={18} color={c.primary} />
                          <T size={17} style={{ flex: 1 }}>{name(d)}</T>
                          {lang !== 'en' ? <T size={13} lang="en" color={c.mutedForeground}>{d.en}</T> : d.province ? <T size={13} color={c.mutedForeground}>{d.province}</T> : null}
                        </Row>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null,
            )}
            {!kp.length && !other.length ? <Notice body={t('noMatch')} icon="search" /> : null}
          </>
        ) : district ? (
          <>
            <Card style={{ gap: 10 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row gap={10} style={{ flex: 1 }}>
                  <Feather name="map-pin" size={22} color={c.primary} />
                  <T bold size={22} style={{ flex: 1 }}>{name(district)}</T>
                </Row>
                <Pressable
                  testID="change-district"
                  onPress={() => {
                    tap();
                    setPicking(true);
                  }}
                  style={({ pressed }) => [styles.chip, { backgroundColor: c.primarySoft, opacity: pressed ? 0.7 : 1 }]}
                >
                  <T bold size={13} color={c.primaryDeep}>{t('changeDistrict')}</T>
                </Pressable>
              </Row>
              {shown ? (
                <Row gap={8} style={{ flexWrap: 'wrap' }}>
                  <View style={[styles.tag, { backgroundColor: isCached ? c.riskMediumBg : c.primarySoft }]}>
                    <T size={12} bold color={isCached ? c.riskMedium : c.primaryDeep}>{isCached ? t('cached') : t('updated')}</T>
                  </View>
                  <T size={13} lang="en" color={c.mutedForeground}>{formatStamp(shown.fetchedAt)}</T>
                </Row>
              ) : null}
            </Card>

            {loading ? <SkeletonBlock /> : null}
            {err && !loading ? (
              <View style={{ gap: 10 }}>
                <Notice tone="error" body={t(err)} />
                <Btn label={t('retry')} icon="refresh-cw" onPress={() => load(district)} testID="retry" />
              </View>
            ) : null}

            {shown && !loading ? <ForecastView f={shown} /> : null}
            {shown && isCached ? <Notice tone={isStale ? 'warn' : 'info'} body={isStale ? t('stale') : t('cachedNote')} icon="clock" /> : null}
            {shown && !loading ? <Btn variant="ghost" label={t('refresh')} icon="refresh-cw" onPress={() => load(district)} testID="refresh" /> : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function ForecastView({ f }: { f: Forecast }) {
  const { t, lang, rtl } = useApp();
  const c = useColors();
  const risk = riskOf(f.total);
  const col = risk === 'high' ? c.riskHigh : risk === 'medium' ? c.riskMedium : c.riskLow;
  const bg = risk === 'high' ? c.riskHighBg : risk === 'medium' ? c.riskMediumBg : c.riskLowBg;
  const max = Math.max(10, ...f.days.map((d) => d.mm));

  return (
    <>
      <View style={[styles.risk, { backgroundColor: bg, borderColor: col }]}>
        <T size={14} color={c.mutedForeground}>{t('riskLabel')}</T>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <T bold size={34} color={col}>{t(`risk_${risk}`)}</T>
          <View style={{ alignItems: rtl ? 'flex-start' : 'flex-end' }}>
            <T bold size={26} lang="en" color={c.foreground}>{f.total.toFixed(1)}</T>
            <T size={12} color={c.mutedForeground}>{t('mm')} · {t('total7')}</T>
          </View>
        </Row>
        <View style={[styles.todo, { backgroundColor: c.card }]}>
          <T bold size={15} color={c.primaryDeep}>{t('todo')}</T>
          <T size={16}>{t(`todo_${risk}`)}</T>
        </View>
      </View>

      <Card style={{ gap: 12 }}>
        <T bold size={17}>{t('chartTitle')}</T>
        <View style={[styles.chart, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          {f.days.map((d) => {
            const h = Math.max(3, (d.mm / max) * 130);
            return (
              <View
                key={d.date}
                style={styles.barCol}
                accessible
                accessibilityLabel={`${weekdayOf(d.date, lang)} ${d.date}: ${d.mm.toFixed(1)} ${t('mm')}`}
              >
                <T size={11} lang="en" center color={c.foreground}>{d.mm.toFixed(1)}</T>
                <View style={[styles.bar, { height: h, backgroundColor: d.mm >= 25 ? c.primaryDeep : c.primary }]} />
                <T size={11} center color={c.mutedForeground} numberOfLines={1}>{weekdayOf(d.date, lang)}</T>
                <T size={10} lang="en" center color={c.mutedForeground}>{d.date.slice(8)}</T>
              </View>
            );
          })}
        </View>
        <T size={12} color={c.mutedForeground}>{t('source')}</T>
      </Card>

      <Notice tone="warn" title={t('heuristicTitle')} body={`${t('heuristic')}\n\n${t('thresholds')}`} icon="info" />
    </>
  );
}

function SkeletonBlock() {
  const { t } = useApp();
  const c = useColors();
  return (
    <View style={{ gap: 12 }} accessibilityLabel={t('loading')}>
      <View style={[styles.skel, { height: 140, backgroundColor: c.muted }]} />
      <View style={[styles.skel, { height: 200, backgroundColor: c.muted }]} />
      <T size={14} color={c.mutedForeground} center>{t('loading')}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, minHeight: 54 },
  input: { flex: 1, fontSize: 17, minHeight: 50 },
  list: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  item: { minHeight: 56, paddingHorizontal: 16, justifyContent: 'center' },
  chip: { borderRadius: 999, paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  risk: { borderRadius: 20, borderWidth: 2, padding: 18, gap: 8 },
  todo: { borderRadius: 14, padding: 14, marginTop: 6, gap: 4 },
  chart: { alignItems: 'flex-end', justifyContent: 'space-between', gap: 4, paddingTop: 8 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  bar: { width: '70%', maxWidth: 34, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  skel: { borderRadius: 18, opacity: 0.8 },
});
