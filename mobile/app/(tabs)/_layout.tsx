import { router, Tabs } from 'expo-router';
import { Text, View } from 'react-native';

import { useColors } from '@/lib/colors';

export default function TabLayout() {
  const c = useColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.tabIconSelected,
        tabBarInactiveTintColor: c.tabIconDefault,
        tabBarStyle: { backgroundColor: c.background, borderTopColor: c.line },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '홈',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>⌂</Text>,
        }}
      />
      <Tabs.Screen
        name="compose"
        options={{
          title: '쓰기',
          tabBarIcon: () => (
            <View
              style={{
                backgroundColor: c.accent,
                width: 44,
                height: 30,
                borderRadius: 15,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: c.onAccent, fontSize: 22, lineHeight: 26, fontWeight: '700' }}>＋</Text>
            </View>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push('/write');
          },
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: '나',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>☺</Text>,
        }}
      />
    </Tabs>
  );
}
