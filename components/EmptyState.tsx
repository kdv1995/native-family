import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { InboxIcon } from 'lucide-react-native';
import { View } from 'react-native';

type EmptyStateProps = {
  title: string;
  subtitle?: string;
  icon?: any;
};

export function EmptyState({ title, subtitle, icon }: EmptyStateProps) {
  const DisplayIcon = icon ?? InboxIcon;
  return (
    <View className="items-center justify-center gap-2 rounded-xl border border-dashed border-muted bg-muted/30 px-4 py-6">
      <Icon as={DisplayIcon} className="text-muted-foreground" />
      <Text className="text-center font-semibold text-foreground">{title}</Text>
      {subtitle ? <Text className="text-center text-muted-foreground">{subtitle}</Text> : null}
    </View>
  );
}
