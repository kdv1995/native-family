import { Checkbox } from '@/components/ui/checkbox';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { isToday } from '@/lib/date';
import type { Task } from '@/lib/types';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

type TaskRowProps = {
  task: Task;
  onToggle?: (task: Task) => void;
};

export function TaskRow({ task, onToggle }: TaskRowProps) {
  const dueToday = isToday(task.due_date);

  return (
    <Pressable
      className="flex-row items-center gap-3 rounded-lg border border-border/60 bg-card px-3 py-3 active:opacity-70"
      onPress={() => onToggle?.(task)}>
      <Checkbox checked={task.is_done} pointerEvents="none" />
      <View className="flex-1 gap-1">
        <Text className={cn('text-base font-semibold', task.is_done && 'text-muted-foreground line-through')}>
          {task.title}
        </Text>
        {task.due_date ? (
          <View className="flex-row items-center gap-1">
            <Icon as={CalendarIcon} className="text-muted-foreground" size={14} />
            <Text className={cn('text-xs text-muted-foreground', dueToday && 'text-amber-600 dark:text-amber-300')}>
              Due {task.due_date}
            </Text>
          </View>
        ) : null}
        {task.status === 'pending' ? (
          <Text className="text-xs text-amber-600 dark:text-amber-300">Pending sync…</Text>
        ) : null}
        {task.status === 'failed' ? (
          <Text className="text-xs text-destructive">Sync failed. Retry from Settings.</Text>
        ) : null}
      </View>
    </Pressable>
  );
}
