import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

const icons = {
  index: '⌂',
  write: '＋',
  groups: '☰',
  me: '☺',
} as const;

function TabIcon({
  name,
  color,
}: {
  name: keyof typeof icons;
  color: string;
}) {
  return <Text style={{ color, fontSize: 20, lineHeight: 22 }}>{icons[name]}</Text>;
}

export default function TabLayout() {
  const colors = Colors[useColorScheme() ?? 'light'];
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tabIconSelected,
        tabBarInactiveTintColor: colors.tabIconDefault,
        headerTitleStyle: { fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: '#e7e5e4',
          borderTopWidth: 1,
          height: 56 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '홈',
          tabBarIcon: ({ color }) => <TabIcon name="index" color={color} />,
        }}
      />
      <Tabs.Screen
        name="write"
        options={{
          title: '쓰기',
          tabBarIcon: ({ color }) => <TabIcon name="write" color={color} />,
        }}
      />
      <Tabs.Screen
        name="groups"
        options={{
          title: '소그룹',
          tabBarIcon: ({ color }) => <TabIcon name="groups" color={color} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: '나',
          tabBarIcon: ({ color }) => <TabIcon name="me" color={color} />,
        }}
      />
    </Tabs>
  );
}
