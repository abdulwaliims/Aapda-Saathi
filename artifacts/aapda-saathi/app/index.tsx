import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, Row, T, bottomPad, tap } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';

type Action = {
  id: string;
  title: string;
  sub: string;
  icon: keyof typeof Feather.glyphMap;
  href: '/flood' | '/plan' | '/emergency';
  tone: 'blue' | 'white' | 'red';
};

export default function Home() {
  const { t, rtl, plan } = useApp();
  const c = useColors();
  const insets = useSafeAreaInsets();

  const actions: Action[] = [
    { id: 'flood', title: t('homeFlood'), sub: t('homeFloodSub'), icon: 'cloud-rain', href: '/flood', tone: 'blue' },
    { id: 'plan', title: plan ? t('homePlanSaved') : t('homePlan'), sub: t('homePlanSub'), icon: 'clipboard', href: '/plan', tone: 'white' },
    { id: 'emergency', title: t('homeEmergency'), sub: t('homeEmergencySub'), icon: 'alert-octagon', href: '/emergency', tone: 'red' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header back={false} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottomPad(insets.bottom), gap: 14 }}>
        <View style={[styles.hero, { backgroundColor: c.primaryDeep }]}>
          <View style={[styles.wave, { backgroundColor: c.primary }]} />
          <View style={[styles.wave2, { backgroundColor: c.primary }]} />
          <Row gap={14}>
            <Image source={require('@/assets/images/saathi-icon.png')} style={styles.logo} contentFit="cover" />
            <View style={{ flex: 1 }}>
              <T bold size={30} color={c.primaryForeground}>{t('appName')}</T>
              <T size={14} color={c.accent}>{t('appNameSub')}</T>
            </View>
          </Row>
          <T size={18} color={c.primaryForeground} style={{ marginTop: 14 }}>{t('tagline')}</T>
        </View>

        {actions.map((a) => {
          const red = a.tone === 'red';
          const blue = a.tone === 'blue';
          const bg = red ? c.destructive : blue ? c.primary : c.card;
          const fg = red || blue ? c.primaryForeground : c.primaryDeep;
          return (
            <Pressable
              key={a.id}
              testID={`home-${a.id}`}
              accessibilityRole="button"
              accessibilityLabel={a.title}
              onPress={() => {
                tap();
                router.push(a.href);
              }}
              style={({ pressed }) => [
                styles.action,
                { backgroundColor: bg, borderColor: a.tone === 'white' ? c.border : bg, transform: [{ scale: pressed ? 0.98 : 1 }], opacity: pressed ? 0.92 : 1 },
              ]}
            >
              <Row gap={16}>
                <View style={[styles.iconWrap, { backgroundColor: red || blue ? 'rgba(255,255,255,0.16)' : c.primarySoft }]}>
                  <Feather name={a.icon} size={28} color={fg} />
                </View>
                <View style={{ flex: 1 }}>
                  <T bold size={19} color={fg}>{a.title}</T>
                  <T size={14} color={red || blue ? c.primaryForeground : c.mutedForeground} style={{ opacity: 0.9 }}>{a.sub}</T>
                </View>
                <Feather name={rtl ? 'chevron-left' : 'chevron-right'} size={24} color={fg} />
              </Row>
            </Pressable>
          );
        })}

        <Row gap={10} style={{ paddingHorizontal: 4, marginTop: 4 }}>
          <Feather name="wifi-off" size={16} color={c.mutedForeground} />
          <T size={14} color={c.mutedForeground} style={{ flex: 1 }}>{t('homeOffline')}</T>
        </Row>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, padding: 20, overflow: 'hidden' },
  wave: { position: 'absolute', width: 260, height: 260, borderRadius: 130, right: -90, bottom: -170, opacity: 0.45 },
  wave2: { position: 'absolute', width: 180, height: 180, borderRadius: 90, left: -60, bottom: -140, opacity: 0.3 },
  logo: { width: 60, height: 60, borderRadius: 16 },
  action: { minHeight: 96, borderRadius: 20, padding: 16, borderWidth: 1.5, justifyContent: 'center' },
  iconWrap: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
