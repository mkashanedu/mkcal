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
      body: "Dose calculations, the formulary, calculators and simulators run locally on your device and work offline. Stored only on this device (app storage) are: your Assistant chat history and gap list; lab history, custom lab ranges/notes, lab reminders and language choice; any patient profiles you save and the current weight/age; calculation history; your notes and library bookmarks; study, exam and flashcard progress; growth entries, fluid-balance (I/O) entries including any patient label you typed, chest-drain entries, care-bundle and tracer-checklist ticks; theme choice; and small flags such as disclaimer acceptance and the What's New version you have seen. If you sign in, Firebase Authentication also keeps your signed-in session on this device (browser local storage on web, app storage in the installed app) so you stay signed in until you sign out. Preferences and favorites are also stored on this device — and, if you sign in, only the items listed in the next sections are synced to your account; the rest stays on this device unless you share/export it or send it to an AI feature yourself. If a Lab Scan cannot be sent (for example you are offline), the blacked-out photo copy — or a downscaled copy you attested shows no identifiers, or a PDF as-is — is queued on this device only (up to 20 queued scans, plus temporary restore holds of the same copies), together with its panel, age band, sex and any patient label you typed, until you tap Send now for that scan or remove it; queued scans are never sent automatically. Queued scans and restore holds expire after 30 days and are then removed; a recent queued entry the app cannot read may be preserved as-is on this device (capped, and under the same 30-day bound) so it is not silently deleted, and an unreadable restore-hold store may be copied aside on this device for the same reason. This storage is protected by your device lock and operating system — the app does not add its own encryption layer, so keep your device locked.",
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
      body: "While you are signed in, the app backs up and syncs the following to Google Firestore under your account (so signing in on a new device restores them): the last weight and age you entered, with their units (kg/lbs, years/months); your calculator favorites; your display preferences (text size and startup screen); your calculation history — for each of the 30 most recent calculations, the drug ID and name, the weight entered, the dose summary shown, and the date/time; and your favorites list, item by item (each favorite's ID, type — drug, antidote, calculator, infusion, tool or formulary — label, colour, and, where set, its category, route and any note you added). The synced backup and each synced favorite also carry an updated-at timestamp recording when they last changed. Changes are pushed automatically while you use the app, and favorites sync between signed-in devices. No patient names or identifiers are included in this sync — but the weight, age and calculation history above do leave your device and are stored in Firestore under your account. If you do not sign in, none of this sync happens and everything stays on your device.",
    },
    {
      icon: "send",
      color: "#7C3AED",
      title: "AI features — what is sent, and where",
      body: "The Assistant does not generate AI answers: questions you type there are matched against the app's own data on this device and are not sent anywhere; Dose Verify is calculated locally and the STICH handover fields are filled in by hand — handover notes are not sent anywhere. AI is used only for reading photos you choose to send: a vial/ampoule label photo (Vial Photo Check — the same photo may be sent a second time for a name-focused re-read) and a lab report photo/PDF with the panel and analyte definitions (Lab Scan). This data is sent over HTTPS to the app's server functions (hosted on Netlify), which pass it to Google Gemini to read it; if a model is busy or fails, the server may send the same request to up to 4 Gemini models in turn (a vial name-focused re-read is a second send). The server functions process requests in memory: their code does not write your photos, results or key to disk or a database and does not log them. To limit abuse they keep, in server memory only, your IP address with request timestamps; timestamps older than an hour are never counted again and expired entries are pruned when later requests arrive (if no later request arrives, an entry can remain in the idle server instance's memory until that instance ends) (limits: 60 requests/hour per IP on the shared key, 300/hour with your own key, counted separately for each server function). Netlify and Google process the data under their own terms and may keep their own operational records. Do not include a patient's name, MR number or other identifiers in photos you send.",
    },
    {
      icon: "image",
      color: "#D97706",
      title: "Lab Scan photos and PDFs",
      body: "For a lab report photo, sending stays blocked until you either black out patient identity areas — then only the blacked-out, downscaled copy is sent for reading and the original never leaves this device — or explicitly attest that no identifiers are visible, in which case a downscaled copy is sent as-is. The app cannot verify that your boxes cover every identifier, so check the whole photo. Up to 3 photos of one report can be sent together. A PDF you choose is sent as-is, exactly as the confirmation screen states — check it for patient identifiers before sending. The patient label you type in the app is never sent with a scan. Confirm every value the scan reads before using the result.",
    },
    {
      icon: "camera",
      color: "#0891B2",
      title: "Camera, files and microphone",
      body: "The app asks for camera or photo/file access only when you tap a feature that needs it: Vial Photo Check (vial/ampoule label photo), Lab Scan (lab report photo or PDF), the X-Ray guided check (a photo of the film, shown on that screen for the session only so you can compare it with the checklist) and the ECG guided check (ECG photo, shown on that screen for the session only). Only the vial photo and the Lab Scan photo/PDF are sent for AI reading, as described above; X-Ray and ECG photos are not sent anywhere and are not stored by the app. The microphone is used only if you tap a voice-entry button for a lab value: your browser/device speech-recognition service processes the audio under its provider's terms (in Chrome the audio is sent to Google's speech service) and the app receives only the recognised number to fill the field — only speak the number, never a patient name. If you tap the read-aloud button, the result text is spoken by your browser/device voice service under its provider's terms. If you set a lab reminder, the app may ask for notification permission; the reminder (including any patient label and critical-value detail) is stored on this device and shown in the app when it fires; the browser notification itself is generic and does not include the patient label or critical-value detail. Tapping a library bookmark or other external link opens that website, which receives the usual web request under its own terms. The app does not access your location or contacts.",
    },
    {
      icon: "key",
      color: "#059669",
      title: "Your own Gemini key (optional)",
      body: "If you add your own Gemini API key, it is stored only on this device, in the same app storage described above (protected by your device lock; the app adds no encryption layer). When you tap Test/Save, the key you typed is sent over HTTPS to the app's server function for a one-off test ping before it is saved. When you use Lab Scan or Vial Photo Check, the saved key is sent over HTTPS in a request header to the app's server function, which uses it for that one request (including any model rotation/retry of that request) and does not store or log it. You can remove the key at any time in Lab settings.",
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
      body: "PeadsCal is a reference and calculation tool for healthcare professionals. It is not a medical record system: do not enter identifiable patient information. Photos/PDFs you choose to send for Lab Scan or Vial Photo Check leave your device as described above — remove names, MR numbers and other identifiers first. Assistant questions and handover notes stay on this device.",
    },
    {
      icon: "users",
      color: "#0D9488",
      title: "Third-party services",
      body: "The app uses Google Firebase (account sign-in, profile storage, and the signed-in sync/backup described above), Google Gemini (AI features, via the app's Netlify server functions) and Netlify (hosting — including the app update check, which fetches a small version file — and server functions). Your browser/device speech-recognition and voice services, and any external website you open from a library link, process data as described above under their own terms. Data is shared with these services only as described above, to provide those features. The app contains no advertising and no analytics trackers, and your data is not sold.",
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
      body: "You can use the clinical tools without an account and without the AI features — signed out, nothing is synced, and signing out stops future sync (it does not delete the copy already in Firestore). You can clear chat history and the gap list in the Assistant, remove your Gemini key, and delete lab history, queued scans, reminders, notes and saved profiles in their own tools at any time; clearing this app's storage (or your browser site data) removes the on-device data. While signed in: removing a favorite removes its synced copy, and clearing calculation history pushes the cleared history; changing preferences, weight or age pushes the new values. There is no single clear button that wipes the synced weight/age and preferences from Firestore, and no in-app account-deletion button — the last values synced stay there until changed. To ask about your account profile or synced data, including deletion, contact us at the address below.",
    },
    {
      icon: "alert-triangle",
      color: "#E53E3E",
      title: "Medical disclaimer",
      body: "PeadsCal is a reference tool for healthcare professionals, for educational purposes. It is not a medical device and does not diagnose, treat, cure, or prevent any disease. This application does not replace professional medical judgment, clinical expertise, or established institutional protocols. Always verify calculations independently, follow your institution's clinical guidelines, use your clinical judgment, and consult a qualified clinician before making clinical decisions.",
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
            PeadsCal Privacy Policy — Last updated: December 13, 2026. Developer: MK Studio PK, Karachi, Pakistan. Contact: mkstudio.support@gmail.com. This screen states the same policy as the public Privacy Policy page. The clinical tools work without an account and without the AI features; the account, cloud sync and AI features below only involve data when you choose to use them.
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
