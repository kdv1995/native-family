import '@/global.css';

import type React from 'react';

import { NAV_THEME } from '@/lib/theme';
import { ThemeProvider } from '@react-navigation/native';
import { PortalHost } from '@rn-primitives/portal';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useEffect } from 'react';

import { queryClient, persistOptions } from '@/lib/queryClient';
import { configureOnlineManager, useIsOnline } from '@/lib/netinfo';
import { fetchHouseholdForUser, fetchProfile } from '@/lib/api';
import { flushOutbox, getOutboxItems } from '@/lib/outbox';
import { supabase, hasSupabaseConfig } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export default function RootLayout() {
  const { colorScheme } = useColorScheme();

  return (
    <SafeAreaProvider>
      <ThemeProvider value={NAV_THEME[colorScheme ?? 'light']}>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <AppProviders>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="onboarding" options={{ title: 'Welcome' }} />
          </Stack>
          <PortalHost />
        </AppProviders>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppProviders({ children }: { children: React.ReactNode }) {
  const isOnline = useIsOnline();
  const {
    setSession,
    setProfile,
    setHousehold,
    setIsOnline,
    setOutboxLength,
    setSyncStatus,
    householdId,
    session,
  } = useAppStore();

  useEffect(() => configureOnlineManager(), []);

  useEffect(() => {
    setIsOnline(isOnline);
  }, [isOnline, setIsOnline]);

  useEffect(() => {
    getOutboxItems().then((items) => setOutboxLength(items.length));
  }, [setOutboxLength]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session ?? null);
      if (!session) {
        setProfile(null);
        setHousehold(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [setHousehold, setProfile, setSession]);

  useEffect(() => {
    if (!session) return;
    fetchProfile(session.user)
      .then((profile) => profile && setProfile(profile))
      .catch((error) => console.warn('Profile fetch failed', error));

    fetchHouseholdForUser(session.user.id)
      .then((result) => {
        if (result) setHousehold(result.householdId, result.householdName);
      })
      .catch((error) => console.warn('Household fetch failed', error));
  }, [session, setHousehold, setProfile]);

  useEffect(() => {
    if (!householdId || !isOnline) return;
    if (!hasSupabaseConfig) {
      setSyncStatus('idle');
      return;
    }
    setSyncStatus('syncing');
    flushOutbox(supabase, householdId, (items) => setOutboxLength(items.length))
      .then((queue) => {
        const hasFailed = queue.some((item) => item.status === 'failed');
        setSyncStatus(hasFailed ? 'error' : 'idle');
      })
      .catch(() => setSyncStatus('error'));
  }, [householdId, isOnline, setOutboxLength, setSyncStatus]);

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      {children}
    </PersistQueryClientProvider>
  );
}
