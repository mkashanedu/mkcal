import React from "react";
import { Text, TouchableOpacity } from "react-native";
import { useWeight } from "@/context/WeightContext";

/**
 * Same-patient correction affordance (fix10-B epoch rule): editing
 * weight/age is a NEW patient (code log + local assessment reset)
 * unless the clinician first declares this is the same child and
 * only the entry was wrong. Armed state auto-expires (60 s).
 */
export function SamePatientCorrection({ isDark }: { isDark: boolean }) {
  const { samePatientCorrectionArmed, setSamePatientCorrectionArmed, weightConfirmed, ageConfirmed } = useWeight();
  if (!weightConfirmed && !ageConfirmed && !samePatientCorrectionArmed) return null;
  const armed = samePatientCorrectionArmed;
  return (
    <TouchableOpacity
      onPress={() => setSamePatientCorrectionArmed(!armed)}
      activeOpacity={0.8}
      accessibilityRole="switch"
      accessibilityState={{ checked: armed }}
      style={{
        marginTop: 8, minHeight: 44, borderRadius: 10, borderWidth: 1.5,
        borderColor: armed ? "#D97706" : isDark ? "#1D5243" : "#CBD5E1",
        backgroundColor: armed ? "#D9770618" : "transparent",
        alignItems: "center", justifyContent: "center", paddingHorizontal: 10, paddingVertical: 6,
      }}
    >
      <Text style={{ color: armed ? "#D97706" : isDark ? "#83ACA1" : "#64748B", fontWeight: "800", fontSize: 12.5, textAlign: "center" }}>
        {armed
          ? "✓ Same patient — correcting entry (code log & assessment kept). Tap to finish."
          : "Same patient, wrong entry? Tap BEFORE correcting weight/age — otherwise editing starts a new patient."}
      </Text>
    </TouchableOpacity>
  );
}
