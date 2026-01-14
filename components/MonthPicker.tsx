import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { monthLabel, nextMonth, previousMonth } from '@/lib/date';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react-native';
import { View } from 'react-native';

type MonthPickerProps = {
  month: Date;
  onChange: (nextMonthDate: Date) => void;
};

export function MonthPicker({ month, onChange }: MonthPickerProps) {
  return (
    <View className="flex-row items-center justify-between rounded-lg border border-border/60 bg-card px-3 py-2">
      <Button variant="ghost" size="icon" onPress={() => onChange(previousMonth(month))}>
        <Icon as={ChevronLeftIcon} />
      </Button>
      <Text className="text-base font-semibold text-foreground">{monthLabel(month)}</Text>
      <Button variant="ghost" size="icon" onPress={() => onChange(nextMonth(month))}>
        <Icon as={ChevronRightIcon} />
      </Button>
    </View>
  );
}
