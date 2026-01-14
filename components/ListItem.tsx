import type React from 'react';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ChevronRightIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

type ListItemProps = {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
};

export function ListItem({ title, subtitle, onPress, right }: ListItemProps) {
  return (
    <Pressable
      onPress={onPress}
      className="border-b border-border/50 px-1 py-3 active:opacity-70"
      accessibilityRole={onPress ? 'button' : undefined}>
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 gap-1">
          <Text className="font-semibold text-foreground">{title}</Text>
          {subtitle ? <Text className="text-sm text-muted-foreground">{subtitle}</Text> : null}
        </View>
        {right ?? <Icon as={ChevronRightIcon} className="text-muted-foreground" />}
      </View>
    </Pressable>
  );
}
