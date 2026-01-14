import type React from 'react';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { AlertTriangleIcon, CheckCircle2Icon, InfoIcon } from 'lucide-react-native';
import { View } from 'react-native';

type InfoBannerProps = {
  type?: 'info' | 'success' | 'error';
  message: string;
};

const STYLES = {
  info: {
    container: 'bg-blue-50 border-blue-200 dark:bg-blue-900/40 dark:border-blue-800',
    text: 'text-blue-900 dark:text-blue-100',
    icon: InfoIcon,
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/40 dark:border-emerald-800',
    text: 'text-emerald-900 dark:text-emerald-100',
    icon: CheckCircle2Icon,
  },
  error: {
    container: 'bg-amber-50 border-amber-200 dark:bg-amber-900/40 dark:border-amber-800',
    text: 'text-amber-900 dark:text-amber-100',
    icon: AlertTriangleIcon,
  },
};

export function InfoBanner({ type = 'info', message }: InfoBannerProps) {
  const style = STYLES[type];
  const IconComponent = style.icon;

  return (
    <View className={`border flex-row items-center gap-2 rounded-md px-3 py-2 ${style.container}`}>
      <Icon as={IconComponent} className={style.text} />
      <Text className={`flex-1 text-sm ${style.text}`}>{message}</Text>
    </View>
  );
}
