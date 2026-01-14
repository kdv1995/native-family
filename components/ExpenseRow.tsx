import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatCurrency } from '@/lib/currency';
import type { Expense } from '@/lib/types';
import { cn } from '@/lib/utils';
import { TagIcon } from 'lucide-react-native';
import { View } from 'react-native';

type ExpenseRowProps = {
  expense: Expense;
};

export function ExpenseRow({ expense }: ExpenseRowProps) {
  return (
    <View className="flex-row items-center justify-between rounded-lg border border-border/60 bg-card px-3 py-3">
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold text-foreground">{expense.category}</Text>
        {expense.note ? <Text className="text-sm text-muted-foreground">{expense.note}</Text> : null}
        <View className="flex-row items-center gap-1">
          <Icon as={TagIcon} className="text-muted-foreground" size={14} />
          <Text className="text-xs text-muted-foreground">{expense.spent_at}</Text>
          {expense.status === 'pending' ? (
            <Text className="text-xs text-amber-600 dark:text-amber-300">Pending sync…</Text>
          ) : null}
          {expense.status === 'failed' ? (
            <Text className="text-xs text-destructive">Sync failed.</Text>
          ) : null}
        </View>
      </View>
      <Text className={cn('text-lg font-semibold', 'text-foreground')}>
        {formatCurrency(expense.amount_cents, expense.currency)}
      </Text>
    </View>
  );
}
