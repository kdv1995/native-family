import { EmptyState } from '@/components/EmptyState';
import { MonthPicker } from '@/components/MonthPicker';
import { OfflineBanner } from '@/components/OfflineBanner';
import { Screen } from '@/components/Screen';
import { ExpenseRow } from '@/components/ExpenseRow';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import {
  createExpense,
  fetchDebts,
  fetchExpenses,
  fetchFinancialAccounts,
  fetchGoals,
  fetchIncomes,
} from '@/lib/api';
import { formatCurrency, dollarsToCents } from '@/lib/currency';
import { startAndEndOfMonth } from '@/lib/date';
import { useHydratedSession } from '@/lib/hooks/useHydratedSession';
import { enqueueOutboxItem, getOutboxItems } from '@/lib/outbox';
import { hasSupabaseConfig } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';
import type { Debt, Expense, FinancialAccount, Goal, Income } from '@/lib/types';
import { queryClient } from '@/lib/queryClient';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { useMemo, useState, type ComponentType } from 'react';
import { Alert, View } from 'react-native';
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  BanknoteIcon,
  CreditCardIcon,
  ShieldIcon,
  TargetIcon,
  TrendingUpIcon,
  WalletIcon,
} from 'lucide-react-native';
import { generateId } from '@/lib/id';

export default function BudgetScreen() {
  const { hasHydrated, session, householdId } = useHydratedSession();
  const isOnline = useAppStore((state) => state.isOnline);
  const setOutboxLength = useAppStore((state) => state.setOutboxLength);
  const [month, setMonth] = useState(new Date());
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(startAndEndOfMonth(new Date()).start);

  const range = startAndEndOfMonth(month);

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['expenses', householdId, range],
    queryFn: () =>
      fetchExpenses({
        householdId: householdId || '',
        start: range.start,
        end: range.end,
      }),
    enabled: Boolean(householdId && hasSupabaseConfig),
  });

  const { data: incomes = [], isLoading: incomesLoading } = useQuery({
    queryKey: ['incomes', householdId, range],
    queryFn: () =>
      fetchIncomes({
        householdId: householdId || '',
        start: range.start,
        end: range.end,
      }),
    enabled: Boolean(householdId && hasSupabaseConfig),
  });

  const { data: accounts = [], isLoading: accountsLoading } = useQuery({
    queryKey: ['accounts', householdId],
    queryFn: () => fetchFinancialAccounts(householdId || ''),
    enabled: Boolean(householdId && hasSupabaseConfig),
  });

  const { data: debts = [], isLoading: debtsLoading } = useQuery({
    queryKey: ['debts', householdId],
    queryFn: () => fetchDebts(householdId || ''),
    enabled: Boolean(householdId && hasSupabaseConfig),
  });

  const { data: goals = [], isLoading: goalsLoading } = useQuery({
    queryKey: ['goals', householdId],
    queryFn: () => fetchGoals(householdId || ''),
    enabled: Boolean(householdId && hasSupabaseConfig),
  });

  const monthIncomeTotal = incomes.reduce((sum, income) => sum + income.amount_cents, 0);
  const monthExpenseTotal = expenses.reduce((sum, expense) => sum + expense.amount_cents, 0);
  const netCashFlow = monthIncomeTotal - monthExpenseTotal;
  const spentPercent = monthIncomeTotal
    ? Math.min(100, Math.round((monthExpenseTotal / monthIncomeTotal) * 100))
    : 0;
  const accountsTotal = accounts.reduce((sum, account) => sum + account.balance_cents, 0);
  const debtsTotal = debts.reduce((sum, debt) => sum + debt.balance_cents, 0);
  const goalsWithProgress = useMemo(
    () =>
      goals.map((goal) => ({
        ...goal,
        progress: goal.target_cents
          ? Math.min(100, Math.round((goal.saved_cents / goal.target_cents) * 100))
          : 0,
      })),
    [goals]
  );
  const averageGoalProgress =
    goalsWithProgress.length > 0
      ? Math.round(
          goalsWithProgress.reduce((sum, goal) => sum + goal.progress, 0) / goalsWithProgress.length
        )
      : 0;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!householdId) throw new Error('No household selected');
      const parsed = parseFloat(amount);
      if (Number.isNaN(parsed)) {
        throw new Error('Enter a valid amount.');
      }

      const expense: Expense = {
        id: generateId(),
        household_id: householdId,
        amount_cents: dollarsToCents(parsed),
        currency: 'USD',
        category,
        note: note || null,
        spent_at: date,
        status: !isOnline || !hasSupabaseConfig ? 'pending' : undefined,
      };

      if (!isOnline || !hasSupabaseConfig) {
        await enqueueOutboxItem({ entity: 'expense', op: 'insert', payload: expense });
        const queue = await getOutboxItems();
        setOutboxLength(queue.length);
        return expense;
      }

      return createExpense({
        ...expense,
        status: undefined,
      });
    },
    onSuccess: (expense) => {
      queryClient.setQueryData<Expense[]>(['expenses', householdId, range], (prev = []) => [
        expense,
        ...prev.filter((e) => e.id !== expense.id),
      ]);
      setAmount('');
      setCategory('');
      setNote('');
    },
    onError: (error) => {
      Alert.alert('Expense not saved', error instanceof Error ? error.message : 'Try again later.');
    },
  });

  if (!hasHydrated) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <Text>Loading…</Text>
      </View>
    );
  }

  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (!householdId) return <Redirect href="/onboarding" />;

  return (
    <Screen scroll>
      <OfflineBanner />
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xl font-bold text-foreground">Budget</Text>
          <Text className="text-muted-foreground">
            Cash flow, accounts, goals, and monthly spending
          </Text>
        </View>
      </View>

      <MonthPicker month={month} onChange={setMonth} />

      <View className="rounded-2xl bg-gradient-to-r from-emerald-500 via-sky-500 to-blue-600 p-5 shadow-sm shadow-emerald-500/25">
        <Text className="text-sm font-medium text-white/80">Net this month</Text>
        <Text className="text-3xl font-bold text-white">{formatCurrency(netCashFlow)}</Text>
        <View className="mt-3 flex-row gap-2">
          <StatPill label="Income" value={monthIncomeTotal} positive />
          <StatPill label="Spent" value={monthExpenseTotal} />
          <StatPill label="Saved" value={Math.max(0, netCashFlow)} positive />
        </View>
      </View>

      <Card className="gap-0">
        <CardHeader>
          <CardTitle>Cash flow</CardTitle>
          <CardDescription>
            Income versus spending for {month.toLocaleString('default', { month: 'long' })}
          </CardDescription>
        </CardHeader>
        <CardContent className="gap-3 pb-6">
          <FlowRow label="Income" amount={monthIncomeTotal} tone="positive" icon={TrendingUpIcon} />
          <FlowRow
            label="Expenses"
            amount={-monthExpenseTotal}
            tone="negative"
            icon={ArrowDownRightIcon}
          />
          <FlowRow
            label="Net position"
            amount={netCashFlow}
            tone={netCashFlow >= 0 ? 'positive' : 'negative'}
            icon={ArrowUpRightIcon}
          />
          <View className="gap-2 rounded-lg border border-border/60 bg-muted/40 p-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-semibold text-foreground">Spend rate</Text>
              <Text className="text-sm font-semibold text-foreground">{spentPercent}% of income</Text>
            </View>
            <Progress value={spentPercent} indicatorClassName="bg-emerald-500" />
          </View>
        </CardContent>
      </Card>

      <Card className="gap-0">
      <CardHeader>
        <CardTitle>Income sources</CardTitle>
        <CardDescription>Money coming in this month</CardDescription>
      </CardHeader>
      <CardContent className="gap-3 pb-6">
          {incomesLoading ? (
            <Text className="text-muted-foreground">Loading income…</Text>
          ) : incomes.length === 0 ? (
            <Text className="text-muted-foreground">No income logged for this month.</Text>
          ) : (
            incomes.map((income) => (
              <MoneyRow
                key={income.id}
                label={income.source}
                sublabel={income.note}
                amount={income.amount_cents}
                icon={WalletIcon}
                tone="positive"
              />
            ))
          )}
      </CardContent>
    </Card>

    <Card className="gap-0">
      <CardHeader className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <CardTitle>Accounts & debts</CardTitle>
            <CardDescription>Where your money lives and what you owe</CardDescription>
          </View>
          <Badge variant="secondary">
            <Text className="text-xs font-semibold">
              {formatCurrency(accountsTotal - debtsTotal)}
            </Text>
      </Badge>
    </CardHeader>
    <CardContent className="gap-4 pb-6">
      <View className="gap-2">
        <Text className="text-sm font-semibold text-foreground">Accounts</Text>
            {accountsLoading ? (
              <Text className="text-muted-foreground">Loading accounts…</Text>
            ) : accounts.length === 0 ? (
              <Text className="text-muted-foreground">No accounts added yet.</Text>
            ) : (
              accounts.map((account) => (
                <MoneyRow
                  key={account.id}
                  label={account.name}
                  sublabel={account.institution}
                  amount={account.balance_cents}
                  icon={BanknoteIcon}
                  tone="positive"
                />
              ))
            )}
      </View>
      <View className="gap-2">
        <Text className="text-sm font-semibold text-foreground">Debts</Text>
            {debtsLoading ? (
              <Text className="text-muted-foreground">Loading debts…</Text>
            ) : debts.length === 0 ? (
              <Text className="text-muted-foreground">No debts tracked yet.</Text>
            ) : (
              debts.map((debt) => (
                <MoneyRow
                  key={debt.id}
                  label={debt.name}
                  sublabel={
                    debt.min_payment_cents
                      ? `Min payment ${formatCurrency(debt.min_payment_cents)}`
                      : undefined
                  }
                  amount={-debt.balance_cents}
                  icon={CreditCardIcon}
                  tone="negative"
                />
              ))
            )}
      </View>
    </CardContent>
  </Card>

  <Card className="gap-0">
        <CardHeader className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <CardTitle>Goals</CardTitle>
            <CardDescription>Progress toward family priorities</CardDescription>
          </View>
          <Badge variant="outline">
            <Icon as={TargetIcon} className="text-muted-foreground" size={16} />
            <Text className="text-xs font-semibold text-foreground">{averageGoalProgress}% avg</Text>
    </Badge>
  </CardHeader>
  <CardContent className="gap-3 pb-6">
          {goalsLoading ? (
            <Text className="text-muted-foreground">Loading goals…</Text>
          ) : goalsWithProgress.length === 0 ? (
            <Text className="text-muted-foreground">No goals yet. Add one to track progress.</Text>
          ) : (
            goalsWithProgress.map((goal) => <GoalRow key={goal.id} goal={goal} />)
          )}
  </CardContent>
</Card>

      <Card className="gap-0">
        <CardHeader>
          <CardTitle>Track an expense</CardTitle>
          <CardDescription>Log spending quickly - works offline and syncs later</CardDescription>
        </CardHeader>
        <CardContent className="gap-3 pb-6">
          <Input
            placeholder="Amount (e.g., 45.20)"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <Input placeholder="Category" value={category} onChangeText={setCategory} />
          <Input placeholder="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
          <Input placeholder="Note (optional)" value={note} onChangeText={setNote} />
          <Button
            disabled={!amount || !category || mutation.isPending}
            onPress={() => mutation.mutate()}>
            <Text>{mutation.isPending ? 'Saving…' : 'Save expense'}</Text>
          </Button>
        </CardContent>
      </Card>

      <Card className="gap-0">
        <CardHeader className="flex-row items-center justify-between">
          <View className="flex-1">
            <CardTitle>Recent expenses</CardTitle>
            <CardDescription>
              Only showing {month.toLocaleString('default', { month: 'long' })}
            </CardDescription>
          </View>
          <Badge variant="secondary">
            <Icon as={ShieldIcon} className="text-muted-foreground" size={16} />
            <Text className="text-xs font-semibold text-foreground">
              {formatCurrency(monthExpenseTotal)}
            </Text>
          </Badge>
        </CardHeader>
        <CardContent className="gap-3 pb-6">
          {isLoading ? (
            <Text className="text-muted-foreground">Loading expenses…</Text>
          ) : expenses.length === 0 ? (
            <EmptyState title="No expenses yet" subtitle="Add your first expense above." />
          ) : (
            expenses.map((expense) => <ExpenseRow key={expense.id} expense={expense} />)
          )}
        </CardContent>
      </Card>
    </Screen>
  );
}

function StatPill({ label, value, positive }: { label: string; value: number; positive?: boolean }) {
  return (
    <View className="min-w-[100px] rounded-full border border-white/30 bg-white/10 px-3 py-2">
      <Text className="text-xs font-medium text-white/80">{label}</Text>
      <Text className={`text-sm font-semibold ${positive ? 'text-white' : 'text-white/90'}`}>
        {formatCurrency(value)}
      </Text>
    </View>
  );
}

function FlowRow({
  label,
  amount,
  tone,
  icon,
}: {
  label: string;
  amount: number;
  tone: 'positive' | 'negative' | 'neutral';
  icon: ComponentType<any>;
}) {
  const color =
    tone === 'positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'negative'
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-foreground';

  return (
    <View className="flex-row items-center justify-between rounded-lg border border-border/60 bg-muted/40 px-3 py-2">
      <View className="flex-row items-center gap-2">
        <Icon as={icon} className="text-muted-foreground" size={18} />
        <Text className="font-semibold text-foreground">{label}</Text>
      </View>
      <Text className={`text-base font-semibold ${color}`}>{formatCurrency(amount)}</Text>
    </View>
  );
}

function MoneyRow({
  label,
  sublabel,
  amount,
  icon,
  tone,
}: {
  label: string;
  sublabel?: string | null;
  amount: number;
  icon: ComponentType<any>;
  tone?: 'positive' | 'negative' | 'neutral';
}) {
  const color =
    tone === 'positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'negative'
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-foreground';

  return (
    <View className="flex-row items-center justify-between rounded-lg border border-border/60 bg-card px-3 py-3">
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <Icon as={icon} className="text-muted-foreground" size={18} />
          <Text className="text-base font-semibold text-foreground">{label}</Text>
        </View>
        {sublabel ? <Text className="text-xs text-muted-foreground">{sublabel}</Text> : null}
      </View>
      <Text className={`text-base font-semibold ${color}`}>{formatCurrency(amount)}</Text>
    </View>
  );
}

function GoalRow({ goal }: { goal: Goal & { progress?: number } }) {
  const progress = goal.progress ?? 0;
  return (
    <View className="gap-2 rounded-lg border border-border/60 bg-card px-3 py-3">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">{goal.name}</Text>
          <Text className="text-xs text-muted-foreground">
            {formatCurrency(goal.saved_cents)} / {formatCurrency(goal.target_cents)}
          </Text>
        </View>
        <Badge variant={progress >= 80 ? 'secondary' : 'outline'}>
          <Text className="text-xs font-semibold">{progress}%</Text>
        </Badge>
      </View>
      <Progress value={progress} indicatorClassName="bg-emerald-500" />
      {goal.due_date ? (
        <Text className="text-xs text-muted-foreground">Target date: {goal.due_date}</Text>
      ) : null}
    </View>
  );
}
