/**
 * PatientStrip (O2, 2026-12-21) — who the figures on this screen are
 * for, always visible.
 *
 * Display only: it reads the one global patient from WeightContext
 * and never writes it, so it adds no new input surface and no new
 * way for a weight to enter a calculation. The editable fields stay
 * where they were (calculator, drug page card, formulary).
 *
 * Only CONFIRMED values are shown as the patient. A typed-but-
 * implausible weight/age is never echoed here as if it were in use —
 * the strip says it is not set, exactly like the engines treat it.
 */
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

import { useWeight } from "@/context/WeightContext";

export interface PatientSummary {
  /** True only when a confirmed weight is in use. */
  hasWeight: boolean;
  hasAge: boolean;
  /** e.g. "20 kg · 6 yr", "20 kg · age not set", "Weight not set". */
  text: string;
}

export function usePatientSummary(): PatientSummary {
  const { weight, weightConfirmed, age, ageConfirmed, ageInput, ageUnit } =
    useWeight();

  const hasWeight = weightConfirmed && weight > 0;
  if (!hasWeight) {
    return { hasWeight: false, hasAge: ageConfirmed, text: "Weight not set" };
  }
  // Age as the user entered it (yrs/mo), never re-rounded here: a
  // 0.48-month newborn must not read as "0 mo" (formulary m1 lesson).
  const ageText = ageConfirmed
    ? ageInput.trim()
      ? `${ageInput.trim()} ${ageUnit === "months" ? "mo" : "yr"}`
      : `${age} yr`
    : "age not set";
  return {
    hasWeight: true,
    hasAge: ageConfirmed,
    text: `${weight} kg · ${ageText}`,
  };
}

/**
 * Compact strip for a coloured drug header: dark wash, white text,
 * fixed above the scroll view so the patient never scrolls away
 * while a dose figure is being read.
 */
export function PatientStrip({ hint }: { hint?: string }) {
  const p = usePatientSummary();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        marginHorizontal: 16,
        marginTop: 10,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: "rgba(0,0,0,0.28)",
      }}
    >
      <Feather
        name={p.hasWeight ? "user" : "user-x"}
        size={14}
        color="#FFFFFF"
      />
      <Text
        style={{
          flex: 1,
          minWidth: 0,
          color: "#FFFFFF",
          fontFamily: "Inter_600SemiBold",
          fontSize: 13,
          lineHeight: 17,
        }}
      >
        {p.hasWeight
          ? `This patient: ${p.text}${p.hasAge ? "" : " — age-banded rows need age"}`
          : hint ?? "Weight not set — enter it below to calculate doses"}
      </Text>
    </View>
  );
}
