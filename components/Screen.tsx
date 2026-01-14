import type React from 'react';

import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';

type ScreenProps = {
  children: React.ReactNode;
  scroll?: boolean;
  className?: string;
  contentClassName?: string;
};

export function Screen({ children, scroll = false, className, contentClassName }: ScreenProps) {
  const content = scroll ? (
    <ScrollView contentContainerClassName={cn('flex-grow gap-4 p-4', contentClassName)}>
      {children}
    </ScrollView>
  ) : (
    <View className={cn('flex-1 gap-4 p-4', contentClassName)}>{children}</View>
  );

  return <SafeAreaView className={cn('flex-1 bg-background', className)}>{content}</SafeAreaView>;
}
