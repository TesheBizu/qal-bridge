import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand-mark';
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

const SIDEBAR_WIDTH = 248;

type SidebarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export default function TabLayout() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= wideBreakpoint;

  const [hidden, setHidden] = useState(false);

  return (
    <HideTabsContext.Provider value={setHidden}>
      <Tabs
        tabBar={wide ? (props) => <Sidebar {...props} /> : undefined}
        screenOptions={{
          headerShown: false,
          // The keyboard needs the room more than the tabs do.
          tabBarHideOnKeyboard: true,
          tabBarAllowFontScaling: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarPosition: wide ? 'left' : 'bottom',
          tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
          tabBarStyle: wide
            ? { width: SIDEBAR_WIDTH }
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
  sidebar: { width: SIDEBAR_WIDTH },
  entry: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  mark: { width: 3, height: 24, borderRadius: 2, marginLeft: -8 },
  item: { width: '100%', height: '100%' },
  tab: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11, lineHeight: 18 },
});

/**
 * The side menu of the wide web layout: the logo, then each page with its
 * Amharic name and, beneath it, the English one.
 */
function Sidebar({ state, navigateToTab }: SidebarProps) {
  const { colors, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.sidebar,
        { backgroundColor: colors.hero, paddingTop: spacing.xl + insets.top, padding: spacing.lg },
      ]}>
      <View style={{ paddingHorizontal: spacing.sm, paddingBottom: spacing.xl }}>
        <BrandMark width={112} title={false} />
      </View>
      <View style={{ gap: spacing.xs }}>
        {state.routes.map((route, index) => {
          const tab = tabs.find(({ name }) => name === route.name);
          if (!tab) return null;
          const focused = state.index === index;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={`${tab.title}, ${tab.amharic}`}
              accessibilityState={{ selected: focused }}
              onPress={() => navigateToTab(route.key)}
              style={(item) => [
                styles.entry,
                {
                  borderRadius: radius.md,
                  paddingHorizontal: spacing.md,
                  gap: spacing.md,
                  backgroundColor: focused
                    ? colors.heroRaised
                    : (item as { hovered?: boolean }).hovered || item.pressed
                      ? 'rgba(255, 255, 255, 0.06)'
                      : 'transparent',
                },
              ]}>
              <View
                style={[styles.mark, { backgroundColor: focused ? colors.accent : 'transparent' }]}
              />
              <Ionicons
                name={focused ? tab.activeIcon : tab.icon}
                size={21}
                color={focused ? colors.accent : colors.onHeroMuted}
                aria-hidden
              />
              <View>
                <ThemedText
                  weight="semibold"
                  color={focused ? 'onHero' : 'onHeroMuted'}
                  maxFontSizeMultiplier={1.2}>
                  {tab.amharic}
                </ThemedText>
                <ThemedText variant="caption" color="onHeroMuted" maxFontSizeMultiplier={1.2}>
                  {tab.title}
                </ThemedText>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
