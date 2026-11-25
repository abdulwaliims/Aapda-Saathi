import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, Row, T, bottomPad, tap } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';

type H = 'flood' | 'earthquake';

export default function Emergency() {
  const { t, steps } = useApp();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [hazard, setHazard] = useState<H>('flood');
  const [callErr, setCallErr] = useState(false);

  const call = async (n: string) => {
    tap();
    setCallErr(false);
    try {
      await Linking.openURL(`tel:${n}`);
    } catch {
      setCallErr(true);
    }
  };

  const fg = c.emergencyText;

  return (
    <View style={{ flex: 1, backgroundColor: c.emergencyBg }}>
      <StatusBar style="light" />
      <Header title={t('emTitle')} dark />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottomPad(insets.bottom), gap: 16 }}>
        <T size={16} color={fg}>{t('emChoose')}</T>
        <Row gap={10}>
          {(['flood', 'earthquake'] as H[]).map((h) => {
            const active = hazard === h;
            return (
              <Pressable
                key={h}
                testID={`em-${h}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  tap();
                  setHazard(h);
                }}
                style={({ pressed }) => [
                  styles.toggle,
                  { backgroundColor: active ? fg : c.emergencyCard, borderColor: fg, transform: [{ scale: pressed ? 0.97 : 1 }] },
                ]}
              >
                <Feather name={h === 'flood' ? 'droplet' : 'activity'} size={22} color={active ? c.emergencyBg : fg} />
                <T bold size={18} color={active ? c.emergencyBg : fg}>{t(h === 'flood' ? 'emFlood' : 'emEarthquake')}</T>
              </Pressable>
            );
          })}
        </Row>

        <T bold size={20} color={fg}>{t('emSteps')}</T>
        <View style={{ gap: 10 }} accessibilityRole="list">
          {steps(hazard).map((s, i) => (
            <Row key={`${hazard}-${i}`} gap={14} style={[styles.step, { backgroundColor: c.emergencyCard }]}>
              <View style={[styles.num, { backgroundColor: fg }]}>
                <T bold size={20} color={c.emergencyBg} center>{String(i + 1)}</T>
              </View>
              <T bold={i === 0} size={18} color={fg} style={{ flex: 1 }}>{s}</T>
            </Row>
          ))}
        </View>

        {[
          { n: '1122', title: t('call1122'), sub: t('call1122Sub') },
          { n: '1700', title: t('call1700'), sub: t('call1700Sub') },
        ].map((b) => (
          <Pressable
            key={b.n}
            testID={`call-${b.n}`}
            accessibilityRole="button"
            accessibilityLabel={b.title}
            onPress={() => call(b.n)}
            style={({ pressed }) => [styles.call, { backgroundColor: fg, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <Row gap={14}>
              <View style={[styles.phone, { backgroundColor: c.emergencyBg }]}>
                <Feather name="phone-call" size={26} color={fg} />
              </View>
              <View style={{ flex: 1 }}>
                <T bold size={20} color={c.emergencyBg}>{b.title}</T>
                <T size={14} color={c.emergencyCard}>{b.sub}</T>
              </View>
            </Row>
          </Pressable>
        ))}

        <T size={14} color={fg} style={{ opacity: 0.92 }}>{t('callNote')}</T>
        {callErr ? (
          <View style={[styles.err, { borderColor: fg }]} accessibilityRole="alert">
            <T bold size={15} color={fg}>{t('callFail')}</T>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: { flex: 1, minHeight: 60, borderRadius: 16, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  step: { borderRadius: 16, padding: 14, alignItems: 'flex-start' },
  num: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  call: { minHeight: 80, borderRadius: 20, padding: 14, justifyContent: 'center' },
  phone: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  err: { borderWidth: 2, borderRadius: 14, padding: 12 },
});
