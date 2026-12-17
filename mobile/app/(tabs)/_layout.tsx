import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColors } from '@/lib/colors';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

// + 버튼 메뉴: 위에서 아래로 (엄지에 가까운 아래쪽이 묵상 쓰기)
const OPTIONS: { label: string; icon: IconName; mode?: 'camera' | 'passage' }[] = [
  { label: '카메라', icon: 'camera-outline', mode: 'camera' },
  { label: '본문 묵상', icon: 'book-open-variant', mode: 'passage' },
  { label: '묵상 쓰기', icon: 'pencil-outline' },
];

export default function TabLayout() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [menu, setMenu] = useState(false);

  const plus = (icon: IconName) => (
    <View style={{ backgroundColor: c.accent, width: 52, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }}>
      <MaterialCommunityIcons name={icon} size={26} color={c.onAccent} />
    </View>
  );

  function pick(mode?: 'camera' | 'passage') {
    setMenu(false);
    router.push(mode ? { pathname: '/write', params: { mode } } : '/write');
  }

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: c.tabIconSelected,
          tabBarInactiveTintColor: c.tabIconDefault,
          tabBarStyle: { backgroundColor: c.background, borderTopColor: c.line },
          tabBarShowLabel: false,
          tabBarItemStyle: { paddingTop: 5 },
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
          options={{ title: '쓰기', tabBarIcon: () => plus('plus') }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              setMenu(true);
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

      {/* + 바로 위에 세 가지를 띄운다. 바깥이나 ✕를 누르면 닫힘 */}
      <Modal visible={menu} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setMenu(false)}>
        <Pressable onPress={() => setMenu(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 4, alignItems: 'center', gap: 10 }}>
            {OPTIONS.map((o) => (
              <Pressable
                key={o.label}
                onPress={() => pick(o.mode)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  minWidth: 150,
                  paddingHorizontal: 18,
                  paddingVertical: 12,
                  borderRadius: 24,
                  backgroundColor: c.background,
                }}
              >
                <MaterialCommunityIcons name={o.icon} size={20} color={c.text} />
                <Text style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>{o.label}</Text>
              </Pressable>
            ))}
            {/* 탭 바의 + 자리에 ✕ */}
            <Pressable onPress={() => setMenu(false)} style={{ height: 49, justifyContent: 'center', paddingTop: 5 }} accessibilityLabel="닫기">
              {plus('close')}
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
