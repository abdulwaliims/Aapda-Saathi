import { router } from 'expo-router';
import { View } from 'react-native';
import { Btn, Header, T } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';

export default function NotFoundScreen() {
  const { t } = useApp();
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header title={t('appName')} />
      <View style={{ padding: 18, gap: 14 }}>
        <T size={17} color={c.mutedForeground}>404</T>
        <Btn label={t('back')} icon="home" onPress={() => router.replace('/')} />
      </View>
    </View>
  );
}
