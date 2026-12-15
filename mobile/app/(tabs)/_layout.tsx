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
        tabBarShowLabel: false,
        tabBarItemStyle: { paddingTop: 8 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '홈',
          tabBarIcon: ({ focused }) => <MaterialCommunityIcons name={focused ? 'home' : 'home-outline'} size={28} color={focused ? c.tabIconSelected : c.tabIconDefault} />,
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
                width: 52,
                height: 34,
                borderRadius: 17,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialCommunityIcons name="plus" size={26} color={c.onAccent} />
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
          tabBarIcon: ({ focused }) => <MaterialCommunityIcons name={focused ? 'account' : 'account-outline'} size={28} color={focused ? c.tabIconSelected : c.tabIconDefault} />,
        }}
      />
    </Tabs>
  );
}
