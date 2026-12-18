/**
 * PreferencesContext — global clinical display preferences.
 * Persisted to AsyncStorage; consumed by calculators and UI components.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";

export type TextSize = "small" | "medium" | "large" | "xlarge";

/** Screen the app opens on at launch (user's choice in Settings). */
export type StartupScreen = "home" | "calculator" | "emergency" | "formulary";

export const STARTUP_SCREEN_OPTIONS: { key: StartupScreen; label: string }[] = [
  { key: "home", label: "Home" },
  { key: "calculator", label: "Calculator" },
  { key: "emergency", label: "Emergency" },
  { key: "formulary", label: "Formulary" },
];

export const TEXT_SCALE: Record<TextSize, number> = {
  small:  0.85,
  medium: 1.00,
  large:  1.20,
  xlarge: 1.45,
};

interface PreferencesContextValue {
  /** Clinical display text size */
  textSize: TextSize;
  setTextSize: (s: TextSize) => void;
  /** Multiplier derived from textSize — apply to fontSize values */
  textScale: number;
  /** Whether biometric unlock is enabled (native only) */
  biometricEnabled: boolean;
  setBiometricEnabled: (v: boolean) => void;
  /** Screen shown first when the app launches */
  startupScreen: StartupScreen;
  setStartupScreen: (s: StartupScreen) => void;
  /** HIGH ALERT drugs hide their dose until the user confirms (Point 6) */
  highAlertConfirm: boolean;
  setHighAlertConfirm: (v: boolean) => void;
  /** Whether the biometric preference has loaded from storage */
  prefsLoaded: boolean;
  /** Sync fresh guards (loop10-2 W2): real-ref version + snapshot,
   *  atomic guarded apply — prefs changed during a pull are never
   *  overwritten by the cloud copy. */
  getPrefsVersion: () => number;
  getPrefsSnapshot: () => { textSize: TextSize; startupScreen: StartupScreen };
  applySyncPreferences: (
    patch: { textSize?: TextSize | null; startupScreen?: StartupScreen | null },
    expectedVersion: number,
  ) => boolean;
}

const PREFS_KEY = "@peadscal_prefs_v1";

const PreferencesContext = createContext<PreferencesContextValue>({
  textSize: "medium",
  setTextSize: () => {},
  textScale: 1,
  biometricEnabled: false,
  setBiometricEnabled: () => {},
  startupScreen: "home",
  setStartupScreen: () => {},
  highAlertConfirm: true,
  setHighAlertConfirm: () => {},
  prefsLoaded: false,
  getPrefsVersion: () => 0,
  getPrefsSnapshot: () => ({ textSize: "medium", startupScreen: "home" }),
  applySyncPreferences: () => false,
});

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [textSize, setTextSizeState] = useState<TextSize>("medium");
  const [biometricEnabled, setBiometricEnabledState] = useState(false);
  const [startupScreen, setStartupScreenState] = useState<StartupScreen>("home");
  const [highAlertConfirm, setHighAlertConfirmState] = useState(true);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const versionRef = useRef(0);
  // Per-field launch-window dirty flags (loop11-2 M4): load must not
  // overwrite ANY toggle made before it resolves — previously only
  // textSize/startupScreen were guarded, high-alert/biometric were
  // silently reverted by the load.
  const dirtyRef = useRef({ textSize: false, startupScreen: false, highAlertConfirm: false, biometricEnabled: false });
  const persistChainRef = useRef<Promise<void>>(Promise.resolve());
  const textSizeRef = useRef<TextSize>("medium");
  const startupScreenRef = useRef<StartupScreen>("home");

  // Load persisted preferences on mount
  useEffect(() => {
    AsyncStorage.getItem(PREFS_KEY)
      .then((raw) => {
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as Partial<{
              textSize: TextSize;
              biometricEnabled: boolean;
              startupScreen: StartupScreen;
              highAlertConfirm: boolean;
            }>;
            if (!dirtyRef.current.textSize && (
              parsed.textSize === "small" ||
              parsed.textSize === "medium" ||
              parsed.textSize === "large" ||
              parsed.textSize === "xlarge"
            )) {
              textSizeRef.current = parsed.textSize;
              setTextSizeState(parsed.textSize);
            }
            if (!dirtyRef.current.startupScreen && (
              parsed.startupScreen === "home" ||
              parsed.startupScreen === "calculator" ||
              parsed.startupScreen === "emergency" ||
              parsed.startupScreen === "formulary"
            )) {
              startupScreenRef.current = parsed.startupScreen;
              setStartupScreenState(parsed.startupScreen);
            }
            if (!dirtyRef.current.highAlertConfirm && typeof parsed.highAlertConfirm === "boolean") {
              setHighAlertConfirmState(parsed.highAlertConfirm);
            }
            // Biometric only meaningful on native
            if (!dirtyRef.current.biometricEnabled && Platform.OS !== "web" && typeof parsed.biometricEnabled === "boolean") {
              setBiometricEnabledState(parsed.biometricEnabled);
            }
          } catch {}
        }
      })
      .finally(() => setPrefsLoaded(true));
  }, []);

  const persist = useCallback(
    (patch: Partial<{ textSize: TextSize; biometricEnabled: boolean; startupScreen: StartupScreen; highAlertConfirm: boolean }>) => {
      // Serialized read-modify-write (loop11-2 M4): two rapid
      // patches used to each read the old record and the second
      // write dropped the first patch. The chain makes each patch
      // read the previous patch's write.
      persistChainRef.current = persistChainRef.current.then(async () => {
        try {
          const raw = await AsyncStorage.getItem(PREFS_KEY);
          const current = raw ? JSON.parse(raw) : {};
          await AsyncStorage.setItem(PREFS_KEY, JSON.stringify({ ...current, ...patch }));
        } catch {}
      });
    },
    []
  );

  const setTextSize = useCallback(
    (s: TextSize) => {
      if (!(["small", "medium", "large", "xlarge"] as string[]).includes(s)) return; // bogus enum never NaNs fonts (M6)
      versionRef.current += 1;
      dirtyRef.current.textSize = true;
      textSizeRef.current = s;
      setTextSizeState(s);
      persist({ textSize: s });
    },
    [persist]
  );

  const setBiometricEnabled = useCallback(
    (v: boolean) => {
      if (Platform.OS === "web") return; // no-op on web
      dirtyRef.current.biometricEnabled = true;
      setBiometricEnabledState(v);
      persist({ biometricEnabled: v });
    },
    [persist]
  );

  const setStartupScreen = useCallback(
    (s: StartupScreen) => {
      if (!(["home", "calculator", "emergency", "formulary"] as string[]).includes(s)) return; // bogus enum never routes undefined (M6)
      versionRef.current += 1;
      dirtyRef.current.startupScreen = true;
      startupScreenRef.current = s;
      setStartupScreenState(s);
      persist({ startupScreen: s });
    },
    [persist]
  );

  const setHighAlertConfirm = useCallback(
    (v: boolean) => {
      dirtyRef.current.highAlertConfirm = true;
      setHighAlertConfirmState(v);
      persist({ highAlertConfirm: v });
    },
    [persist]
  );

  const getPrefsVersion = useCallback(() => versionRef.current, []);
  const getPrefsSnapshot = useCallback(() => ({
    textSize: textSizeRef.current, startupScreen: startupScreenRef.current,
  }), []);
  const applySyncPreferences = useCallback((
    patch: { textSize?: TextSize | null; startupScreen?: StartupScreen | null },
    expectedVersion: number,
  ) => {
    if (versionRef.current !== expectedVersion) return false; // changed during pull (W2)
    versionRef.current += 1;
    const stored: Record<string, string> = {};
    if (patch.textSize && (["small", "medium", "large", "xlarge"] as string[]).includes(patch.textSize)) {
      dirtyRef.current.textSize = true;
      textSizeRef.current = patch.textSize;
      setTextSizeState(patch.textSize);
      stored.textSize = patch.textSize;
    }
    if (patch.startupScreen && (["home", "calculator", "emergency", "formulary"] as string[]).includes(patch.startupScreen)) {
      dirtyRef.current.startupScreen = true;
      startupScreenRef.current = patch.startupScreen;
      setStartupScreenState(patch.startupScreen);
      stored.startupScreen = patch.startupScreen;
    }
    if (Object.keys(stored).length > 0) persist(stored);
    return true;
  }, [persist]);

  const textScale = TEXT_SCALE[textSize] ?? 1;

  return (
    <PreferencesContext.Provider
      value={{
        textSize,
        setTextSize,
        textScale,
        biometricEnabled,
        setBiometricEnabled,
        startupScreen,
        setStartupScreen,
        highAlertConfirm,
        setHighAlertConfirm,
        prefsLoaded,
        getPrefsVersion,
        getPrefsSnapshot,
        applySyncPreferences,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
