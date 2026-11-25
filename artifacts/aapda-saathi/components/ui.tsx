import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { LANGS, isRtl, type Lang } from '@/lib/i18n';

export const FONTS = {
  latin: 'Inter_400Regular',
  latinMedium: 'Inter_600SemiBold',
  latinBold: 'Inter_700Bold',
  naskh: 'NotoNaskhArabic_400Regular',
  naskhBold: 'NotoNaskhArabic_700Bold',
};

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

interface TProps {
  children: React.ReactNode;
  size?: number;
  bold?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
  /** Override language for text whose content is in a fixed language (e.g. saved plan). */
  lang?: Lang;
  center?: boolean;
  numberOfLines?: number;
}

export function T({ children, size = 16, bold, color, style, lang, center, numberOfLines }: TProps) {
  const app = useApp();
  const colors = useColors();
  const l = lang ?? app.lang;
  const rtl = isRtl(l);
  const fontFamily = rtl ? (bold ? FONTS.naskhBold : FONTS.naskh) : bold ? FONTS.latinBold : FONTS.latin;
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontFamily,
          fontSize: size,
          lineHeight: Math.round(size * (rtl ? 1.75 : 1.4)),
          color: color ?? colors.foreground,
          textAlign: center ? 'center' : rtl ? 'right' : 'left',
          writingDirection: rtl ? 'rtl' : 'ltr',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** Row helper that mirrors in RTL. */
export function Row({ children, style, gap = 12 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  const { rtl } = useApp();
  return <View style={[{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

interface BtnProps {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Feather.glyphMap;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Btn({ label, onPress, icon, variant = 'primary', disabled, testID, style }: BtnProps) {
  const c = useColors();
  const bg =
    variant === 'primary' ? c.primary : variant === 'danger' ? c.destructive : variant === 'secondary' ? c.primarySoft : 'transparent';
  const fg = variant === 'primary' || variant === 'danger' ? c.primaryForeground : c.primaryDeep;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: bg,
          borderColor: variant === 'ghost' ? c.border : 'transparent',
          opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      <Row gap={10} style={{ justifyContent: 'center' }}>
        {icon ? <Feather name={icon} size={20} color={fg} /> : null}
        <T bold size={16} color={fg} center>
          {label}
        </T>
      </Row>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>{children}</View>;
}

export function LangSwitch({ dark }: { dark?: boolean }) {
  const { lang, setLang } = useApp();
  const c = useColors();
  return (
    <View
      style={[styles.switch, { backgroundColor: dark ? 'rgba(255,245,244,0.14)' : c.primarySoft }]}
      accessibilityRole="tablist"
    >
      {LANGS.map((l) => {
        const active = l.code === lang;
        return (
          <Pressable
            key={l.code}
            testID={`lang-${l.code}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={l.label}
            onPress={() => {
              tap();
              setLang(l.code);
            }}
            style={({ pressed }) => [
              styles.switchItem,
              active && { backgroundColor: dark ? c.emergencyText : c.card },
              { opacity: pressed ? 0.75 : 1 },
            ]}
          >
            <Text
              style={{
                fontFamily: l.code === 'en' ? FONTS.latinMedium : FONTS.naskhBold,
                fontSize: l.code === 'en' ? 13 : 15,
                color: active ? (dark ? c.emergencyBg : c.primaryDeep) : dark ? c.emergencyText : c.mutedForeground,
              }}
            >
              {l.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Header({ title, back = true, dark }: { title?: string; back?: boolean; dark?: boolean }) {
  const insets = useSafeAreaInsets();
  const { t, rtl, storageError } = useApp();
  const c = useColors();
  const top = Platform.OS === 'web' ? Math.max(insets.top, 67) + 8 : insets.top + 8;
  const fg = dark ? c.emergencyText : c.primaryDeep;
  return (
    <View style={{ paddingTop: top, paddingHorizontal: 18, paddingBottom: 10, gap: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        {back ? (
          <Pressable
            testID="back"
            accessibilityRole="button"
            accessibilityLabel={t('back')}
            onPress={() => {
              tap();
              if (router.canGoBack()) router.back();
              else router.replace('/');
            }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.back,
              { backgroundColor: dark ? 'rgba(255,245,244,0.14)' : c.primarySoft, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Feather name={rtl ? 'chevron-right' : 'chevron-left'} size={24} color={fg} />
          </Pressable>
        ) : (
          <View />
        )}
        <LangSwitch dark={dark} />
      </Row>
      {title ? (
        <T bold size={28} color={fg}>
          {title}
        </T>
      ) : null}
      {storageError ? <Notice tone="warn" body={t('storageError')} icon="alert-triangle" /> : null}
    </View>
  );
}

export function Stepper({
  label, hint, value, onChange, max, testID,
}: { label: string; hint?: string; value: number; onChange: (n: number) => void; max: number; testID: string }) {
  const c = useColors();
  const btn = (icon: 'minus' | 'plus', next: number, dis: boolean) => (
    <Pressable
      testID={`${testID}-${icon}`}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${icon === 'plus' ? '+' : '-'}`}
      disabled={dis}
      onPress={() => {
        tap();
        onChange(next);
      }}
      style={({ pressed }) => [
        styles.stepBtn,
        { backgroundColor: icon === 'plus' ? c.primary : c.primarySoft, opacity: dis ? 0.35 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] },
      ]}
    >
      <Feather name={icon} size={22} color={icon === 'plus' ? c.primaryForeground : c.primaryDeep} />
    </Pressable>
  );
  return (
    <Row style={[styles.stepRow, { borderColor: c.border }]}>
      <View style={{ flex: 1 }}>
        <T bold size={16}>{label}</T>
        {hint ? <T size={13} color={c.mutedForeground}>{hint}</T> : null}
      </View>
      <Row gap={8}>
        {btn('minus', Math.max(0, value - 1), value <= 0)}
        <Text style={[styles.stepVal, { color: c.foreground }]} accessibilityLabel={`${label}: ${value}`}>
          {value}
        </Text>
        {btn('plus', Math.min(max, value + 1), value >= max)}
      </Row>
    </Row>
  );
}

export function Notice({
  tone = 'info', title, body, icon,
}: { tone?: 'info' | 'warn' | 'error'; title?: string; body: string; icon?: keyof typeof Feather.glyphMap }) {
  const c = useColors();
  const bg = tone === 'error' ? c.riskHighBg : tone === 'warn' ? c.riskMediumBg : c.primarySoft;
  const fg = tone === 'error' ? c.riskHigh : tone === 'warn' ? c.riskMedium : c.primaryDeep;
  return (
    <View style={[styles.notice, { backgroundColor: bg }]} accessibilityRole={tone === 'error' ? 'alert' : undefined}>
      <Row style={{ alignItems: 'flex-start' }}>
        <Feather name={icon ?? (tone === 'info' ? 'info' : 'alert-triangle')} size={20} color={fg} style={{ marginTop: 3 }} />
        <View style={{ flex: 1, gap: 2 }}>
          {title ? <T bold size={15} color={fg}>{title}</T> : null}
          <T size={14} color={c.foreground}>{body}</T>
        </View>
      </Row>
    </View>
  );
}

export const bottomPad = (bottomInset: number) => (Platform.OS === 'web' ? 34 : bottomInset) + 28;

const styles = StyleSheet.create({
  btn: { minHeight: 56, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12, justifyContent: 'center', borderWidth: 1.5 },
  card: { borderRadius: 18, borderWidth: 1, padding: 18 },
  switch: { flexDirection: 'row', borderRadius: 999, padding: 4, gap: 2 },
  switchItem: { minHeight: 38, minWidth: 54, paddingHorizontal: 10, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  back: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  stepRow: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  stepBtn: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepVal: { minWidth: 34, textAlign: 'center', fontSize: 22, fontFamily: 'Inter_700Bold' },
  notice: { borderRadius: 14, padding: 14 },
});
