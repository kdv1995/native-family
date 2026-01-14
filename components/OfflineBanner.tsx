import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useAppStore } from '@/lib/store';
import { WifiOffIcon } from 'lucide-react-native';
import { View } from 'react-native';

export function OfflineBanner() {
  const isOnline = useAppStore((state) => state.isOnline);
  if (isOnline) return null;

  return (
    <View className="bg-amber-100 dark:bg-amber-900/30 border-amber-300 dark:border-amber-800 mb-2 flex-row items-center gap-2 rounded-md border px-3 py-2">
      <Icon as={WifiOffIcon} className="text-amber-900 dark:text-amber-200" />
      <Text className="text-amber-900 dark:text-amber-200">Offline mode. Changes will sync later.</Text>
    </View>
  );
}
