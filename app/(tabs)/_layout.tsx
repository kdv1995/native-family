import { Icon } from '@/components/ui/icon';
import { Tabs } from 'expo-router';
import {
  BarChart2Icon,
  CheckSquare2Icon,
  HomeIcon,
  SettingsIcon,
} from 'lucide-react-native';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => <Icon as={HomeIcon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="tasks/index"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color, size }) => <Icon as={CheckSquare2Icon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="budget/index"
        options={{
          title: 'Budget',
          tabBarIcon: ({ color, size }) => <Icon as={BarChart2Icon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings/index"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => <Icon as={SettingsIcon} color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
