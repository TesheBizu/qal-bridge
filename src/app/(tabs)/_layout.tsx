import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HideTabsContext } from '@/components/hide-tabs';
import { fontFamily, useTheme, wideBreakpoint } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const tabs: { name: string; title: string; icon: IconName; activeIcon: IconName }[] = [
  { name: 'index', title: 'Search', icon: 'search-outline', activeIcon: 'search' },
  { name: 'favorites', title: 'Favorites', icon: 'heart-outline', activeIcon: 'heart' },
  { name: 'history', title: 'History', icon: 'time-outline', activeIcon: 'time' },
  { name: 'practice', title: 'Practice', icon: 'school-outline', activeIcon: 'school' },
  { name: 'settings', title: 'Settings', icon: 'settings-outline', activeIcon: 'settings' },
];

export default function TabLayout() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= wideBreakpoint;

  const [hidden, setHidden] = useState(false);

  return (
    <HideTabsContext.Provider value={setHidden}>
      <Tabs
        screenOptions={{
          headerShown: false,
          // The keyboard needs the room more than the tabs do.
          tabBarHideOnKeyboard: true,
          tabBarAllowFontScaling: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarActiveBackgroundColor: wide ? colors.surfaceMuted : undefined,
          tabBarPosition: wide ? 'left' : 'bottom',
          tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
          tabBarStyle: wide
            ? {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                width: 220,
                paddingTop: spacing.xl,
                paddingHorizontal: spacing.sm,
              }
            : {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                // The app's own Amharic keyboard needs the room too.
                display: hidden ? 'none' : 'flex',
                // Room for the icon and a full line of label text, plus the home indicator.
                height: 68 + insets.bottom,
                paddingTop: spacing.xs,
                paddingBottom: spacing.xs + insets.bottom,
              },
          tabBarLabelStyle: {
            fontFamily: fontFamily.latin.medium,
            fontSize: wide ? 15 : 12,
            lineHeight: wide ? 20 : 16,
          },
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
    </HideTabsContext.Provider>
  );
}
