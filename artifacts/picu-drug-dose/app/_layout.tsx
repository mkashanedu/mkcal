import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Feather, FontAwesome, Ionicons } from "@expo/vector-icons";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { DisclaimerModal } from "@/components/DisclaimerModal";
import { AppDrawer } from "@/components/AppDrawer";
import { WebIconFonts } from "@/components/WebIconFonts";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { HistoryProvider } from "@/context/HistoryContext";
import { StartupRedirect, SyncBridge } from "@/components/SyncBridge";
import { PreferencesProvider } from "@/context/PreferencesContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { WeightProvider } from "@/context/WeightContext";
import { DrawerProvider } from "@/context/DrawerContext";
import { registerServiceWorker } from "@/lib/registerSW";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerBackTitle: "Back" }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="history" options={{ headerShown: false }} />
      <Stack.Screen name="ysite" options={{ headerShown: false }} />
      <Stack.Screen name="emergency-sheet" options={{ headerShown: false }} />
      <Stack.Screen name="drug-chart" options={{ headerShown: false }} />
      <Stack.Screen
        name="drug/[id]"
        options={{
          headerShown: true,
          headerTitle: "",
          headerBackTitle: "Back",
          headerTransparent: true,
          headerBlurEffect: "light",
          headerTintColor: "#0A9396",
        }}
      />
      <Stack.Screen
        name="formulary/[category]"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="formulary/drug/[id]"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="privacy-policy"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="infusion/[id]"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="tool/[id]"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="login"
        options={{
          headerShown: false,
          presentation: "card",
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    ...Feather.font,
    ...FontAwesome.font,
    ...Ionicons.font,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Offline support: register the service worker from the bundle itself
  // (the SPA export does not use the custom +html shell — see
  // lib/registerSW.ts). Web only; no-op on native.
  useEffect(() => {
    registerServiceWorker();
    // Web layout guard: no page may scroll sideways. A stray wide element
    // (e.g. on /login after using the drawer) otherwise leaves the whole
    // page shifted a few px off-screen on mobile Chrome.
    if (typeof document !== "undefined") {
      document.documentElement.style.overflowX = "hidden";
      document.body.style.overflowX = "hidden";
    }
  }, []);

  // O2: a branded loading screen instead of a blank white flash.
  // Fonts are not loaded yet, so this uses the system font on
  // purpose and says nothing clinical.
  if (!fontsLoaded && !fontError) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#041B16",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          padding: 24,
        }}
      >
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 20,
            backgroundColor: "#0D9488",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 30, fontWeight: "800" }}>P</Text>
        </View>
        <Text style={{ color: "#FFFFFF", fontSize: 24, fontWeight: "800", letterSpacing: -0.5 }}>
          PeadsCal
        </Text>
        <Text style={{ color: "#83ACA1", fontSize: 13, textAlign: "center" }}>
          Pediatric Clinical Suite
        </Text>
        <ActivityIndicator color="#2DD4BF" style={{ marginTop: 6 }} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
          <ThemeProvider>
            <PreferencesProvider>
            <WeightProvider>
              <FavoritesProvider>
                <HistoryProvider>
                <DrawerProvider>
                  <GestureHandlerRootView style={{ flex: 1, alignItems: "center", backgroundColor: "#041B16" }}>
                    {/* Desktop guard (2026-12-22): the app is a phone layout —
                        on a wide screen it stays a centred column instead of
                        stretching edge to edge. On phones width is 100%, so
                        nothing changes. */}
                    <View style={{ flex: 1, width: "100%", maxWidth: 600 }}>
                      <KeyboardProvider>
                        <WebIconFonts />
                        <RootLayoutNav />
                        <DisclaimerModal />
                        <AppDrawer />
                        <SyncBridge />
                        <StartupRedirect />
                      </KeyboardProvider>
                    </View>
                  </GestureHandlerRootView>
                </DrawerProvider>
                </HistoryProvider>
              </FavoritesProvider>
            </WeightProvider>
            </PreferencesProvider>
          </ThemeProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
