import { Screen } from '@/components/Screen';
import { OfflineBanner } from '@/components/OfflineBanner';
import { InfoBanner } from '@/components/InfoBanner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  createHousehold,
  joinHouseholdWithCode,
  listHouseholdsForUser,
} from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { hasSupabaseConfig } from '@/lib/supabase';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

export default function OnboardingScreen() {
  const router = useRouter();
  const session = useAppStore((state) => state.session);
  const setHousehold = useAppStore((state) => state.setHousehold);
  const isOnline = useAppStore((state) => state.isOnline);
  const [householdName, setHouseholdName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const { data: households = [], isLoading: householdsLoading } = useQuery({
    queryKey: ['user-households', session?.user?.id],
    queryFn: () => listHouseholdsForUser(session!.user.id),
    enabled: Boolean(session && hasSupabaseConfig),
  });

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  const handleCreate = async () => {
    if (!hasSupabaseConfig) {
      Alert.alert('Add Supabase keys', 'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }
    setLoading(true);
    try {
      const household = await createHousehold({ name: householdName, userId: session.user.id });
      setHousehold(household.id, household.name);
      setFeedback({ type: 'success', message: 'Household created. Taking you to the app…' });
      router.replace('/(tabs)');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not create household.';
      setFeedback({ type: 'error', message });
      Alert.alert('Create household failed', message);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!hasSupabaseConfig) {
      Alert.alert('Add Supabase keys', 'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }
    setLoading(true);
    try {
      const householdId = await joinHouseholdWithCode({
        code: inviteCode.trim(),
        userId: session.user.id,
      });
      setHousehold(householdId, null);
      setFeedback({ type: 'success', message: 'Joined household. Loading app…' });
      router.replace('/(tabs)');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not join with that code.';
      setFeedback({ type: 'error', message });
      Alert.alert('Join failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        className="flex-1 gap-6">
        <OfflineBanner />
        {!hasSupabaseConfig ? (
          <InfoBanner
            type="error"
            message="Add Supabase keys in .env or app config before creating or joining a household."
          />
        ) : null}
        {feedback ? <InfoBanner type={feedback.type} message={feedback.message} /> : null}
        {session && households.length ? (
          <View className="gap-3 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
            <Text className="text-lg font-semibold text-foreground">Continue with a household</Text>
            {householdsLoading ? (
              <Text className="text-muted-foreground">Loading your households…</Text>
            ) : (
              households.map((household) => (
                <View
                  key={household.householdId}
                  className="flex-row items-center justify-between rounded-lg border border-border/50 px-3 py-2">
                  <View className="flex-1">
                    <Text className="font-semibold text-foreground">
                      {household.householdName || 'Household'}
                    </Text>
                    <Text className="text-xs text-muted-foreground">Tap to resume</Text>
                  </View>
                  <Button
                    variant="secondary"
                    onPress={() => {
                      setHousehold(household.householdId, household.householdName);
                      router.replace('/(tabs)');
                    }}>
                    <Text>Open</Text>
                  </Button>
                </View>
              ))
            )}
          </View>
        ) : null}
        <View className="gap-2">
          <Text className="text-2xl font-bold text-foreground">Set up your household</Text>
          <Text className="text-muted-foreground">
            Create your household or join using an invite code from a family member.
          </Text>
        </View>

        <View className="gap-3 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
          <Text className="text-lg font-semibold text-foreground">Create household</Text>
          <Input
            placeholder="Household name"
            value={householdName}
            onChangeText={setHouseholdName}
          />
          <Button
            disabled={!householdName || loading || !isOnline || !hasSupabaseConfig}
            onPress={handleCreate}>
            <Text>{loading ? 'Working…' : 'Create household'}</Text>
          </Button>
          {!isOnline ? <Text className="text-xs text-muted-foreground">Go online to create.</Text> : null}
          {!hasSupabaseConfig ? (
            <Text className="text-xs text-muted-foreground">
              Supabase is not configured; creation will fail until keys are set.
            </Text>
          ) : null}
        </View>

        <View className="gap-3 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
          <Text className="text-lg font-semibold text-foreground">Join with code</Text>
          <Input
            placeholder="Invite code"
            autoCapitalize="characters"
            value={inviteCode}
            onChangeText={setInviteCode}
          />
          <Button
            disabled={!inviteCode || loading || !isOnline || !hasSupabaseConfig}
            onPress={handleJoin}
            variant="secondary">
            <Text>{loading ? 'Working…' : 'Join household'}</Text>
          </Button>
          {!isOnline ? <Text className="text-xs text-muted-foreground">Go online to join.</Text> : null}
          {!hasSupabaseConfig ? (
            <Text className="text-xs text-muted-foreground">
              Supabase is not configured; joining will fail until keys are set.
            </Text>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
