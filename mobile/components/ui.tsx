import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import type { Author } from '@/lib/api';
import { useColors } from '@/lib/colors';

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  style,
}: {
  title: string;
  onPress: () => void | Promise<void>;
  kind?: 'primary' | 'outline' | 'danger' | 'text';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const [busy, setBusy] = useState(false);
  const bg = kind === 'primary' ? c.accent : 'transparent';
  const fg = kind === 'primary' ? c.onAccent : kind === 'danger' ? c.danger : c.text;
  return (
    <Pressable
      disabled={disabled || busy}
      onPress={async () => {
        setBusy(true);
        try {
          await onPress();
        } finally {
          setBusy(false);
        }
      }}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderWidth: kind === 'outline' || kind === 'danger' ? 1 : 0,
          borderColor: kind === 'danger' ? c.danger : c.line,
          borderRadius: 12,
          paddingVertical: kind === 'text' ? 8 : 14,
          paddingHorizontal: 16,
          alignItems: 'center',
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={{ color: fg, fontSize: 16, fontWeight: '600' }}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ color: c.muted, fontSize: 13, fontWeight: '600' }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.muted}
        style={[
          {
            borderWidth: 1,
            borderColor: c.line,
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontSize: 16,
            color: c.text,
            backgroundColor: c.background,
          },
          style,
        ]}
        {...props}
      />
    </View>
  );
}

export function Avatar({ user, size = 36 }: { user: Pick<Author, 'nickname' | 'image'>; size?: number }) {
  const c = useColors();
  if (user.image) {
    return <Image source={{ uri: user.image }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.line,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <MaterialCommunityIcons name="account" size={size * 0.72} color={c.muted} />
    </View>
  );
}

export function T({
  children,
  muted,
  size = 15,
  bold,
  style,
  numberOfLines,
}: {
  children: React.ReactNode;
  muted?: boolean;
  size?: number;
  bold?: boolean;
  style?: object;
  numberOfLines?: number;
}) {
  const c = useColors();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        { color: muted ? c.muted : c.text, fontSize: size, fontWeight: bold ? '700' : '400', lineHeight: size * 1.5 },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <T muted>{text}</T>
    </View>
  );
}

export function Loading() {
  const c = useColors();
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={c.muted} />
    </View>
  );
}

/** 설정 화면 등의 한 줄 항목 */
export function Row({
  title,
  value,
  onPress,
  danger,
}: {
  title: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: c.line,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text style={{ color: danger ? c.danger : c.text, fontSize: 16 }}>{title}</Text>
      {value ? <Text style={{ color: c.muted, fontSize: 15 }}>{value}</Text> : null}
    </Pressable>
  );
}

export function Section({ title }: { title: string }) {
  const c = useColors();
  return (
    <Text style={{ color: c.muted, fontSize: 13, fontWeight: '700', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 8 }}>
      {title}
    </Text>
  );
}
