import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { Icon, Label, NativeTabs } from "expo-router/unstable-native-tabs";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/context/ThemeContext";

/**
 * O2 (2026-12-21) — a real bottom tab bar.
 *
 * The bar used to be `display: "none"`, so on web/TWA the only way
 * between the main sections was the hamburger drawer (K3/N visual
 * finding: "bottom tab bar nazar nahi aya"). Eight tab routes are too
 * many for a phone bar, so the five daily destinations get tabs —
 * Home, Drugs, Infusions, Tools, Emergency — and the rest
 * (Formulary, Toxicology, Favorites, Protocols) stay exactly where
 * they were: drawer, home tiles and global search (`href: null`
 * hides the tab button only; the route still navigates normally).
 *
 * The bar is in-flow (not absolute), so screen content and footers
 * are never hidden underneath it, and it follows the APP theme
 * (ThemeContext) instead of the OS scheme — toggling dark in the app
 * used to leave the bar in the other theme.
 *
 * The floating Assistant button is gone: it covered card text on
 * every tab screen (K3/N finding) and a floating chat bubble on a
 * dose app implies AI dose answers, which are deliberately off.
 * The Assistant itself is unchanged and still on Home and in Tools.
 */

function NativeTabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Icon sf={{ default: "house", selected: "house.fill" }} />
        <Label>Home</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="calculator">
        <Icon sf={{ default: "pills", selected: "pills.fill" }} />
        <Label>Drugs</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="infusion">
        <Icon sf={{ default: "drop", selected: "drop.fill" }} />
        <Label>Infusions</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="tools">
        <Icon sf={{ default: "stethoscope", selected: "stethoscope" }} />
        <Label>Tools</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="emergency">
        <Icon sf={{ default: "cross.circle", selected: "cross.circle.fill" }} />
        <Label>Emergency</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function ClassicTabLayout() {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const active = isDark ? "#2DD4BF" : "#0F766E";
  // Inactive stays readable in both themes (measured 7.1:1 dark,
  // 5.5:1 light on the bar), not the old washed-out #52796D.
  const inactive = isDark ? "#83ACA1" : "#5B6B7C";

  const icon = (name: string) =>
    function TabIcon({ color, focused }: { color: string; focused: boolean }) {
      return <Feather name={name as any} size={focused ? 23 : 22} color={color} />;
    };

  return (
    <Tabs
      initialRouteName="index"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: active,
        tabBarInactiveTintColor: inactive,
        tabBarStyle: {
          backgroundColor: isDark ? "#041B16" : "#FFFFFF",
          borderTopWidth: 1,
          borderTopColor: isDark ? "#1D5243" : "#DCE7EF",
          elevation: 0,
          // Glove-friendly: every tab is a >= 48 px tall target,
          // plus the device's own bottom inset.
          height: 64 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: "Inter_600SemiBold",
        },
        tabBarItemStyle: { minHeight: 48 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Home", tabBarIcon: icon("home") }}
      />
      <Tabs.Screen
        name="calculator"
        options={{ title: "Drugs", tabBarIcon: icon("sliders") }}
      />
      <Tabs.Screen
        name="infusion"
        options={{ title: "Infusions", tabBarIcon: icon("droplet") }}
      />
      <Tabs.Screen
        name="tools"
        options={{ title: "Tools", tabBarIcon: icon("grid") }}
      />
      <Tabs.Screen
        name="emergency"
        options={{
          title: "Emergency",
          // Red in both states so it is findable at a glance in an
          // arrest. (It was indigo before — red is this app's
          // emergency colour everywhere else.)
          // Explicit icon/label: per-screen tint options are ignored
          // by the web tab bar (screenshot showed it grey).
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <Feather
              name="alert-triangle"
              size={focused ? 23 : 22}
              color={isDark ? "#F87171" : "#DC2626"}
            />
          ),
          tabBarLabel: () => (
            <Text
              style={{
                fontSize: 11,
                fontFamily: "Inter_600SemiBold",
                color: isDark ? "#F87171" : "#DC2626",
              }}
            >
              Emergency
            </Text>
          ),
        }}
      />
      {/* Drawer / home / search destinations — no tab button. */}
      <Tabs.Screen name="calcs" options={{ href: null, title: "Protocols" }} />
      <Tabs.Screen name="formulary" options={{ href: null, title: "Formulary" }} />
      <Tabs.Screen name="toxicology" options={{ href: null, title: "Toxicology" }} />
      <Tabs.Screen name="favorites" options={{ href: null, title: "Favorites" }} />
    </Tabs>
  );
}

export default function TabLayout() {
  return (
    <View style={{ flex: 1 }}>
      {isLiquidGlassAvailable() ? <NativeTabLayout /> : <ClassicTabLayout />}
    </View>
  );
}
