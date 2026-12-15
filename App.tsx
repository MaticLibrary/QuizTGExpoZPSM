import 'react-native-gesture-handler';
import {
  Merriweather_700Bold,
  useFonts as useMerriweather,
} from '@expo-google-fonts/merriweather';
import {
  OpenSans_400Regular,
  useFonts as useOpenSans,
} from '@expo-google-fonts/open-sans';
import { NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import RootNavigator from './navigation/RootNavigator';
import WelcomeScreen from './screens/WelcomeScreen';
import { acceptTerms, hasAcceptedTerms } from './storage/storage';
import { initializeOfflineMode } from './api/offline';

export default function App() {
  const [accepted, setAccepted] = useState<boolean | null>(null);
  const [merriweatherReady] = useMerriweather({ Merriweather_700Bold });
  const [openSansReady] = useOpenSans({ OpenSans_400Regular });

  useEffect(() => {
    void initializeOfflineMode().catch(() => undefined);

    let cancelled = false;
    const startupTimeout = setTimeout(() => {
      if (!cancelled) setAccepted(false);
    }, 3000);

    hasAcceptedTerms()
      .then((value) => {
        if (!cancelled) {
          clearTimeout(startupTimeout);
          setAccepted(value);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearTimeout(startupTimeout);
          setAccepted(false);
        }
      });

    return () => {
      cancelled = true;
      clearTimeout(startupTimeout);
    };
  }, []);

  async function handleAccept() {
    await acceptTerms();
    setAccepted(true);
  }

  if (accepted === null || !merriweatherReady || !openSansReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#1d4f83" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      {accepted ? (
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      ) : (
        <WelcomeScreen onAccept={handleAccept} />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
});
