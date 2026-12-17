import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HideTabsContext } from '@/components/hide-tabs';
import { ThemedText } from '@/components/themed-text';
import { NATIVE_DRIVER, useReduceMotion } from '@/components/use-reduce-motion';
import { useTheme, wideBreakpoint } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const tabs: {
  name: string;
  title: string;
  amharic: string;
  icon: IconName;
  activeIcon: IconName;
}[] = [
  { name: 'index', title: 'Search', amharic: 'ፍለጋ', icon: 'search-outline', activeIcon: 'search' },
  {
    name: 'favorites',
    title: 'Favorites',
    amharic: 'ተወዳጆች',
    icon: 'heart-outline',
    activeIcon: 'heart',
  },
  { name: 'history', title: 'History', amharic: 'ታሪክ', icon: 'time-outline', activeIcon: 'time' },
  {
    name: 'practice',
    title: 'Practice',
    amharic: 'ልምምድ',
    icon: 'school-outline',
    activeIcon: 'school',
  },
  {
    name: 'settings',
    title: 'Settings',
    amharic: 'ቅንብሮች',
    icon: 'settings-outline',
    activeIcon: 'settings',
  },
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
                height: 58 + insets.bottom,
                paddingTop: spacing.xs,
                paddingBottom: spacing.xs + insets.bottom,
              },
        }}>
        {tabs.map(({ name, title, amharic, icon, activeIcon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={({ navigation }) => ({
              title,
              tabBarAccessibilityLabel: `${title}, ${amharic}`,
              tabBarShowLabel: wide,
              tabBarIconStyle: wide ? undefined : styles.item,
              tabBarIcon: ({ focused }) => (
                <TabIcon
                  name={focused ? activeIcon : icon}
                  // Only the open tab has its name, except in the roomy sidebar. The
                  // navigator draws both looks of every icon, one of them invisible.
                  label={navigation.isFocused() && focused && !wide ? amharic : undefined}
                  open={navigation.isFocused()}
                  focused={focused}
                />
              ),
              tabBarLabel: ({ focused }) => (
                <ThemedText weight="semibold" color={focused ? 'primary' : 'textMuted'}>
                  {amharic}
                </ThemedText>
              ),
            })}
          />
        ))}
      </Tabs>
    </HideTabsContext.Provider>
  );
}

/** Springs up a little when its tab opens. */
function TabIcon({
  name,
  label,
  open,
  focused,
}: {
  name: IconName;
  label?: string;
  open: boolean;
  focused: boolean;
}) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!open || reduceMotion) return;
    scale.setValue(0.7);
    const spring = Animated.spring(scale, {
      toValue: 1,
      speed: 14,
      bounciness: 14,
      useNativeDriver: NATIVE_DRIVER,
    });
    spring.start();
    return () => spring.stop();
  }, [open, reduceMotion, scale]);
  return (
    <View style={styles.tab}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons name={name} size={21} color={focused ? colors.primary : colors.textMuted} />
      </Animated.View>
      {label ? (
        <ThemedText
          variant="caption"
          weight="semibold"
          color="primary"
          maxFontSizeMultiplier={1}
          numberOfLines={1}
          style={styles.label}>
          {label}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { width: '100%', height: '100%' },
  tab: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11, lineHeight: 18 },
});
