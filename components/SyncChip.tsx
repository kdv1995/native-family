import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useAppStore } from '@/lib/store';
import { CheckCircle2Icon, Loader2Icon, TriangleAlertIcon } from 'lucide-react-native';
import { View } from 'react-native';

type SyncChipProps = {
  compact?: boolean;
};

export function SyncChip({ compact = false }: SyncChipProps) {
  // Use stable selectors so snapshots don't create new objects each render.
  const syncStatus = useAppStore((state) => state.syncStatus);
  const outboxLength = useAppStore((state) => state.outboxLength);

  const isSyncing = syncStatus === 'syncing';
  const hasError = syncStatus === 'error';

  const icon = hasError ? TriangleAlertIcon : isSyncing ? Loader2Icon : CheckCircle2Icon;
  const text = hasError
    ? 'Sync issue'
    : isSyncing
      ? 'Syncing…'
      : outboxLength
        ? 'Pending'
        : 'Synced';

  return (
    <View className="flex-row items-center gap-2 rounded-full bg-muted px-3 py-1">
      <Icon as={icon} className={isSyncing ? 'animate-spin text-foreground' : 'text-foreground'} />
      {!compact ? (
        <Text className="text-sm font-medium text-foreground">
          {text}
          {outboxLength ? ` (${outboxLength})` : ''}
        </Text>
      ) : null}
    </View>
  );
}
