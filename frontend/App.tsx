import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { clearLegacyApiOverride } from './src/config';
import RootNavigator from './src/navigation/RootNavigator';
import { AuthProvider } from './src/store/auth';

export default function App() {
  const [ready, setReady] = useState(false);

  // `.env` is authoritative: drop any override persisted by older versions,
  // then let the app start with the baked URL.
  useEffect(() => {
    let alive = true;
    (async () => {
      await clearLegacyApiOverride();
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
