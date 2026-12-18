import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useColorScheme } from "react-native";

type ThemeMode = "system" | "light" | "dark";

interface ThemeContextValue {
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleDark: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  // Dirty flag (loop12-2 m2): a toggle before the stored theme
  // loads must not be reverted by the load landing over it.
  const themeDirtyRef = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem("picu_theme").then((val) => {
      if (themeDirtyRef.current) return;
      if (val === "light" || val === "dark" || val === "system") {
        setThemeModeState(val as ThemeMode);
      }
    }).catch(() => {});
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    themeDirtyRef.current = true;
    setThemeModeState(mode);
    AsyncStorage.setItem("picu_theme", mode);
  }, []);

  const isDark =
    themeMode === "system" ? systemColorScheme === "dark" : themeMode === "dark";

  const toggleDark = useCallback(() => {
    setThemeMode(isDark ? "light" : "dark");
  }, [isDark, setThemeMode]);

  return (
    <ThemeContext.Provider value={{ isDark, themeMode, setThemeMode, toggleDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
