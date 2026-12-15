import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import { View } from 'react-native';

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
          tabBarIcon: ({ focused }) => <MaterialCommunityIcons name={focused ? 'home' : 'home-outline'} size={24} color={focused ? c.tabIconSelected : c.tabIconDefault} />,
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
              <MaterialCommunityIcons name="plus" size={22} color={c.onAccent} />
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
          tabBarIcon: ({ focused }) => <MaterialCommunityIcons name={focused ? 'account' : 'account-outline'} size={24} color={focused ? c.tabIconSelected : c.tabIconDefault} />,
        }}
      />
    </Tabs>
  );
}
