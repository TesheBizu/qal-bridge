import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fontFamily, useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const tabs: { name: string; title: string; icon: IconName; activeIcon: IconName }[] = [
  { name: 'index', title: 'Search', icon: 'search-outline', activeIcon: 'search' },
  { name: 'favorites', title: 'Favorites', icon: 'star-outline', activeIcon: 'star' },
  { name: 'history', title: 'History', icon: 'time-outline', activeIcon: 'time' },
  { name: 'cards', title: 'Cards', icon: 'albums-outline', activeIcon: 'albums' },
  { name: 'settings', title: 'Settings', icon: 'settings-outline', activeIcon: 'settings' },
];

export default function TabLayout() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          // Room for the icon and a full line of label text, plus the home indicator.
          height: 60 + insets.bottom,
          paddingTop: spacing.xs,
          paddingBottom: spacing.xs + insets.bottom,
        },
        tabBarLabelStyle: { fontFamily: fontFamily.latin.medium, fontSize: 12, lineHeight: 16 },
      }}>
      {tabs.map(({ name, title, icon, activeIcon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ size, focused }) => (
              <Ionicons
                name={focused ? activeIcon : icon}
                size={size}
                color={focused ? colors.primary : colors.textMuted}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
