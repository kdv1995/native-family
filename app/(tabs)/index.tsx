import { OfflineBanner } from '@/components/OfflineBanner';
import { Screen } from '@/components/Screen';
import { SyncChip } from '@/components/SyncChip';
import { Text } from '@/components/ui/text';
import { formatCurrency } from '@/lib/currency';
import { isToday, startAndEndOfMonth } from '@/lib/date';
import { fetchExpenses, fetchTasks } from '@/lib/api';
import { useHydratedSession } from '@/lib/hooks/useHydratedSession';
import { hasSupabaseConfig } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';
import { useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

export default function DashboardScreen() {
  const { hasHydrated, session, householdId } = useHydratedSession();
  const isOnline = useAppStore((state) => state.isOnline);

  const monthRange = startAndEndOfMonth(new Date());

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks', householdId],
    queryFn: () => fetchTasks(householdId || ''),
    enabled: Boolean(householdId && hasSupabaseConfig),
  });

  const { data: expenses = [], isLoading: expensesLoading } = useQuery({
    queryKey: ['expenses', householdId, monthRange],
    queryFn: () =>
      fetchExpenses({
        householdId: householdId || '',
        start: monthRange.start,
        end: monthRange.end,
      }),
    enabled: Boolean(householdId && hasSupabaseConfig),
  });

  if (!hasHydrated) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (!householdId) return <Redirect href="/onboarding" />;

  const openTasks = tasks.filter((task) => !task.is_done).length;
  const dueToday = tasks.filter((task) => !task.is_done && isToday(task.due_date)).length;
  const monthTotal = expenses.reduce((sum, expense) => sum + expense.amount_cents, 0);

  return (
    <Screen>
      <OfflineBanner />
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-xl font-bold text-foreground">Dashboard</Text>
          <Text className="text-muted-foreground">{isOnline ? 'Online' : 'Offline cache'}</Text>
        </View>
        <SyncChip compact />
      </View>

      <View className="gap-3">
        <SummaryCard title="Open tasks" value={tasksLoading ? '—' : openTasks} />
        <SummaryCard title="Tasks with due date" value={tasksLoading ? '—' : dueToday} />
        <SummaryCard
          title="This month spend"
          value={expensesLoading ? '—' : formatCurrency(monthTotal)}
        />
      </View>
    </Screen>
  );
}

function SummaryCard({ title, value }: { title: string; value: string | number }) {
  return (
    <View className="rounded-xl border border-border/60 bg-card p-4 shadow-sm">
      <Text className="text-sm text-muted-foreground">{title}</Text>
      <Text className="text-2xl font-semibold text-foreground">{value}</Text>
    </View>
  );
}
