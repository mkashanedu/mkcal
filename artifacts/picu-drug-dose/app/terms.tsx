import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { goBack } from "@/lib/nav";
import React from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";

const teal = Colors.light.tint;

/**
 * Terms of Use (2026-12-20). Same text as the public page
 * public/terms.html — keep the two in step when either changes.
 * Written to describe the app as it actually works: optional Firebase
 * account with in-app and web deletion, no AI photo features in
 * this version (manual lab entry only), full app bundled for offline use
 * after install, no self-update.
 */
const INTRO = "PeadsCal Terms of Use \u2014 Last updated: January 2, 2027. Developer: MK STUDIO, Karachi, Pakistan. Contact: mkstudio.support@gmail.com. These terms describe the app as it actually works today. Please read them together with the Privacy Policy, which explains in detail what data stays on your device and what is sent where.";

const SECTIONS: { title: string; body: string }[] = [
    { title: "Who may use PeadsCal", body: "PeadsCal is for qualified healthcare professionals aged 18 or over. At first launch you are asked to confirm that yourself; that is a self-declaration only \u2014 the app does not verify your credentials, registration or age, and using it does not make anyone qualified to prescribe, prepare or give a medicine. It is not directed at children, patients or the general public, and it is not a substitute for training, supervision or your institution's approval to use clinical software." },
    { title: "What PeadsCal is \u2014 and is not", body: "PeadsCal is a clinical reference and calculation aid. It helps with arithmetic and reference lookup \u2014 weight-based dose calculations, infusions, scores, emergency and ventilator reference, and lab values you enter or confirm \u2014 and it shows the reference behind an entry so you can check it. It is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It does not replace professional medical judgment, your institution's protocols, or direct patient assessment. Consult a healthcare professional or senior clinician for medical advice, diagnosis or treatment. It is a neonatal and paediatric tool, with adult maxima only where the reference states them; some drug entries are reference-only and are deliberately not calculated, and any range or item marked unverified must be treated as unverified." },
    { title: "Your responsibility before acting", body: "You must verify every dose, rate, score and value independently against your local formulary, the prescription and your institution's protocols before acting, and check the weight, age, route, indication, concentration, units and maximum yourself. Data can contain errors, can go out of date, and can differ from your unit's practice; local-protocol or one-centre material in the app is labelled as such and is not an instruction for your unit. If anything in the app disagrees with your local formulary, a senior clinician or your own calculation, do not use the app's figure \u2014 resolve it first. Clinical decisions, and responsibility for them, remain with the treating team." },
    { title: "No patient identifiers", body: "PeadsCal is not a medical record system. Do not enter a patient's name, MR number or other identifiers in the app, in an account, in a favourite note, or in anything you share or export. The app cannot check this for you. You are responsible for what you type, send, share, print and export, and for following your institution's confidentiality rules. On-device storage is protected by your device lock and operating system only \u2014 the app adds no encryption layer of its own, so keep your device locked." },
    { title: "Optional account and cloud sync", body: "The clinical tools work without an account. If you create one, sign-in and storage are handled by Google Firebase: a small profile (user ID, name, email, clinical role, creation date, and for Google sign-in a provider field) is stored, and while you are signed in the last weight and age you entered, your favourites, display preferences and your 30 most recent calculations sync to Google Firestore under your account, as set out in the Privacy Policy. Keep your password to yourself and give accurate account details. Signing out stops future sync but does not delete the copy already stored. Deleting your account: in the app, Account then Delete account permanently deletes the Firebase account, the cloud profile and everything synced to it (last weight and age, favourites, preferences, recent calculations), and PeadsCal data stored on that device; the app reads the cloud back to confirm the data is gone before removing the account, and tells you plainly if a step fails. Without the app, peadscal.netlify.app/delete-account explains the same self-service deletion on the web and how to request deletion by email if you cannot sign in; we aim to complete a verified email request within 30 days. Deletion does not reach data on your other devices, files you exported or shared, or the operational records Netlify and Google Firebase keep under their own terms." },
    { title: "Assistant and lab values", body: "The Assistant does not generate AI answers: questions are matched against the app's own data on your device. This version has no report-photo scanning, no vial-photo reading and no voice entry, and no lab photo, PDF or audio is sent to our server or to any AI service. Lab values are typed by hand: you must confirm every value against the original report before using it, and the flags and notes shown are reference information for the values you confirmed, not a diagnosis or a treatment instruction. X-Ray and ECG photos you attach are shown on that screen for the session only, are not sent anywhere and are not stored by the app." },
    { title: "Availability, offline use and updates", body: "PeadsCal is provided free of charge, with no advertising, no in-app purchases and no subscription, and with no guarantee of availability, uptime, support or continued features. The full app and its dosing data are inside the Android app, so it opens and calculates without internet after install; internet is used only for optional account sync, validated data-only updates and external links. No clinical decision should depend on a server being reachable. The app does not update itself and offers no APK download: the installed app is updated through Google Play; when the app is online it may also check for a validated data-only update (dosing data only, never program code), and the website is current when reloaded online. File and notification behaviour depends on your device and browser components. Features and data may change or be removed, including for safety or legal reasons." },
    { title: "References, other people's rights and no endorsement", body: "Entries cite their references so you can check them. A citation is not permission, affiliation or endorsement: PeadsCal is independent and is not affiliated with, sponsored by or endorsed by any publisher, author, hospital, university, professional body, guideline organisation, scale owner or equipment manufacturer named in it, and no hospital or government body has approved it. Book, guideline, scale, score and product names belong to their owners and are named only to identify a reference or a mode of operation. Open-licence images are credited in the app. Please do not copy the app's data or text wholesale, repackage it, or present it as your own or as an official publication of anyone cited; if you believe something in the app infringes your rights, email mkstudio.support@gmail.com and it will be looked at." },
    { title: "Acceptable use", body: "Do not use PeadsCal to harm anyone, to break the law or your institution's rules, to obtain medicines, to impersonate a clinician, or to make decisions about a patient you are not responsible for. Do not attack, overload, scrape or abuse the server functions, bypass rate limits, or try to reach another user's account or data. Access to the account, sync or server features may be limited or stopped if they are abused." },
    { title: "Liability", body: "To the extent the law allows, PeadsCal is provided as it is, without warranties of accuracy, completeness, fitness for a particular patient or purpose, or uninterrupted service, and MK STUDIO and its contributors are not liable for clinical decisions, losses or harm arising from use of, or inability to use, the app. Nothing in these terms limits liability that cannot lawfully be limited, or removes rights you have under the law that applies to you. These terms are written in Pakistan; if you use the app elsewhere, you are responsible for whether its use is permitted where you are, including any local rules about clinical software." },
    { title: "Open-source licences", body: "Main open-source components: Expo, Expo Router, React, React Native, React Native SVG, Zod and @expo/vector-icons (MIT); Firebase JS SDK and Material Icons (Apache-2.0); Inter font (SIL Open Font License 1.1); Feather and Ionicons icons (MIT); Font Awesome Free icons (CC BY 4.0 / SIL OFL); qrcode-generator by Kazuhiko Arase (MIT, header kept in the source). MIT components are provided as is, without warranty, with their copyright notices; Apache-2.0 components carry their licence and notice terms. Full licence texts: opensource.org/licenses/MIT, apache.org/licenses/LICENSE-2.0 and openfontlicense.org. Open-licence study images are credited under each image and in Image Credits." },
    { title: "Changes and contact", body: "If these terms change, the updated version will be posted at the same web address with a new date, and the in-app Terms of Use screen will be updated to match. Continuing to use the app after a change means you accept the updated terms. Questions, corrections, a wrong reading, a rights concern, or a request about your account: mkstudio.support@gmail.com. Please do not include patient identifiers or a patient photo in an email." },
];

export default function TermsScreen() {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const bg = isDark ? "#06231D" : "#F0F9FF";
  const card = isDark ? "#0B352B" : "#FFFFFF";
  const textPrimary = isDark ? "#E2E8F0" : "#0D1B2A";
  const textMuted = isDark ? "#83ACA1" : "#64748B";
  const border = isDark ? "#1D5243" : "#E2EFF6";
  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <View style={[styles.header, { paddingTop: Platform.OS === "web" ? 20 : insets.top + 12, backgroundColor: isDark ? "#041B16" : "#FFFFFF", borderBottomColor: border }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => goBack(router)} style={[styles.backBtn, { backgroundColor: isDark ? "#173F31" : "#F0F4F8" }]} activeOpacity={0.7}>
            <Feather name="arrow-left" size={18} color={teal} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: textPrimary }]}>Terms of Use</Text>
            <Text style={[styles.headerSub, { color: textMuted }]}>PeadsCal Clinical Suite</Text>
          </View>
        </View>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.introCard, { backgroundColor: teal + "14", borderColor: teal + "40" }]}>
          <Feather name="info" size={18} color={teal} />
          <Text style={[styles.introText, { color: teal }]}>{INTRO}</Text>
        </View>
        {SECTIONS.map((s) => (
          <View key={s.title} style={[styles.section, { backgroundColor: card, borderColor: border }]}>
            <Text style={[styles.sectionTitle, { color: textPrimary }]}>{s.title}</Text>
            <Text style={[styles.sectionBody, { color: textMuted }]}>{s.body}</Text>
          </View>
        ))}
        <TouchableOpacity onPress={() => router.push("/privacy-policy" as any)} activeOpacity={0.8} style={[styles.section, { backgroundColor: card, borderColor: border }]}>
          <Text style={[styles.sectionTitle, { color: teal }]}>Privacy Policy</Text>
          <Text style={[styles.sectionBody, { color: textMuted }]}>What stays on your device and what syncs.</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  content: { padding: 16, gap: 12 },
  introCard: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, borderWidth: 1, padding: 14 },
  introText: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold", lineHeight: 18 },
  section: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 8 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  sectionBody: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
});
