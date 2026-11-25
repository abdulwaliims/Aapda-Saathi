import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGenerateFamilyPlan, type FamilyPlan } from '@workspace/api-client-react';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { Btn, Card, Header, Notice, Row, Stepper, T, bottomPad, tap } from '@/components/ui';
import { useApp, type ProfileDraft } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { LANG_NAMES, formatStamp, type Lang, type TKey } from '@/lib/i18n';
import { printCard } from '@/lib/printCard';

const EMPTY: ProfileDraft = { adults: 2, children: 0, elderly: 0, disabled: 0, pets: 0, floor: 0, hazard: 'both' };

export default function Plan() {
  const app = useApp();
  const { t, lang, plan, profile } = app;
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState(!plan);
  const [draft, setDraft] = useState<ProfileDraft>(profile ?? EMPTY);
  const [err, setErr] = useState<TKey | null>(null);
  const gen = useGenerateFamilyPlan();

  const members = draft.adults + draft.children + draft.elderly;

  const generate = (p: ProfileDraft) => {
    if (p.adults + p.children + p.elderly < 1) {
      setErr('needMember');
      return;
    }
    setErr(null);
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (offline) {
      setErr('needsInternet');
      return;
    }
    gen.mutate(
      { data: { ...p, language: lang } },
      {
        onSuccess: (fp) => {
          app.savePlan(p, fp);
          setEditing(false);
        },
        onError: (e) => {
          const status = (e as { status?: number } | null)?.status;
          setErr(status ? 'errPlanServer' : 'needsInternet');
        },
      },
    );
  };

  const set = (k: keyof ProfileDraft) => (n: number) => setDraft((d) => ({ ...d, [k]: n }));

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header title={t('planTitle')} />
      <KeyboardAwareScrollViewCompat
        bottomOffset={24}
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottomPad(insets.bottom), gap: 14 }}
      >
        {editing || !plan ? (
          <>
            <T size={16} color={c.mutedForeground}>{t('planIntro')}</T>
            <Card style={{ paddingVertical: 6 }}>
              <Stepper testID="adults" label={t('adults')} value={draft.adults} onChange={set('adults')} max={30} />
              <Stepper testID="children" label={t('children')} value={draft.children} onChange={set('children')} max={30} />
              <Stepper testID="elderly" label={t('elderly')} value={draft.elderly} onChange={set('elderly')} max={30} />
              <Stepper testID="disabled" label={t('disabled')} hint={t('disabledHint')} value={draft.disabled} onChange={set('disabled')} max={30} />
              <Stepper testID="pets" label={t('pets')} value={draft.pets} onChange={set('pets')} max={30} />
              <Stepper testID="floor" label={t('floor')} hint={t('floorHint')} value={draft.floor} onChange={set('floor')} max={50} />
            </Card>

            <T bold size={16}>{t('hazard')}</T>
            <Row gap={8}>
              {(['flood', 'earthquake', 'both'] as const).map((h) => {
                const active = draft.hazard === h;
                return (
                  <Pressable
                    key={h}
                    testID={`hz-${h}`}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      tap();
                      setDraft((d) => ({ ...d, hazard: h }));
                    }}
                    style={({ pressed }) => [
                      styles.seg,
                      { backgroundColor: active ? c.primary : c.card, borderColor: active ? c.primary : c.border, transform: [{ scale: pressed ? 0.97 : 1 }] },
                    ]}
                  >
                    <Feather name={h === 'flood' ? 'droplet' : h === 'earthquake' ? 'activity' : 'layers'} size={20} color={active ? c.primaryForeground : c.primary} />
                    <T bold size={15} center color={active ? c.primaryForeground : c.foreground}>{t(`hz_${h}`)}</T>
                  </Pressable>
                );
              })}
            </Row>

            {err ? <Notice tone={err === 'needsInternet' ? 'warn' : 'error'} body={t(err)} icon={err === 'needsInternet' ? 'wifi-off' : undefined} /> : null}
            {gen.isPending ? <GenSkeleton /> : null}

            <Btn
              testID="generate"
              label={gen.isPending ? t('generating') : plan ? t('regenerate') : t('generate')}
              icon="check-circle"
              disabled={gen.isPending || members < 1}
              onPress={() => generate(draft)}
            />
            {members < 1 ? <T size={13} color={c.riskHigh}>{t('needMember')}</T> : null}
            {plan ? <Btn variant="ghost" label={t('cancel')} onPress={() => { setEditing(false); setErr(null); }} testID="cancel-edit" /> : null}
            <Notice body={t('privacy')} icon="lock" />
          </>
        ) : (
          <PlanView
            plan={plan}
            onEdit={() => {
              setDraft(profile ?? EMPTY);
              setEditing(true);
            }}
            onRegenerate={() => profile && generate({ ...profile })}
            pending={gen.isPending}
            err={err}
          />
        )}
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function PlanView({
  plan, onEdit, onRegenerate, pending, err,
}: { plan: FamilyPlan; onEdit: () => void; onRegenerate: () => void; pending: boolean; err: TKey | null }) {
  const { t, lang, checks, toggleCheck, profile, deletePlan } = useApp();
  const c = useColors();
  const [printing, setPrinting] = useState(false);
  const [printErr, setPrintErr] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const pl = plan.language as Lang;
  const total = plan.sections.reduce((s, x) => s + x.items.length, 0);
  const done = plan.sections.reduce((s, x) => s + x.items.filter((_, i) => checks[`${plan.id}:${x.key}:${i}`]).length, 0);
  const pct = total ? done / total : 0;

  const doPrint = async () => {
    setPrinting(true);
    setPrintErr(false);
    try {
      await printCard(plan, profile);
    } catch {
      setPrintErr(true);
    } finally {
      setPrinting(false);
    }
  };

  const icons: Record<string, keyof typeof Feather.glyphMap> = {
    goBag: 'briefcase', evacuation: 'navigation', meetingPoint: 'map-pin', communication: 'phone',
  };

  return (
    <>
      <Card style={{ gap: 10, backgroundColor: c.primaryDeep, borderColor: c.primaryDeep }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T bold size={20} color={c.primaryForeground}>{t(`hz_${plan.hazard}`)}</T>
          <T bold size={20} lang="en" color={c.primaryForeground}>{`${done}/${total}`}</T>
        </Row>
        <View style={[styles.track, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
          <View style={[styles.fill, { width: `${Math.round(pct * 100)}%`, backgroundColor: c.primaryForeground }]} />
        </View>
        <T size={13} color={c.accent}>{`${t('createdOn')}: `}{formatStamp(Date.parse(plan.createdAt) || Date.now())}</T>
      </Card>

      {pl !== lang ? (
        <View style={{ gap: 8 }}>
          <Notice body={`${t('savedIn')} ${LANG_NAMES[lang][pl]}`} icon="globe" />
          <Btn variant="secondary" label={pending ? t('generating') : t('regenerateIn')} icon="refresh-cw" disabled={pending || !profile} onPress={onRegenerate} testID="regen-lang" />
        </View>
      ) : null}
      {err ? <Notice tone={err === 'needsInternet' ? 'warn' : 'error'} body={t(err)} /> : null}

      {plan.sections.map((s) => (
        <Card key={s.key} style={{ gap: 6 }}>
          <Row gap={10} style={{ marginBottom: 4 }}>
            <View style={[styles.secIcon, { backgroundColor: c.primarySoft }]}>
              <Feather name={icons[s.key] ?? 'list'} size={20} color={c.primary} />
            </View>
            <T bold size={18} lang={pl} style={{ flex: 1 }}>{s.title || t(`sec_${s.key}`)}</T>
          </Row>
          {s.items.map((item, i) => {
            const key = `${plan.id}:${s.key}:${i}`;
            const on = !!checks[key];
            return (
              <Pressable
                key={key}
                testID={`check-${s.key}-${i}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={item}
                onPress={() => {
                  tap();
                  toggleCheck(key);
                }}
                style={({ pressed }) => [styles.check, { backgroundColor: pressed ? c.primarySoft : 'transparent' }]}
              >
                <Row style={{ alignItems: 'flex-start' }} gap={12}>
                  <View style={[styles.box, { borderColor: on ? c.primary : c.input, backgroundColor: on ? c.primary : c.card }]}>
                    {on ? <Feather name="check" size={18} color={c.primaryForeground} /> : null}
                  </View>
                  <T size={16} lang={pl} color={on ? c.mutedForeground : c.foreground} style={[{ flex: 1 }, on && { textDecorationLine: 'line-through' }]}>
                    {item}
                  </T>
                </Row>
              </Pressable>
            );
          })}
        </Card>
      ))}

      <Btn label={printing ? t('printing') : t('print')} icon="printer" disabled={printing} onPress={doPrint} testID="print" />
      {printErr ? <Notice tone="error" body={t('printErr')} /> : null}
      <Btn variant="secondary" label={t('editDetails')} icon="edit-2" onPress={onEdit} testID="edit" />
      <Btn
        variant="ghost"
        label={confirmDel ? t('deleteConfirm') : t('deletePlan')}
        icon="trash-2"
        onPress={() => (confirmDel ? deletePlan() : setConfirmDel(true))}
        testID="delete"
      />
    </>
  );
}

function GenSkeleton() {
  const c = useColors();
  return (
    <View style={{ gap: 8 }}>
      {[0.9, 0.7, 0.8].map((w, i) => (
        <View key={i} style={{ height: 18, width: `${w * 100}%`, borderRadius: 9, backgroundColor: c.muted }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  seg: { flex: 1, minHeight: 72, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 6 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
  secIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  check: { borderRadius: 12, paddingVertical: 10, paddingHorizontal: 6, minHeight: 48 },
  box: { width: 28, height: 28, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
});
