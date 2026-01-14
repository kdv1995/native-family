import { Text } from '@/components/ui/text';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAppStore } from '@/lib/store';

export default function Screen() {
  const session = useAppStore((state) => state.session);
  const householdId = useAppStore((state) => state.householdId);
  const introCompleted = useAppStore((state) => state.introCompleted);
  const hasHydrated = useAppStore.persist?.hasHydrated?.() ?? true;

  if (!hasHydrated) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background">
        <ActivityIndicator />
        <Text className="text-muted-foreground">Loading app…</Text>
      </View>
    );
  }

  if (!introCompleted) {
    return <Redirect href="/intro" />;
  }

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (!householdId) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)" />;
}
