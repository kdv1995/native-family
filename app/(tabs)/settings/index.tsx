import { ListItem } from '@/components/ListItem';
import { OfflineBanner } from '@/components/OfflineBanner';
import { Screen } from '@/components/Screen';
import { SyncChip } from '@/components/SyncChip';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  fetchProfile,
  generateInviteCode,
  listMembers,
  signOut as supabaseSignOut,
  upsertProfile,
} from '@/lib/api';
import { fetchHouseholdForUser } from '@/lib/api';
import { flushOutbox } from '@/lib/outbox';
import { supabase, hasSupabaseConfig } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';
import type { HouseholdMember } from '@/lib/types';
import { useQuery } from '@tanstack/react-query';
import { Redirect, useRouter } from 'expo-router';
import { queryClient } from '@/lib/queryClient';
import { useEffect, useState } from 'react';
import { Alert, Share, View } from 'react-native';

export default function SettingsScreen() {
  const router = useRouter();
  const session = useAppStore((state) => state.session);
  const householdId = useAppStore((state) => state.householdId);
  const householdName = useAppStore((state) => state.householdName);
  const setHousehold = useAppStore((state) => state.setHousehold);
  const profile = useAppStore((state) => state.profile);
  const setProfile = useAppStore((state) => state.setProfile);
  const syncStatus = useAppStore((state) => state.syncStatus);
  const setSyncStatus = useAppStore((state) => state.setSyncStatus);
  const setOutboxLength = useAppStore((state) => state.setOutboxLength);
  const resetStore = useAppStore((state) => state.reset);
  const isOnline = useAppStore((state) => state.isOnline);

  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (profile?.display_name) {
      setDisplayName(profile.display_name);
    }
  }, [profile?.display_name]);

  const { data: members = [] } = useQuery({
    queryKey: ['members', householdId],
    queryFn: () => listMembers(householdId || ''),
    enabled: Boolean(householdId && hasSupabaseConfig),
  });

  useEffect(() => {
    if (!session || !hasSupabaseConfig) return;
    fetchProfile(session.user)
      .then((result) => result && setProfile(result))
      .catch(() => null);

    fetchHouseholdForUser(session.user.id)
      .then((data) => {
        if (data) setHousehold(data.householdId, data.householdName);
      })
      .catch(() => null);
  }, [session, setHousehold, setProfile]);

  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (!householdId) return <Redirect href="/onboarding" />;

  const handleSaveProfile = async () => {
    if (!displayName.trim()) return;
    setSavingProfile(true);
    try {
      await upsertProfile({ id: session.user.id, display_name: displayName.trim() });
      setProfile({ id: session.user.id, display_name: displayName.trim() });
      Alert.alert('Saved', 'Profile updated');
    } catch (error) {
      Alert.alert('Could not save', error instanceof Error ? error.message : 'Try again later.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleGenerateInvite = async () => {
    if (!householdId || !session) return;
    try {
      const code = await generateInviteCode({ householdId, userId: session.user.id });
      setInviteCode(code.code);
      Share.share({ message: `Join my household with this code: ${code.code}` });
    } catch (error) {
      Alert.alert(
        'Invite failed',
        error instanceof Error
          ? error.message
          : 'Check your Supabase configuration or try again later.'
      );
    }
  };

  const handleSync = async () => {
    if (!householdId) return;
    if (!hasSupabaseConfig) {
      Alert.alert('Add Supabase keys', 'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }
    setSyncStatus('syncing');
    try {
      const queue = await flushOutbox(supabase, householdId, (items) => setOutboxLength(items.length));
      const hasFailed = queue.some((item) => item.status === 'failed');
      setSyncStatus(hasFailed ? 'error' : 'idle');
    } catch (error) {
      setSyncStatus('error');
      Alert.alert('Sync failed', error instanceof Error ? error.message : 'Try again later.');
    }
  };

  const handleSignOut = async () => {
    await supabaseSignOut();
    queryClient.clear();
    resetStore();
    router.replace('/(auth)/sign-in');
  };

  return (
    <Screen scroll>
      <OfflineBanner />
      <Text className="text-2xl font-bold text-foreground">Settings</Text>
      <View className="rounded-xl border border-border/60 bg-card p-4 shadow-sm">
        <Text className="text-lg font-semibold text-foreground">Profile</Text>
        <Input value={displayName} onChangeText={setDisplayName} placeholder="Display name" />
        <Button disabled={savingProfile} onPress={handleSaveProfile} className="mt-2">
          <Text>{savingProfile ? 'Saving…' : 'Save'}</Text>
        </Button>
      </View>

      <View className="rounded-xl border border-border/60 bg-card p-4 shadow-sm">
        <Text className="text-lg font-semibold text-foreground">Household</Text>
        <ListItem
          title={householdName || 'Household'}
          subtitle={`Members: ${members.length || 1}`}
        />
        {members.map((member: HouseholdMember & { display_name?: string }) => (
          <ListItem
            key={member.user_id}
            title={member.display_name || 'Member'}
            subtitle={member.role}
            right={<Text className="text-muted-foreground">{member.role}</Text>}
          />
        ))}
        <Button variant="secondary" className="mt-3" onPress={handleGenerateInvite} disabled={!hasSupabaseConfig}>
          <Text>Generate invite code</Text>
        </Button>
        {inviteCode ? (
          <Text className="text-sm text-muted-foreground">Last code: {inviteCode}</Text>
        ) : null}
      </View>

      <View className="rounded-xl border border-border/60 bg-card p-4 shadow-sm">
        <Text className="text-lg font-semibold text-foreground">Sync</Text>
        <View className="flex-row items-center justify-between">
          <SyncChip />
          <Button variant="outline" onPress={handleSync} disabled={!isOnline}>
            <Text>Sync now</Text>
          </Button>
        </View>
        {!hasSupabaseConfig ? (
          <Text className="text-xs text-muted-foreground">
            Add Supabase keys to enable syncing.
          </Text>
        ) : null}
      </View>

      <Button variant="destructive" onPress={handleSignOut}>
        <Text>Sign out</Text>
      </Button>
    </Screen>
  );
}
