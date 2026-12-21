/**
 * AppDrawer — slide-in navigation + settings panel.
 * Settings include: theme, weight unit, text size, biometrics (native only),
 * cloud backup (scaffold), login, and privacy policy.
 */
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, usePathname } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDrawer } from "@/context/DrawerContext";
import { useTheme } from "@/context/ThemeContext";
import { useWeight, usePatientChangeReset } from "@/context/WeightContext";
import { SamePatientCorrection } from "@/components/SamePatientCorrection";
import { usePreferences, TextSize, STARTUP_SCREEN_OPTIONS } from "@/context/PreferencesContext";
import { useFavorites } from "@/context/FavoritesContext";
import Colors, { DarkTheme, LightTheme } from "@/constants/colors";
import { APP_DATA_LINE } from "@/lib/appInfo";
import { DRUGS } from "@/constants/allDrugs";
import { ShareAppCard } from "@/components/ShareAppCard";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.80, 340);

interface NavItem {
  label: string;
  icon: string;
  route: string;
  color: string;
  description: string;
  isEmergency?: boolean;
}

// Grouped menu — same items, routes and labels as before, organised so the
// drawer reads like a professional clinical app menu instead of one long list.
const NAV_GROUPS: { title: string; icon: string; items: NavItem[] }[] = [
  {
    title: "NAVIGATION",
    icon: "compass",
    items: [
      { label: "Dashboard", icon: "home", route: "/", color: "#0D9488", description: "Home screen" },
      { label: "EMERGENCY / RESUSCITATION", icon: "alert-triangle", route: "/emergency", color: "#DC2626", description: "Rapid resuscitation reference", isEmergency: true },
    ],
  },
  {
    title: "CALCULATORS",
    icon: "sliders",
    items: [
      { label: "Drug Calculator", icon: "sliders", route: "/calculator", color: "#0D9488", description: `${DRUGS.length} drug entries — references shown per drug` },
      { label: "Drug Infusions", icon: "activity", route: "/infusion", color: "#059669", description: "IV drip & infusion calculator" },
      { label: "Study & Learning", icon: "book-open", route: "/tool/study", color: "#7C3AED", description: "Illustrated topics · flashcards · MCQs" },
    ],
  },
  {
    title: "REFERENCE",
    icon: "book-open",
    items: [
      { label: "Formulary", icon: "book-open", route: "/formulary", color: "#0D9488", description: "Tablets, syrups, nebulisers & IV" },
      { label: "Toxicology & Antidotes", icon: "shield", route: "/toxicology", color: "#991B1B", description: "Antidotes with weight-based dosing" },
      { label: "Tools & Hubs", icon: "tool", route: "/tools", color: "#16A34A", description: "Every tool in its own hub · Ventilator · Scores · Safety" },
      { label: "Y-Site Compatibility", icon: "git-merge", route: "/ysite", color: "#0F766E", description: "Can 2 IV drugs share one line?" },
      { label: "Patient Safety — JCI IPSG", icon: "shield", route: "/tool/patient-safety", color: "#059669", description: "IPSG 8th edition · 5 goals · falls (AOP.02.00)" },
    ],
  },
  {
    title: "PERSONAL",
    icon: "star",
    items: [
      { label: "Favorites", icon: "star", route: "/favorites", color: "#D97706", description: "Your starred drugs & infusions" },
      { label: "Calculation History", icon: "clock", route: "/history", color: "#64748B", description: "Your recent dose calculations" },
    ],
  },
];

// ── Section label with a small icon — one rhythm for every group ────────────
function DrawerSectionLabel({ icon, label, color }: { icon: string; label: string; color: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 18, paddingVertical: 6, marginTop: 4 }}>
      <Feather name={icon as any} size={12} color={color} />
      <Text style={{ fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1.2, color }}>{label}</Text>
    </View>
  );
}

const TEXT_SIZE_OPTIONS: { key: TextSize; label: string }[] = [
  { key: "medium", label: "Normal" },
  { key: "large",  label: "Large" },
  { key: "xlarge", label: "Extra Large" },
];

// ── Drawer Row helpers ────────────────────────────────────────────────────────
function SettingsDivider({ color }: { color: string }) {
  return <View style={{ height: 1, backgroundColor: color, marginHorizontal: 12 }} />;
}

function SettingsRow({
  icon, label, sublabel, color, right, onPress, stackRight,
}: {
  icon: string; label: string; sublabel?: string; color: string;
  right?: React.ReactNode; onPress?: () => void;
  /** Render `right` on its own line below the label — for wide controls
   *  (e.g. 4 word chips) that would otherwise crush the label column. */
  stackRight?: boolean;
}) {
  const { textScale } = usePreferences();
  // O 2026-12-21 screenshot bug: static styles are light-theme navy, so
  // settings labels were unreadable in dark. Theme the row here.
  const { isDark } = useTheme();
  const labelColor = isDark ? "#FFFFFF" : "#0D1B2A";
  const subColor = isDark ? "#83ACA1" : "#64748B";
  const Inner = stackRight ? (
    <View style={[styles.settingsRow, { flexWrap: "wrap" }]}>
      <View style={[styles.settingsIcon, { backgroundColor: color + "18" }]}>
        <Feather name={icon as any} size={15} color={color} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.settingsRowLabel, { fontSize: Math.round(13 * textScale), color: labelColor }]}>{label}</Text>
        {sublabel ? <Text style={[styles.settingsRowSub, { fontSize: Math.round(11 * textScale), color: subColor }]}>{sublabel}</Text> : null}
      </View>
      <View style={{ width: "100%", marginTop: 8, paddingLeft: 42 }}>
        {right}
      </View>
    </View>
  ) : (
    <View style={styles.settingsRow}>
      <View style={[styles.settingsIcon, { backgroundColor: color + "18" }]}>
        <Feather name={icon as any} size={15} color={color} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.settingsRowLabel, { fontSize: Math.round(13 * textScale), color: labelColor }]}>{label}</Text>
        {sublabel ? <Text style={[styles.settingsRowSub, { fontSize: Math.round(11 * textScale), color: subColor }]}>{sublabel}</Text> : null}
      </View>
      {right}
    </View>
  );
  return onPress ? (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75}>{Inner}</TouchableOpacity>
  ) : (
    <View>{Inner}</View>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export function AppDrawer() {
  const { isOpen, closeDrawer } = useDrawer();
  const { isDark, toggleDark }  = useTheme();
  const { weightUnit, setWeightUnit, weight, weightConfirmed, age, profiles, activeProfileId, profileStorageWarning, profileStorageWarningKind, profileStorageReadFailed, profileStorageDamaged, invalidProfileRecordCount, saveCurrentAsProfile, switchProfile, deleteProfile, retryProfileStorage, removeDamagedProfileRecords } = useWeight();
  const [profileName, setProfileName] = useState("");
  // Loop28-2 m-a27: save result + damaged-data recovery are
  // explicit in the Patients list — never a silent
  // session-only save or a trapped damaged roster.
  // Loop29-2 m-c28: the save message carries its kind so a
  // later warning-state change can refresh it instead of
  // leaving "Profile saved ✓" beside a session-only warning
  // (write failing after the save, or a pending read landing
  // on damaged bytes).
  const [profileSaveMessageState, setProfileSaveMessageState] =
    useState<{ text: string; kind: string }>({ text: "", kind: "other" });
  const profileSaveMessage = profileSaveMessageState.text;
  const setProfileSaveMessage = (text: string, kind = "other") =>
    setProfileSaveMessageState({ text, kind });
  const [confirmRemoveDamaged, setConfirmRemoveDamaged] = useState(false);
  const [removingDamaged, setRemovingDamaged] = useState(false);
  // Identity-bound (loop12-2 m3): a name typed for child A must
  // not survive a patient switch and label child B on save.
  usePatientChangeReset(() => {
    setProfileName("");
    setProfileSaveMessage("");
  }, "identity");
  // A stale recovery confirm must not greet the next
  // damaged state already armed.
  useEffect(() => {
    if (!profileStorageDamaged && invalidProfileRecordCount === 0)
      setConfirmRemoveDamaged(false);
  }, [profileStorageDamaged, invalidProfileRecordCount]);
  // Loop29-2 m-c28: refresh a save message the new warning
  // state contradicts; upgrade a pending/session-only save
  // once the warning clears (it reached storage).
  const prevWarningKindRef = useRef(profileStorageWarningKind);
  useEffect(() => {
    const prev = prevWarningKindRef.current;
    prevWarningKindRef.current = profileStorageWarningKind;
    if (prev === profileStorageWarningKind) return;
    setProfileSaveMessageState((cur) => {
      if (!cur.text) return cur;
      if ((cur.kind === "pending" || cur.kind === "session-only") &&
          profileStorageWarningKind === null)
        return { text: "Profile saved ✓", kind: "saved" };
      if ((cur.kind === "saved" || cur.kind === "pending") &&
          profileStorageWarningKind !== null &&
          profileStorageWarningKind !== "invalid")
        return {
          text: "⚠ Profile storage status changed — the profile may exist only for this session. See the warning above.",
          kind: "other",
        };
      if (cur.kind === "pending" &&
          profileStorageWarningKind === "invalid")
        return {
          text: "⚠ Profile storage status changed — see the warning above about invalid stored records.",
          kind: "other",
        };
      if (cur.kind === "retry" &&
          profileStorageWarningKind !== "read-failed")
        return { text: "", kind: "other" };
      return cur;
    });
  }, [profileStorageWarningKind]);
  const { textSize, setTextSize, textScale, biometricEnabled, setBiometricEnabled, startupScreen, setStartupScreen, highAlertConfirm, setHighAlertConfirm } = usePreferences();
  const { syncNow, syncStatus, syncMessage } = useFavorites();
  const insets = useSafeAreaInsets();

  const slideAnim    = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const [visible, setVisible]           = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupDone, setBackupDone]     = useState(false);

  const pathname   = usePathname();
  const teal       = Colors.light.tint;
  const bg         = isDark ? "#041B16" : "#FFFFFF";
  const border     = isDark ? "#1D5243" : "#E2EFF6";
  const textPrimary = isDark ? "#FFFFFF" : "#0D1B2A";
  const textMuted  = isDark ? "#83ACA1" : "#64748B";
  const settingsBg = isDark ? "#0A2E25" : "#F4F8FC";
  const brandGradient = isDark ? DarkTheme.brandGradient : LightTheme.brandGradient;
  // On the light theme the header band is teal — its text flips to white.
  const headerNameColor = isDark ? textPrimary : "#FFFFFF";
  const headerSubColor  = isDark ? textMuted : "#CFF7EE";

  // Inject style vars for SettingsRow (can't easily use context from style fn)
  const rowLabelColor = textPrimary;
  const rowSubColor   = textMuted;

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      setSettingsOpen(false);
      setBackupDone(false);
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 12 }),
        Animated.timing(backdropAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: -DRAWER_WIDTH, duration: 200, useNativeDriver: true }),
        Animated.timing(backdropAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => setVisible(false));
    }
  }, [isOpen]);

  function navigate(route: string) {
    closeDrawer();
    setTimeout(() => { router.push(route as any); }, 180);
  }

  function goPrivacyPolicy() {
    closeDrawer();
    setTimeout(() => { router.push("/privacy-policy" as any); }, 180);
  }

  function goTerms() {
    closeDrawer();
    setTimeout(() => { router.push("/terms" as any); }, 180);
  }

  async function handleBackup() {
    if (backupLoading) return;
    setBackupLoading(true);
    setBackupDone(false);
    const success = await syncNow();
    setBackupLoading(false);
    setBackupDone(success);
  }

  if (!visible && !isOpen) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={closeDrawer} statusBarTranslucent>
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />
        </Animated.View>

        <Animated.View
          style={[
            styles.drawer,
            {
              width: DRAWER_WIDTH,
              backgroundColor: bg,
              transform: [{ translateX: slideAnim }],
              paddingTop: Platform.OS === "web" ? 16 : insets.top,
              paddingBottom: insets.bottom + 8,
            },
          ]}
        >
          {/* ── Header — brand gradient band ── */}
          <View style={[styles.drawerHeader, { borderBottomColor: border, overflow: "hidden" }]}>
            <LinearGradient
              colors={brandGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <View style={styles.drawerBrand}>
              <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: isDark ? "#0D9488" : "rgba(255,255,255,0.22)", borderWidth: isDark ? 0 : 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center", marginRight: 10 }}><Feather name="activity" size={23} color="#FFFFFF" /></View>
              <View>
                <Text style={[styles.brandName, { color: headerNameColor }]}>PeadsCal</Text>
                <Text style={[styles.brandSub, { color: headerSubColor }]}>Pediatric Clinical Suite</Text>
                <Text style={{ fontSize: 10, fontFamily: "Inter_500Medium", color: headerSubColor, marginTop: 1 }}>by M. Kashan, RN</Text>
              </View>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close menu" onPress={closeDrawer}
              style={[styles.closeBtn, { backgroundColor: isDark ? "#173F31" : "rgba(255,255,255,0.20)" }]}
              activeOpacity={0.7}>
              <Feather name="x" size={18} color={isDark ? textMuted : "#FFFFFF"} />
            </TouchableOpacity>
          </View>

          {/* ── Scrollable body — nav + settings + share + footer.
              (Was a plain View with a web-only overflow:"scroll" style:
              on native the lower items were cut off on shorter screens
              once Settings expanded. The header stays fixed above.) ── */}
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          {/* ── Nav — grouped, with an active-state highlight ── */}
          {NAV_GROUPS.map((group) => (
            <View key={group.title}>
              <DrawerSectionLabel icon={group.icon} label={group.title} color={textMuted} />
              {group.items.map((item) => {
                const isActive = pathname === item.route;
                return (
            <TouchableOpacity key={item.label} onPress={() => navigate(item.route)}
              activeOpacity={0.75}
              style={[
                styles.navItem,
                item.isEmergency && styles.emergencyNavItem,
                item.isEmergency && { backgroundColor: "#DC262612", borderColor: "#DC262630" },
                isActive && { backgroundColor: item.color + "16" },
              ]}
            >
              {isActive && (
                <View style={{ position: "absolute", left: 0, top: 8, bottom: 8, width: 3.5, borderRadius: 2, backgroundColor: item.color }} />
              )}
              <View style={[styles.navIcon, { backgroundColor: item.isEmergency ? "#DC262620" : isActive ? item.color : item.color + "18" }]}>
                <Feather name={item.icon as any} size={18} color={item.isEmergency ? item.color : isActive ? "#FFFFFF" : item.color} />
              </View>
              <View style={styles.navText}>
                <Text
                  style={[styles.navLabel, {
                    color: item.isEmergency ? "#DC2626" : textPrimary,
                    fontFamily: item.isEmergency || isActive ? "Inter_700Bold" : "Inter_600SemiBold",
                    fontSize: Math.round(13 * textScale),
                  }]}
                  numberOfLines={1} adjustsFontSizeToFit
                >
                  {item.label}
                </Text>
                <Text style={[styles.navDesc, { color: item.isEmergency ? "#DC262699" : textMuted, fontSize: Math.round(11 * textScale) }]} numberOfLines={1}>
                  {item.description}
                </Text>
              </View>
              <Feather name="chevron-right" size={15} color={item.isEmergency ? "#DC262666" : isDark ? "#52796D" : "#CBD5E0"} />
            </TouchableOpacity>
                );
              })}
            </View>
          ))}

          <View style={[styles.divider, { backgroundColor: border }]} />

          {/* ── Settings ── */}
          <DrawerSectionLabel icon="settings" label="SETTINGS" color={textMuted} />

          <TouchableOpacity onPress={() => setSettingsOpen((v) => !v)}
            activeOpacity={0.75} style={styles.navItem}>
            <View style={[styles.navIcon, { backgroundColor: "#64748B18" }]}>
              <Feather name="settings" size={18} color="#64748B" />
            </View>
            <View style={styles.navText}>
              <Text style={[styles.navLabel, { color: textPrimary }]}>Settings &amp; Preferences</Text>
              <Text style={[styles.navDesc, { color: textMuted }]}>Theme · Units · Text Size · Security</Text>
            </View>
            <Feather name={settingsOpen ? "chevron-up" : "chevron-down"} size={15} color={isDark ? "#52796D" : "#CBD5E0"} />
          </TouchableOpacity>

          {settingsOpen && (
            <View style={[styles.settingsPanel, { backgroundColor: settingsBg, borderColor: border }]}>

              {/* ── Theme ── */}
              <SettingsRow
                icon="moon"
                label="Night Mode"
                sublabel={isDark ? "On — dark appearance" : "Off — light appearance"}
                color={teal}
                onPress={toggleDark}
                right={
                  <Switch
                    value={isDark}
                    onValueChange={toggleDark}
                    trackColor={{ false: "#CBD5E1", true: teal + "60" }}
                    thumbColor={isDark ? teal : "#94A3B8"}
                    ios_backgroundColor="#CBD5E1"
                  />
                }
              />

              <SettingsDivider color={border} />

              {/* ── Weight Unit ── */}
              <SettingsRow
                icon="activity"
                label="Default Weight Unit"
                sublabel={`Currently: ${weightUnit === "kg" ? "Kilograms (kg)" : "Pounds (lbs)"}`}
                color="#0D9488"
                right={
                  <View style={styles.segmentRow}>
                    {(["kg", "lbs"] as const).map((u) => (
                      <TouchableOpacity
                        key={u}
                        onPress={() => setWeightUnit(u)}
                        style={[
                          styles.segmentBtn,
                          { borderColor: border, backgroundColor: weightUnit === u ? "#0D9488" : "transparent" },
                        ]}
                      >
                        <Text style={{ fontSize: 11, fontFamily: "Inter_700Bold",
                          color: weightUnit === u ? "#FFFFFF" : textMuted }}>
                          {u.toUpperCase()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                }
              />

              <SettingsDivider color={border} />

              {/* ── Text Size ── */}
              <SettingsRow
                icon="type"
                label="Clinical Display Text Size"
                sublabel={`Currently: ${TEXT_SIZE_OPTIONS.find((o) => o.key === textSize)?.label ?? "Normal"}`}
                color="#7C3AED"
                right={
                  <View style={styles.segmentRow}>
                    {TEXT_SIZE_OPTIONS.map((opt) => (
                      <TouchableOpacity
                        key={opt.key}
                        onPress={() => setTextSize(opt.key)}
                        style={[
                          styles.segmentBtn,
                          { borderColor: border, backgroundColor: textSize === opt.key ? "#7C3AED" : "transparent" },
                        ]}
                      >
                        <Text style={{ fontSize: 11, fontFamily: "Inter_700Bold",
                          color: textSize === opt.key ? "#FFFFFF" : textMuted }}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                }
              />

              <SettingsDivider color={border} />

              {/* ── Data Backup ── */}
              <SettingsRow
                icon="save"
                label="Data Backup"
                sublabel="Profiles + lab history · export / import"
                color="#64748B"
                onPress={() => { closeDrawer(); setTimeout(() => { router.push("/tool/backup" as any); }, 180); }}
                right={<Feather name="chevron-right" size={16} color={textMuted} />}
              />

              <SettingsDivider color={border} />

              {/* ── Startup Screen ── */}
              <SettingsRow
                stackRight
                icon="home"
                label="Startup Screen"
                sublabel="Which screen opens first"
                color="#14B8A6"
                right={
                  <View style={styles.segmentRow}>
                    {STARTUP_SCREEN_OPTIONS.map((opt) => (
                      <TouchableOpacity
                        key={opt.key}
                        onPress={() => setStartupScreen(opt.key)}
                        style={[
                          styles.segmentBtn,
                          { borderColor: border, backgroundColor: startupScreen === opt.key ? "#14B8A6" : "transparent" },
                        ]}
                      >
                        <Text style={{ fontSize: 10, fontFamily: "Inter_700Bold",
                          color: startupScreen === opt.key ? "#FFFFFF" : textMuted }}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                }
              />

              <SettingsDivider color={border} />

              {/* ── Patient profiles (Point 1) ── */}
              <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
                <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: isDark ? "#FFFFFF" : "#0D1B2A" }}>Patients</Text>
                <Text style={{ fontSize: 11.5, color: textMuted, fontFamily: "Inter_400Regular", marginTop: 2 }}>
                  Save the weight for each bed — one tap switches the patient. Current: {weightConfirmed ? `${weight} kg` : "not set"}
                </Text>
                <SamePatientCorrection isDark={isDark} />
                {profileStorageWarning ? (
                  <View style={{ marginTop: 8, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: "#F59E0B", backgroundColor: "#F59E0B22" }}>
                    <Text style={{ fontSize: 11.5, lineHeight: 16, color: isDark ? "#FCD34D" : "#92400E", fontFamily: "Inter_600SemiBold" }}>
                      {profileStorageWarning}
                    </Text>
                    {profileStorageDamaged || invalidProfileRecordCount > 0 ? (
                      confirmRemoveDamaged ? (
                        <View style={{ marginTop: 8 }}>
                          <Text style={{ fontSize: 11.5, lineHeight: 16, color: isDark ? "#FCD34D" : "#92400E", fontFamily: "Inter_400Regular" }}>
                            {profileStorageDamaged
                              ? "Permanently remove the damaged stored profile data? Profiles shown above (this session) will then be stored. The damaged data cannot be recovered and there is no Undo."
                              : `Permanently remove ${invalidProfileRecordCount} invalid/malformed stored record(s)? Shown and hidden valid profiles are kept. The removed records cannot be recovered and there is no Undo.`}
                          </Text>
                          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                            <TouchableOpacity
                              disabled={removingDamaged}
                              onPress={() => {
                                setRemovingDamaged(true);
                                void removeDamagedProfileRecords().then((result) => {
                                  setRemovingDamaged(false);
                                  setConfirmRemoveDamaged(false);
                                  // Loop29-2 m-b28: "partial" means
                                  // the damaged data WAS removed —
                                  // never report it as NOT removed.
                                  setProfileSaveMessage(
                                    result === "removed"
                                      ? "Damaged profile data removed ✓ — shown profiles are now stored."
                                      : result === "partial"
                                        ? "Damaged profile data removed ✓ — shown profiles are stored, but a profile change made during removal could not be written to storage and may exist only for this session. See the warning above."
                                        : "Damaged profile data was NOT removed — see the warning above.");
                                });
                              }}
                              activeOpacity={0.8}
                              style={{ flex: 1, backgroundColor: "#DC2626", borderRadius: 10, paddingVertical: 9, alignItems: "center", opacity: removingDamaged ? 0.6 : 1 }}
                            >
                              <Text style={{ color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 12, textAlign: "center" }}>Permanently remove</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              disabled={removingDamaged}
                              onPress={() => setConfirmRemoveDamaged(false)}
                              activeOpacity={0.8}
                              style={{ flex: 1, borderColor: border, borderWidth: 1.5, borderRadius: 10, paddingVertical: 9, alignItems: "center" }}
                            >
                              <Text style={{ color: textPrimary, fontFamily: "Inter_700Bold", fontSize: 12, textAlign: "center" }}>Cancel — keep data</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ) : (
                        <TouchableOpacity
                          onPress={() => setConfirmRemoveDamaged(true)}
                          activeOpacity={0.8}
                          style={{ marginTop: 8, borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 10, paddingVertical: 9, alignItems: "center" }}
                        >
                          <Text style={{ color: "#DC2626", fontFamily: "Inter_700Bold", fontSize: 12, textAlign: "center" }}>Remove damaged profile data…</Text>
                        </TouchableOpacity>
                      )
                    ) : profileStorageReadFailed ? (
                      // Loop29-2 m-c28: retry-read only while a
                      // roster read has actually failed — for
                      // write-failure/unpersisted warnings it
                      // no-ops, so no dead button.
                      <TouchableOpacity
                        onPress={() => {
                          setProfileSaveMessage("Retrying stored profiles…", "retry");
                          // Loop30-2 m-c29: settle the retry
                          // message from the retry outcome
                          // itself — a failed-again retry does
                          // not change the warning kind, so the
                          // kind-change effect never cleared
                          // "Retrying…" and it stood forever.
                          void retryProfileStorage().then((outcome) => {
                            setProfileSaveMessageState((cur) =>
                              cur.kind !== "retry" ? cur
                              : outcome === "failed"
                                ? { text: "⚠ Stored profiles still could not be read — see the warning above and tap Retry again when storage recovers.", kind: "other" }
                                : { text: "", kind: "other" });
                          });
                        }}
                        activeOpacity={0.8}
                        style={{ marginTop: 8, borderColor: "#D97706", borderWidth: 1.5, borderRadius: 10, paddingVertical: 9, alignItems: "center" }}
                      >
                        <Text style={{ color: "#D97706", fontFamily: "Inter_700Bold", fontSize: 12, textAlign: "center" }}>Retry reading stored profiles</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : null}
                {profiles.map((p) => (
                  <View key={p.id} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
                    <TouchableOpacity onPress={() => switchProfile(p.id)} activeOpacity={0.8} style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: activeProfileId === p.id ? "#14B8A6" : border, backgroundColor: activeProfileId === p.id ? "#14B8A622" : "transparent" }}>
                      <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: isDark ? "#C9E8DF" : "#0D1B2A" }}>{p.name} · {p.weightKg} kg{p.ageYears >= 0 ? ` · ${p.ageYears} yrs` : " · age not set"}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => { deleteProfile(p.id); if (profileStorageWarning) setProfileSaveMessage("Profile removed for this session — stored profile data still needs the recovery above, so this change may not be stored yet."); }} activeOpacity={0.7} style={{ padding: 8 }}>
                      <Feather name="trash-2" size={15} color="#DC2626" />
                    </TouchableOpacity>
                  </View>
                ))}
                <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                  <TextInput
                    value={profileName}
                    onChangeText={setProfileName}
                    maxLength={60}
                    placeholder="Bed / name (e.g. Bed 4)"
                    placeholderTextColor={textMuted}
                    style={{ flex: 1, borderWidth: 1, borderColor: border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, color: isDark ? "#FFFFFF" : "#0D1B2A", fontFamily: "Inter_400Regular" }}
                  />
                  <TouchableOpacity
                    onPress={() => {
                      const status = saveCurrentAsProfile(profileName);
                      if (status === "refused") {
                        setProfileSaveMessage(weightConfirmed
                          ? "Profile NOT saved — enter a bed/name (or the profile list is full)."
                          : "Profile NOT saved — set a confirmed weight first, then save.");
                        return; // keep the typed name
                      }
                      setProfileName("");
                      setProfileSaveMessage(
                        status === "saved" ? "Profile saved ✓"
                        : status === "session-only"
                          ? "⚠ Profile NOT saved to storage — it exists only for this session until the damaged data above is removed or a backup is imported."
                          : "⚠ Profile not stored yet — stored profiles are still being read or replaced; it will be stored when that finishes, otherwise it exists only for this session.",
                        status);
                    }}
                    activeOpacity={0.8}
                    style={{ backgroundColor: "#14B8A6", borderRadius: 10, paddingHorizontal: 14, justifyContent: "center" }}
                  >
                    <Text style={{ color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 12.5 }}>Save</Text>
                  </TouchableOpacity>
                </View>
                {profileSaveMessage ? (
                  <Text style={{ fontSize: 11.5, lineHeight: 16, marginTop: 8, color: textMuted, fontFamily: "Inter_600SemiBold" }}>
                    {profileSaveMessage}
                  </Text>
                ) : null}
              </View>

              <SettingsDivider color={border} />

              {/* ── High-Alert dose confirm (Point 6) ── */}
              <SettingsRow
                icon="alert-octagon"
                label="High-Alert Confirm"
                sublabel="Ask to confirm the weight before a HIGH ALERT dose is shown"
                color="#DC2626"
                right={
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    {[{ k: true, l: "ON" }, { k: false, l: "OFF" }].map((o) => (
                      <TouchableOpacity
                        key={o.l}
                        onPress={() => setHighAlertConfirm(o.k)}
                        style={[styles.segmentBtn, { borderColor: border, backgroundColor: highAlertConfirm === o.k ? "#DC2626" : "transparent" }]}
                      >
                        <Text style={{ fontSize: 10, fontFamily: "Inter_700Bold", color: highAlertConfirm === o.k ? "#FFFFFF" : textMuted }}>{o.l}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                }
              />

              <SettingsDivider color={border} />

              {/* ── Version footer (Point 9) ── */}
              <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
                <Text style={{ fontSize: 11, color: textMuted, fontFamily: "Inter_400Regular", textAlign: "center" }}>{APP_DATA_LINE}</Text>
              </View>

              <SettingsDivider color={border} />

              {/* ── Biometrics (native only) ── */}
              {Platform.OS !== "web" ? (
                <>
                  <SettingsRow
                    icon="lock"
                    label="Face ID / Fingerprint"
                    sublabel="Unlock app with biometrics"
                    color="#0D9488"
                    right={
                      <Switch
                        value={biometricEnabled}
                        onValueChange={setBiometricEnabled}
                        trackColor={{ false: "#CBD5E1", true: "#0D948860" }}
                        thumbColor={biometricEnabled ? "#0D9488" : "#94A3B8"}
                        ios_backgroundColor="#CBD5E1"
                      />
                    }
                  />
                  <SettingsDivider color={border} />
                </>
              ) : (
                <>
                  <View style={styles.settingsRow}>
                    <View style={[styles.settingsIcon, { backgroundColor: "#94A3B818" }]}>
                      <Feather name="lock" size={15} color="#94A3B8" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.settingsRowLabel, { color: "#94A3B8" }]}>
                        Face ID / Fingerprint
                      </Text>
                      <Text style={[styles.settingsRowSub, { color: "#94A3B8" }]}>
                        Available on native app only
                      </Text>
                    </View>
                    <View style={[styles.nativeBadge, { backgroundColor: "#94A3B820", borderColor: "#94A3B840" }]}>
                      <Text style={{ fontSize: 9, fontFamily: "Inter_700Bold", color: "#94A3B8" }}>
                        NATIVE
                      </Text>
                    </View>
                  </View>
                  <SettingsDivider color={border} />
                </>
              )}

              {/* ── Cloud Backup ── */}
              <TouchableOpacity onPress={handleBackup} activeOpacity={0.8} disabled={backupLoading}>
                <View style={styles.settingsRow}>
                  <View style={[styles.settingsIcon, { backgroundColor: backupDone ? "#16A34A18" : "#F59E0B18" }]}>
                    {backupLoading ? (
                      <ActivityIndicator size="small" color="#F59E0B" />
                    ) : (
                      <Feather name={backupDone ? "check-circle" : "upload-cloud"} size={15}
                        color={backupDone ? "#16A34A" : "#F59E0B"} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.settingsRowLabel, { color: backupDone ? "#16A34A" : rowLabelColor }]}>
                      {backupDone ? "Backup Complete!" : "Backup Favorites to Cloud"}
                    </Text>
                    <Text style={[styles.settingsRowSub, { color: rowSubColor }]}>
                      {backupLoading
                        ? "Uploading…"
                        : backupDone
                        ? "Favorites synced successfully"
                        : syncStatus === "error"
                        ? syncMessage
                        : syncStatus === "synced"
                        ? syncMessage
                        : "Sync your favorites across devices"}
                    </Text>
                  </View>
                  {!backupLoading && !backupDone && syncStatus === "syncing" && (
                    <ActivityIndicator size="small" color="#F59E0B" />
                  )}
                </View>
              </TouchableOpacity>

              <SettingsDivider color={border} />

              {/* ── Login ── */}
              <TouchableOpacity activeOpacity={0.8}
                onPress={() => { closeDrawer(); setTimeout(() => router.push("/login" as any), 180); }}>
                <View style={styles.settingsRow}>
                  <View style={[styles.settingsIcon, { backgroundColor: teal + "18" }]}>
                    <Feather name="log-in" size={15} color={teal} />
                  </View>
                  <Text style={[styles.settingsRowLabel, { color: rowLabelColor, flex: 1 }]}>
                    Login / Account
                  </Text>
                  <Feather name="chevron-right" size={14} color={isDark ? "#52796D" : "#CBD5E0"} />
                </View>
              </TouchableOpacity>

              <SettingsDivider color={border} />

              {/* ── Privacy Policy ── */}
              <TouchableOpacity onPress={goPrivacyPolicy} activeOpacity={0.8}>
                <View style={styles.settingsRow}>
                  <View style={[styles.settingsIcon, { backgroundColor: "#64748B18" }]}>
                    <Feather name="shield" size={15} color="#64748B" />
                  </View>
                  <Text style={[styles.settingsRowLabel, { color: rowLabelColor, flex: 1 }]}>
                    Privacy Policy
                  </Text>
                  <Feather name="chevron-right" size={14} color={isDark ? "#52796D" : "#CBD5E0"} />
                </View>
              </TouchableOpacity>

              {/* ── Terms of Use ── */}
              <TouchableOpacity onPress={goTerms} activeOpacity={0.8}>
                <View style={styles.settingsRow}>
                  <View style={[styles.settingsIcon, { backgroundColor: "#64748B18" }]}>
                    <Feather name="file-text" size={15} color="#64748B" />
                  </View>
                  <Text style={[styles.settingsRowLabel, { color: rowLabelColor, flex: 1 }]}>
                    Terms of Use
                  </Text>
                  <Feather name="chevron-right" size={14} color={isDark ? "#52796D" : "#CBD5E0"} />
                </View>
              </TouchableOpacity>
            </View>
          )}

          {/* ── Share PeadsCal ── */}
          <TouchableOpacity onPress={() => setShareOpen((v) => !v)}
            activeOpacity={0.75} style={styles.navItem}>
            <View style={[styles.navIcon, { backgroundColor: "#0D948818" }]}>
              <Feather name="share-2" size={18} color="#0D9488" />
            </View>
            <View style={styles.navText}>
              <Text style={[styles.navLabel, { color: textPrimary }]}>Share PeadsCal</Text>
              <Text style={[styles.navDesc, { color: textMuted }]}>QR code · the app link for colleagues</Text>
            </View>
            <Feather name={shareOpen ? "chevron-up" : "chevron-down"} size={15} color={isDark ? "#52796D" : "#CBD5E0"} />
          </TouchableOpacity>

          {shareOpen && (
            <View style={[styles.settingsPanel, { backgroundColor: settingsBg, borderColor: border }]}>
              <ShareAppCard isDark={isDark} />
            </View>
          )}

          {/* ── Footer ── */}
          <View style={styles.drawerFooter}>
            <Text style={[styles.footerText, { color: textMuted }]}>
              Developed by M. Kashan, RN
            </Text>
            <Text style={[styles.footerSub, { color: isDark ? "#40685C" : "#CBD5E0" }]}>
              PeadsCal · Pediatric Clinical Reference
            </Text>
          </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: "row" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.50)" },
  drawer: {
    position: "absolute", left: 0, top: 0, bottom: 0,
    shadowColor: "#000", shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.20, shadowRadius: 20, elevation: 24,
  },
  drawerHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 18, paddingVertical: 16, borderBottomWidth: 1, marginBottom: 4,
  },
  drawerBrand: { flexDirection: "row", alignItems: "center", gap: 12 },
  brandDot: { width: 36, height: 36, borderRadius: 10 },
  brandName: { fontSize: 17, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  brandSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1, letterSpacing: 0.3 },
  closeBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },

  sectionLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1.2, paddingHorizontal: 18, paddingVertical: 6, marginTop: 2 },

  navItem: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, marginHorizontal: 6, borderRadius: 12, gap: 12 },
  emergencyNavItem: { borderWidth: 1, marginVertical: 2 },
  navIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  navText: { flex: 1, minWidth: 0 },
  navLabel: { fontSize: 13, letterSpacing: -0.1 },
  navDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },

  divider: { height: 1, marginHorizontal: 18, marginVertical: 8 },

  settingsPanel: { marginHorizontal: 8, borderRadius: 14, borderWidth: 1, overflow: "hidden", marginBottom: 4 },

  settingsRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 11, gap: 10 },
  settingsIcon: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  settingsRowLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#0D1B2A" },
  settingsRowSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1, color: "#64748B" },

  segmentRow: { flexDirection: "row", gap: 4, flexWrap: "wrap" },
  segmentBtn: {
    paddingHorizontal: 9, paddingVertical: 5, borderRadius: 6, borderWidth: 1.5,
    alignItems: "center", justifyContent: "center",
  },

  nativeBadge: {
    paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },

  drawerFooter: { marginTop: "auto", paddingHorizontal: 18, paddingTop: 12, alignItems: "center" },
  footerText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  footerSub: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 2 },
});
