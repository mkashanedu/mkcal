import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { goBack } from "@/lib/nav";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";

const teal = Colors.light.tint;

export default function PrivacyPolicyScreen() {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const bg = isDark ? "#06231D" : "#F0F9FF";
  const card = isDark ? "#0B352B" : "#FFFFFF";
  const textPrimary = isDark ? "#E2E8F0" : "#0D1B2A";
  const textMuted = isDark ? "#83ACA1" : "#64748B";
  const border = isDark ? "#1D5243" : "#E2EFF6";

  const sections = [
    {
      icon: "database",
      color: teal,
      title: "What stays on your device",
      body: "Dose calculations, the formulary, calculators and simulators run locally on your device; the full app and its dosing data are inside the Android app, so it opens and calculates without internet after install; internet is used only for optional account sync, validated data-only updates and external links. Stored only on this device (app storage) are: your Assistant chat history and gap list; lab history, custom lab ranges/notes, lab reminders and language choice; any patient profiles you save and the current weight/age; calculation history; your notes and library bookmarks; study, exam and flashcard progress; growth entries, fluid-balance (I/O) entries including any patient label you typed, chest-drain entries, care-bundle and tracer-checklist ticks; theme choice; and small flags such as disclaimer acceptance and the What's New version you have seen. If you sign in, Firebase Authentication also keeps your signed-in session on this device (browser local storage on web, app storage in the installed app) so you stay signed in until you sign out. Preferences and favorites are also stored on this device — and, if you sign in, only the items listed in the next sections are synced to your account; the rest stays on this device unless you share/export it yourself. This storage is protected by your device lock and operating system — the app does not add its own encryption layer, so keep your device locked.",
    },
    {
      icon: "user",
      color: "#2563EB",
      title: "Account (optional)",
      body: "If you create an account, sign-in is handled by Google Firebase Authentication: your name (as the account display name), email and password are sent to Firebase Authentication to create the account, and your email and password to sign in (the password is not stored by the app or in the Firestore profile), or Google provides your name and email address for Google sign-in. We store a small profile in Google Firestore: your user ID, name, email address, clinical role, account creation date and — for Google sign-in — a provider field recording that you signed in with Google. The app's clinical tools do not require an account.",
    },
    {
      icon: "refresh-cw",
      color: "#0891B2",
      title: "Cloud sync when you are signed in",
      body: "While you are signed in, the app backs up and syncs the following to Google Firestore under your account (so signing in on a new device restores them): the last weight and age you entered, with their units (kg/lbs, years/months); your calculator favorites; your display preferences (text size and startup screen); your calculation history — for each of the 30 most recent calculations, the drug ID and name, the weight entered, the dose summary shown, and the date/time; and your favorites list, item by item (each favorite's ID, type — drug, antidote, calculator, infusion, tool or formulary — label, colour, and, where set, its category, route and any note you added). The synced backup and each synced favorite also carry an updated-at timestamp recording when they last changed. Changes are pushed automatically while you use the app, and favorites sync between signed-in devices. Data sent to Firebase travels over encrypted connections (HTTPS/TLS). No patient names or identifiers are included in this sync — but the weight, age and calculation history above do leave your device and are stored in Firestore under your account. If you do not sign in, none of this sync happens and everything stays on your device.",
    },
    {
      icon: "send",
      color: "#7C3AED",
      title: "Assistant — on this device",
      body: "The Assistant does not generate AI answers: questions you type there are matched against the app's own data on this device and are not sent anywhere; Dose Verify is calculated locally and the STICH handover fields are filled in by hand — handover notes are not sent anywhere. This version of the app has no report-photo scanning, no vial-photo reading and no voice entry: no lab photo, PDF or audio is sent to our server or to any AI service. Lab values are typed by hand and stay on this device unless you share, print or back them up yourself. If an earlier version of the app saved queued scan copies or your own AI key on this device, this version does not send them anywhere, but they can remain in app storage until you clear the app storage (or browser site data) or delete your account.",
    },
    {
      icon: "camera",
      color: "#0891B2",
      title: "Photos and files",
      body: "The app asks for photo/file access only when you tap a feature that needs it: the X-Ray guided check (a photo of the film, shown on that screen for the session only so you can compare it with the checklist), the ECG guided check (ECG photo, shown on that screen for the session only), and importing a backup file you choose. X-Ray and ECG photos are not sent anywhere and are not stored by the app. This version does not use the microphone. If you tap the read-aloud button, the result text is spoken by your browser/device voice service under its provider's terms. If you set a lab reminder, the app may ask for notification permission; the reminder (including any patient label and critical-value detail) is stored on this device and shown in the app when it fires; the browser notification itself is generic and does not include the patient label or critical-value detail. Tapping a library bookmark or other external link opens that website, which receives the usual web request under its own terms. The app does not access your location or contacts.",
    },
    {
      icon: "share-2",
      color: "#0891B2",
      title: "Sharing and export (only when you tap it)",
      body: "Nothing is shared or exported automatically. When you tap share, copy, print or export, the content you chose leaves this device to the app, person or file you chose (for example a share sheet, WhatsApp, a downloaded file or a printer), under that service's own terms; copied text goes to your clipboard. This can include: a backup file containing your saved patient profiles (label, weight, age) and lab history; a lab handover summary; the Assistant gap list; your notes; a ward handover summary listing saved patient labels with age and weight; a fluid-balance shift summary; and a patient drug chart, emergency sheet, ABG result, drug summary or study sheet you generated. The app itself does not send this content anywhere on its own — check it for patient identifiers before you share it.",
    },
    {
      icon: "shield",
      color: "#16A34A",
      title: "Patient data",
      body: "PeadsCal is a reference and calculation tool for healthcare professionals. It is not a medical record system: do not enter identifiable patient information. Assistant questions and handover notes stay on this device.",
    },
    {
      icon: "users",
      color: "#0D9488",
      title: "Third-party services",
      body: "The app uses Google Firebase (account sign-in, profile storage, and the signed-in sync/backup described above) and Netlify (hosting). The app does not update itself and offers no APK download: the installed app is updated through Google Play; when the app is online it may also check for a validated data-only update (dosing data only, never program code), and the website is current when reloaded online. Your browser/device read-aloud voice service, and any external website you open from a library link, process data as described above under their own terms. Data is shared with these services only as described above, to provide those features. The app contains no advertising and no analytics trackers, and your data is not sold.",
    },
    {
      icon: "book-open",
      color: "#D97706",
      title: "Institutional Guidelines",
      body: "Use of this app is subject to your institution's clinical guidelines and policies. Always verify doses against your local formulary and institutional protocols.",
    },
    {
      icon: "users",
      color: "#0D9488",
      title: "Children",
      body: "PeadsCal is a clinical tool intended for healthcare professionals (18+). It is not directed at children.",
    },
    {
      icon: "lock",
      color: "#7C3AED",
      title: "Your choices",
      body: "You can use the clinical tools without an account — signed out, nothing is synced, and signing out stops future sync (it does not delete the copy already in Firestore). You can clear chat history and the gap list in the Assistant, delete lab history, reminders, notes and saved profiles in their own tools at any time; clearing this app's storage (or your browser site data) removes the on-device data. While signed in: removing a favorite removes its synced copy, and clearing calculation history pushes the cleared history; changing preferences, weight or age pushes the new values. There is no separate clear button that wipes only the synced weight/age and preferences while keeping the account; the last values synced stay there until changed or the account is deleted. Deleting your account: in the app, Account then Delete account permanently deletes the Firebase account, the cloud profile and everything synced to it (last weight and age, favourites, preferences, recent calculations), and PeadsCal data stored on that device; the app reads the cloud back to confirm the data is gone before removing the account, and tells you plainly if a step fails. Without the app, peadscal.netlify.app/delete-account explains the same self-service deletion on the web and how to request deletion by email if you cannot sign in; we aim to complete a verified email request within 30 days. Deletion does not reach data on your other devices, files you exported or shared, or the operational records Netlify and Google Firebase keep under their own terms.",
    },
    {
      icon: "alert-triangle",
      color: "#E53E3E",
      title: "Medical disclaimer",
      body: "PeadsCal is a reference tool for healthcare professionals, for educational purposes. It is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. This application does not replace professional medical judgment, clinical expertise, or established institutional protocols. Always verify calculations independently, follow your institution's clinical guidelines, use your clinical judgment, and consult a qualified clinician before making clinical decisions.",
    },
    {
      icon: "edit-3",
      color: "#64748B",
      title: "Changes to this policy",
      body: "If this policy changes, the updated version will be posted at the same web address with a new date, and this in-app Privacy Policy screen will be updated to match.",
    },
    {
      icon: "mail",
      color: "#0D9488",
      title: "Contact us",
      body: "Questions about this policy, your account profile or synced data? Email us at mkstudio.support@gmail.com.",
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Platform.OS === "web" ? 20 : insets.top + 12,
            backgroundColor: isDark ? "#041B16" : "#FFFFFF",
            borderBottomColor: border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => goBack(router)}
            style={[styles.backBtn, { backgroundColor: isDark ? "#173F31" : "#F0F4F8" }]}
            activeOpacity={0.7}
          >
            <Feather name="arrow-left" size={18} color={teal} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: textPrimary }]}>
              Privacy Policy
            </Text>
            <Text style={[styles.headerSub, { color: textMuted }]}>
              PeadsCal Clinical Suite
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Intro card */}
        <View style={[styles.introCard, { backgroundColor: teal + "14", borderColor: teal + "40" }]}>
          <Feather name="info" size={18} color={teal} />
          <Text style={[styles.introText, { color: teal }]}>
            PeadsCal Privacy Policy — Last updated: January 2, 2027. Developer: MK STUDIO, Karachi, Pakistan. Contact: mkstudio.support@gmail.com. This screen states the same policy as the public Privacy Policy page. The clinical tools work without an account; the account and cloud sync below only involve data when you choose to use them.
          </Text>
        </View>

        {sections.map((s, i) => (
          <View
            key={i}
            style={[styles.section, { backgroundColor: card, borderColor: border }]}
          >
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIcon, { backgroundColor: s.color + "18" }]}>
                <Feather name={s.icon as any} size={18} color={s.color} />
              </View>
              <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                {s.title}
              </Text>
            </View>
            <Text style={[styles.sectionBody, { color: textMuted }]}>
              {s.body}
            </Text>
          </View>
        ))}

        {/* Footer */}
        <View style={[styles.footerCard, { backgroundColor: isDark ? "#0B352B" : "#F8FAFD", borderColor: border }]}>
          <Text style={[styles.footerText, { color: textMuted }]}>
            Developed by M. Kashan, RN
          </Text>
          <Text style={[styles.footerSub, { color: isDark ? "#2D4A6A" : "#CBD5E0" }]}>
            PeadsCal · Educational Use Only
          </Text>
          <Text style={[styles.footerSub, { color: textMuted, marginTop: 6 }]}>
            Contact: mkstudio.support@gmail.com
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  introCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  introText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 18,
  },
  section: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  sectionBody: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  footerCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: "center",
    marginTop: 4,
  },
  footerText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  footerSub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 4,
  },
});
