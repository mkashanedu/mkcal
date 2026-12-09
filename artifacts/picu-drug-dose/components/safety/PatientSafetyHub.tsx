/**
 * PatientSafetyHub — Patient Safety hub aligned with the JCI
 * International Patient Safety Goals (IPSG), 8th edition (2025).
 *
 * The 8th edition has FIVE goals. Falls prevention is no longer an
 * IPSG in this edition — it sits in the Assessment of Patients
 * chapter (AOP.02.00) and is shown as a separate, clearly labelled
 * card at the end.
 *
 * The short standard statements shown in quote blocks are the
 * official wording, quoted verbatim from the free standards-only
 * list of the JCI Accreditation Standards for Hospitals, 8th
 * Edition (2025), each with its standard code and the source line.
 * All explanations, checklists and teaching points around the
 * quotes are original bedside-education wording. Nothing is taken
 * from the paid manual's intents or measurable elements, and no
 * hospital is named.
 *
 * DECLARATION ORDER: module data constants first, helper components
 * next, exported component LAST. Do not move a component above a
 * constant or helper it references.
 */
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  CBody,
  CBullets,
  CBox,
  CCard,
  CChecklist,
  CChip,
  CRef,
  CTitle,
  palette,
  useTs,
} from "@/components/cardiac/CardiacUI";
import { highAlertInfo } from "@/lib/highAlert";
import { TracerChecklists } from "./TracerChecklists";
import { LASA_PAIRS } from "@/lib/lasa";
import { DRUGS } from "@/constants/allDrugs";

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

const TEAL = "#0D9488";
const BLUE = "#2563EB";
const INDIGO = "#6366F1";
const RED = "#DC2626";
const PURPLE = "#7C3AED";
const GREEN = "#15803D";
const AMBER = "#D97706";

// ---------------------------------------------------------------------------
// IPSG.01 — Identify Patients Correctly
// ---------------------------------------------------------------------------

const IPSG01_ITEMS: string[] = [
  "Use at least two identifiers before giving any drug, starting any procedure, or taking any specimen — for example the patient's full name plus date of birth or medical record number.",
  "Never use the bed number or room number as an identifier — beds change, patients move.",
  "Check the wristband against the chart and the order, and ask the patient or parent to state the name rather than only confirming it.",
  "If the wristband is missing, damaged, or does not match the chart, stop and sort it out before proceeding.",
];

// ---------------------------------------------------------------------------
// IPSG.02 — Improve Effective Communication
// ---------------------------------------------------------------------------

const READ_BACK_ITEMS: string[] = [
  "Receiver writes the verbal or telephone order down as it is given.",
  "Receiver reads the written order back to the prescriber, exactly as written.",
  "Prescriber confirms the read-back is correct (or corrects it).",
  "Document and sign the order per unit policy.",
];

const CRITICAL_RESULT_ITEMS: string[] = [
  "Communicate a critical result to the responsible clinician immediately — do not leave it as an unacknowledged message.",
  "Read the result back and confirm it was heard correctly.",
  "Document who was told, what was told, and when.",
];

const SBAR_ROWS: { letter: string; label: string; prompt: string }[] = [
  {
    letter: "S",
    label: "Situation",
    prompt: "What is happening right now? State the problem in one line.",
  },
  {
    letter: "B",
    label: "Background",
    prompt: "How did we get here? Relevant history, admission reason, and recent changes.",
  },
  {
    letter: "A",
    label: "Assessment",
    prompt: "What do you think is going on? Your current findings and concern.",
  },
  {
    letter: "R",
    label: "Recommendation",
    prompt: "What do you need? State clearly what you are asking for and by when.",
  },
];

// ---------------------------------------------------------------------------
// IPSG.03 — Improve the Safety of High-Alert Medications
// ---------------------------------------------------------------------------

const DOUBLE_CHECK_ITEMS: string[] = [
  "Two clinicians independently check the drug, the dose, the calculation, the route, and the pump programming for high-alert drugs before administration.",
  "Check independently first, then compare — do not simply watch the other person check.",
  "Concentrated electrolytes are never kept as loose ward stock; they are stored, prepared, and diluted only as unit policy allows.",
  "Label every syringe and infusion line with the drug name and concentration, and trace the line from bag or syringe to patient before starting.",
  "If anything does not match the prescription, stop and clarify before giving the drug.",
];

// ---------------------------------------------------------------------------
// IPSG.04 — Ensure Safe Surgery
// ---------------------------------------------------------------------------

const TIME_OUT_ITEMS: string[] = [
  "Correct patient — confirmed with two identifiers.",
  "Correct procedure, and consent confirmed.",
  "Correct site marked (where marking applies).",
  "Allergies checked and announced to the team.",
  "Antibiotics given if ordered.",
  "Imaging and equipment available and checked.",
  "Whole team present and agrees before incision.",
];

const SIGN_OUT_ITEMS: string[] = [
  "Instrument, sponge, and needle counts are correct and announced.",
  "Specimens are labelled correctly and handed over with the paperwork.",
  "Recovery concerns — airway, pain, lines, drains, and monitoring needs — are handed over to the recovery or ICU team.",
];

// ---------------------------------------------------------------------------
// IPSG.05 — Reduce the Risk of Health Care-Associated Infections
// ---------------------------------------------------------------------------

const FIVE_MOMENTS: string[] = [
  "Before patient contact.",
  "Before an aseptic task.",
  "After body-fluid exposure risk.",
  "After patient contact.",
  "After contact with patient surroundings.",
];

// ---------------------------------------------------------------------------
// AOP.02.00 — Falls Prevention (Assessment of Patients)
// ---------------------------------------------------------------------------

const FALLS_ITEMS: string[] = [
  "Assess fall risk on admission and whenever the condition or medications change.",
  "Act on the score — do not just record it.",
  "Keep the bed at its lowest height with the brakes on.",
  "Keep the call bell within reach and answer it promptly.",
  "Supervise mobilisation, especially the first time up after sedation, surgery, or a period in bed.",
  "Keep the bed area clear, footwear non-slip, and frequently used items within reach.",
];

// ---------------------------------------------------------------------------
// MMU — Medication Management and Use (bedside points, our own words)
// ---------------------------------------------------------------------------

const MMU_STORAGE_ITEMS: string[] = [
  "Store medications properly and safely — correct temperature, light and security for each product; check expiry dates as part of routine stock checks.",
  "Emergency medications kept outside the pharmacy must still be available, stored the same way in every location, monitored, and secure.",
  "Expired medications are removed and handled through the hospital's defined process — never left in clinical stock; recalled medications are withdrawn through the recall system.",
];

const MMU_USE_ITEMS: string[] = [
  "Only qualified individuals prescribe or order medications. A complete order contains the elements the hospital has defined — if anything is missing or unclear, clarify before transcribing or giving.",
  "Reconcile the patient's medicines at every transition — admission, transfer and discharge — so nothing is dropped, duplicated or doubled.",
  "Orders are reviewed for appropriateness before dispensing; dispensing aims for the right dose, to the right patient, at the right time.",
  "Administration is performed by qualified individuals. Medicines brought in by the patient or family, self-administered medicines and samples are governed by policy — never give an unlabelled home medicine on trust.",
  "Report adverse drug events, errors and near misses — identifying, reporting, managing and tracking them is how the next error gets prevented.",
];

// ---------------------------------------------------------------------------
// PCI — Prevention and Control of Infections (bedside points, our words)
// ---------------------------------------------------------------------------

const PCI_PRECAUTION_ITEMS: string[] = [
  "Standard precautions for every patient, every time: treat blood, body fluids and other potentially infectious materials as a risk, and use the protective equipment the hospital provides — it must be readily available where care happens.",
  "Hand hygiene (IPSG.05) is the foundation; device care bundles for central lines, urinary catheters and ventilators are the daily practice — correct insertion AND maintenance both count.",
  "Protect patients, visitors and staff from transmission: isolate when indicated, and follow the hospital's preparedness processes for significant infections and special pathogens.",
];

const PCI_ENVIRONMENT_ITEMS: string[] = [
  "Equipment, devices and supplies are cleaned, disinfected, sterilised and stored correctly; expired or damaged items are removed through a defined process.",
  "Single-use devices are reused only where the manufacturer and the law allow it.",
  "The environment — including laundry and linens — is cleaned and disinfected under the infection control programme's oversight.",
  "Sharps go straight into the sharps container at the point of use; waste and human tissues are disposed of through the hospital's processes.",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function SectionGap() {
  return <View style={{ height: 12 }} />;
}

/** Official standard statement, verbatim, in a quote block. */
function StandardQuote({
  isDark,
  code,
  text,
}: {
  isDark: boolean;
  code: string;
  text: string;
}) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View
      style={{
        borderLeftWidth: 4,
        borderLeftColor: INDIGO,
        backgroundColor: INDIGO + "10",
        borderRadius: 8,
        padding: 11,
        marginBottom: 10,
      }}
    >
      <Text
        style={{
          fontSize: Math.round(10.5 * ts),
          fontWeight: "800",
          color: INDIGO,
          marginBottom: 3,
        }}
      >
        {`OFFICIAL STANDARD — ${code}`}
      </Text>
      <Text
        style={{
          fontSize: Math.round(12.5 * ts),
          lineHeight: Math.round(17.5 * ts),
          fontStyle: "italic",
          color: p.tp,
        }}
      >
        {`"${text}"`}
      </Text>
    </View>
  );
}

function CounterButton({
  isDark,
  label,
  onPress,
}: {
  isDark: boolean;
  label: string;
  onPress: () => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1.5,
        borderColor: p.border,
        backgroundColor: p.chipBg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: Math.round(20 * ts), fontWeight: "800", color: p.tp }}>{label}</Text>
    </TouchableOpacity>
  );
}

function CounterRow({
  isDark,
  label,
  value,
  onDecrement,
  onIncrement,
}: {
  isDark: boolean;
  label: string;
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        paddingVertical: 6,
      }}
    >
      <Text style={{ flex: 1, fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp }}>
        {label}
      </Text>
      <CounterButton isDark={isDark} label="−" onPress={onDecrement} />
      <Text
        style={{
          minWidth: 36,
          textAlign: "center",
          fontSize: Math.round(18 * ts),
          fontWeight: "800",
          color: p.tp,
        }}
      >
        {value}
      </Text>
      <CounterButton isDark={isDark} label="+" onPress={onIncrement} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Exported component
// ---------------------------------------------------------------------------

export function PatientSafetyHub({ isDark }: { isDark: boolean }) {
  const router = useRouter();
  const ts = useTs();
  const p = palette(isDark);

  const [opportunities, setOpportunities] = useState(0);
  const [actions, setActions] = useState(0);
  const compliance =
    opportunities === 0 ? null : Math.round((actions / opportunities) * 100);

  const highAlertDrugs = DRUGS.filter((d) => highAlertInfo(d).high);
  const visibleHighAlert = highAlertDrugs.slice(0, 40);
  const extraHighAlertCount = highAlertDrugs.length - visibleHighAlert.length;

  return (
    <View>
      {/* 1. Header note */}
      <CBox
        isDark={isDark}
        color={TEAL}
        title="Patient Safety Hub"
        text="Aligned with JCI International Patient Safety Goals (IPSG), 8th edition (2025). Falls prevention now sits in the Assessment of Patients chapter — see the AOP.02.00 card below."
      />
      <SectionGap />

      {/* 2. IPSG.01 */}
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={TEAL}>
          IPSG.01 — Identify Patients Correctly
        </CTitle>
        <StandardQuote
          isDark={isDark}
          code="IPSG.01.00"
          text="The hospital implements a process to improve accuracy of patient identifications."
        />
        <CBullets isDark={isDark} items={IPSG01_ITEMS} color={TEAL} />
      </CCard>
      <SectionGap />

      {/* 3. IPSG.02 */}
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={BLUE}>
          IPSG.02 — Improve Effective Communication
        </CTitle>
        <StandardQuote
          isDark={isDark}
          code="IPSG.02.00"
          text="The hospital implements a process for reporting critical results of diagnostic tests."
        />
        <StandardQuote
          isDark={isDark}
          code="IPSG.02.01"
          text="The hospital implements a standardized process for handover communication."
        />
        <CBody isDark={isDark}>
          Verbal and telephone orders are a common source of error. Use read-back every time:
        </CBody>
        <View style={{ height: 10 }} />
        <CTitle isDark={isDark}>Read-back for verbal / telephone orders</CTitle>
        <CChecklist isDark={isDark} items={READ_BACK_ITEMS} color={BLUE} />
        <View style={{ height: 12 }} />
        <CTitle isDark={isDark}>Critical results</CTitle>
        <CBullets isDark={isDark} items={CRITICAL_RESULT_ITEMS} color={BLUE} />
      </CCard>
      <SectionGap />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={BLUE}>
          SBAR Handover
        </CTitle>
        <CBody isDark={isDark}>
          A shared structure keeps handovers complete and in the same order every time.
        </CBody>
        <View style={{ height: 10 }} />
        <View style={{ gap: 8 }}>
          {SBAR_ROWS.map((row) => (
            <View
              key={row.letter}
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                gap: 10,
                padding: 11,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: p.border,
                backgroundColor: p.chipBg,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: BLUE,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#FFFFFF" }}>
                  {row.letter}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: p.tp }}>
                  {row.label}
                </Text>
                <Text
                  style={{
                    fontSize: Math.round(12.5 * ts),
                    lineHeight: Math.round(17 * ts),
                    color: p.tm,
                    marginTop: 2,
                  }}
                >
                  {row.prompt}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <View style={{ height: 12 }} />
        <CBody isDark={isDark}>
          For theatre to ICU cardiac transfers, this app also has a structured STICH handover.
        </CBody>
        <View style={{ height: 10 }} />
        <View style={{ flexDirection: "row" }}>
          <CChip
            isDark={isDark}
            label="Open STICH Handover  →"
            color={TEAL}
            selected={false}
            onPress={() =>
              router.push({ pathname: "/tool/[id]", params: { id: "handover" } })
            }
          />
        </View>
      </CCard>
      <SectionGap />

      {/* 4. IPSG.03 */}
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={RED}>
          IPSG.03 — Improve the Safety of High-Alert Medications
        </CTitle>
        <StandardQuote
          isDark={isDark}
          code="IPSG.03.00"
          text="The hospital implements a process to improve the safety of high-alert medications."
        />
        <StandardQuote
          isDark={isDark}
          code="IPSG.03.01"
          text="The hospital implements a process to improve the safety of look-alike/sound-alike medications."
        />
        <StandardQuote
          isDark={isDark}
          code="IPSG.03.02"
          text="The hospital implements a process to manage the safe use of concentrated electrolytes."
        />
        <CTitle isDark={isDark}>Independent double-check</CTitle>
        <CBullets isDark={isDark} items={DOUBLE_CHECK_ITEMS} color={RED} />
        <View style={{ height: 12 }} />
        <CTitle isDark={isDark}>
          {`High-alert drugs in this app (${highAlertDrugs.length})`}
        </CTitle>
        <CBody isDark={isDark}>
          These formulary drugs carry the HIGH ALERT badge on their drug pages:
        </CBody>
        <View style={{ height: 8 }} />
        <View style={{ gap: 5 }}>
          {visibleHighAlert.map((d) => {
            const info = highAlertInfo(d);
            return (
              <View
                key={d.id}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 8,
                  paddingVertical: 5,
                  paddingHorizontal: 10,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: p.border,
                  backgroundColor: p.chipBg,
                }}
              >
                <Feather
                  name="alert-triangle"
                  size={14}
                  color={RED}
                  style={{ marginTop: 2 }}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: Math.round(12.5 * ts),
                    lineHeight: Math.round(17 * ts),
                    color: isDark ? "#CBD5E1" : "#334155",
                  }}
                >
                  <Text style={{ fontWeight: "800", color: p.tp }}>{d.name}</Text>
                  {info.reason ? ` — ${info.reason}` : ""}
                </Text>
              </View>
            );
          })}
        </View>
        {extraHighAlertCount > 0 ? (
          <View style={{ marginTop: 8 }}>
            <CBody isDark={isDark}>
              {`…and ${extraHighAlertCount} more in the formulary — look for the HIGH ALERT badge on each drug page`}
            </CBody>
          </View>
        ) : null}
        <View style={{ height: 12 }} />
        <CTitle isDark={isDark}>Look-alike / sound-alike (LASA) pairs</CTitle>
        <CBody isDark={isDark}>
          Names that are easy to confuse — slow down and read the full label:
        </CBody>
        <View style={{ height: 8 }} />
        <View style={{ gap: 5 }}>
          {LASA_PAIRS.map((pair) => (
            <View
              key={`${pair.a}-${pair.b}`}
              style={{
                paddingVertical: 7,
                paddingHorizontal: 10,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: AMBER + "45",
                backgroundColor: AMBER + "12",
              }}
            >
              <Text
                style={{
                  fontSize: Math.round(12.5 * ts),
                  lineHeight: Math.round(17 * ts),
                  color: isDark ? "#CBD5E1" : "#334155",
                }}
              >
                <Text style={{ fontWeight: "800", color: p.tp }}>{pair.aName}</Text>
                {" ↔ "}
                <Text style={{ fontWeight: "800", color: p.tp }}>{pair.bName}</Text>
                {" — check the label twice"}
              </Text>
            </View>
          ))}
        </View>
      </CCard>
      <SectionGap />

      {/* 5. IPSG.04 */}
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={PURPLE}>
          IPSG.04 — Ensure Safe Surgery
        </CTitle>
        <StandardQuote
          isDark={isDark}
          code="IPSG.04.00"
          text="The hospital implements a process for the preoperative verification and surgical/invasive procedure site marking."
        />
        <StandardQuote
          isDark={isDark}
          code="IPSG.04.01"
          text="The hospital implements a process for the time-out that is performed immediately prior to the start of the surgical/invasive procedure and the sign-out that is conducted after the procedure."
        />
        <CTitle isDark={isDark}>Time-out — immediately before incision</CTitle>
        <CChecklist isDark={isDark} items={TIME_OUT_ITEMS} color={PURPLE} />
        <View style={{ height: 12 }} />
        <CTitle isDark={isDark}>Sign-out — before the patient leaves theatre</CTitle>
        <CBullets isDark={isDark} items={SIGN_OUT_ITEMS} color={PURPLE} />
      </CCard>
      <SectionGap />

      {/* 6. IPSG.05 */}
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={GREEN}>
          IPSG.05 — Reduce the Risk of Health Care–Associated Infections
        </CTitle>
        <StandardQuote
          isDark={isDark}
          code="IPSG.05.00"
          text="The hospital implements evidence-based hand-hygiene guidelines to reduce the risk of health care–associated infections."
        />
        <CTitle isDark={isDark}>WHO Five Moments for Hand Hygiene</CTitle>
        <View style={{ gap: 6 }}>
          {FIVE_MOMENTS.map((moment, idx) => (
            <View
              key={moment}
              style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: GREEN,
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: 1,
                }}
              >
                <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#FFFFFF" }}>
                  {idx + 1}
                </Text>
              </View>
              <Text
                style={{
                  flex: 1,
                  fontSize: Math.round(12.5 * ts),
                  lineHeight: Math.round(17 * ts),
                  color: isDark ? "#CBD5E1" : "#334155",
                }}
              >
                {moment}
              </Text>
            </View>
          ))}
        </View>
        <View style={{ height: 14 }} />
        <CTitle isDark={isDark}>Hand-hygiene observation counter</CTitle>
        <CounterRow
          isDark={isDark}
          label="Opportunities observed"
          value={opportunities}
          onDecrement={() => setOpportunities((v) => Math.max(0, v - 1))}
          onIncrement={() => setOpportunities((v) => v + 1)}
        />
        <CounterRow
          isDark={isDark}
          label="Actions performed"
          value={actions}
          onDecrement={() => setActions((v) => Math.max(0, v - 1))}
          onIncrement={() => setActions((v) => v + 1)}
        />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            marginTop: 8,
          }}
        >
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tm }}>
            Compliance
          </Text>
          <Text style={{ fontSize: Math.round(18 * ts), fontWeight: "800", color: GREEN }}>
            {compliance === null ? "—" : `${compliance}%`}
          </Text>
        </View>
        <View style={{ height: 10 }} />
        <View style={{ flexDirection: "row" }}>
          <CChip
            isDark={isDark}
            label="Reset counters"
            color={GREEN}
            selected={false}
            onPress={() => {
              setOpportunities(0);
              setActions(0);
            }}
          />
        </View>
        <View style={{ height: 10 }} />
        <CBody isDark={isDark}>
          For unit audits — data stays on this device, resets when you leave the screen.
        </CBody>
      </CCard>
      <SectionGap />

      {/* 7. AOP.02.00 — Falls Prevention */}
      <CCard isDark={isDark}>
        <View
          style={{
            alignSelf: "flex-start",
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 8,
            backgroundColor: AMBER + "20",
            borderWidth: 1,
            borderColor: AMBER + "45",
            marginBottom: 8,
          }}
        >
          <Text style={{ fontSize: Math.round(11 * ts), fontWeight: "800", color: AMBER }}>
            AOP.02.00 · Assessment of Patients (not an IPSG in the 8th edition)
          </Text>
        </View>
        <CTitle isDark={isDark} color={AMBER}>
          Falls Prevention
        </CTitle>
        <StandardQuote
          isDark={isDark}
          code="AOP.02.00"
          text="The hospital develops and implements a process to reduce the risk of falls, and patient harm resulting from falls."
        />
        <CBullets isDark={isDark} items={FALLS_ITEMS} color={AMBER} />
        <View style={{ height: 12 }} />
        <CBody isDark={isDark}>
          Score paediatric fall risk with the Humpty Dumpty tool in this app:
        </CBody>
        <View style={{ height: 10 }} />
        <View style={{ flexDirection: "row" }}>
          <CChip
            isDark={isDark}
            label="Open Humpty Dumpty — Falls Risk  →"
            color={AMBER}
            selected={false}
            onPress={() =>
              router.push({ pathname: "/tool/[id]", params: { id: "humpty-dumpty" } })
            }
          />
        </View>
      </CCard>
      <SectionGap />

      {/* 8. MMU — Medication Management and Use */}
      <CCard isDark={isDark}>
        <View
          style={{
            alignSelf: "flex-start",
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 8,
            backgroundColor: INDIGO + "20",
            borderWidth: 1,
            borderColor: INDIGO + "45",
            marginBottom: 8,
          }}
        >
          <Text style={{ fontSize: Math.round(11 * ts), fontWeight: "800", color: INDIGO }}>
            MMU · Medication Management and Use (chapter overview)
          </Text>
        </View>
        <CTitle isDark={isDark} color={INDIGO}>
          Safe Medication System — MMU
        </CTitle>
        <StandardQuote
          isDark={isDark}
          code="MMU.03.00"
          text="Medications are properly and safely stored."
        />
        <StandardQuote
          isDark={isDark}
          code="MMU.04.02"
          text="The hospital has a medication reconciliation process."
        />
        <StandardQuote
          isDark={isDark}
          code="MMU.05.03"
          text="A system is used to safely dispense medications in the right dose to the right patient at the right time."
        />
        <StandardQuote
          isDark={isDark}
          code="MMU.07.01"
          text="The hospital implements a process for identifying, reporting, managing, and tracking all medication errors and near miss events (or close calls)."
        />
        <CTitle isDark={isDark}>Storage</CTitle>
        <CBullets isDark={isDark} items={MMU_STORAGE_ITEMS} color={INDIGO} />
        <View style={{ height: 12 }} />
        <CTitle isDark={isDark}>Ordering, giving and learning</CTitle>
        <CBullets isDark={isDark} items={MMU_USE_ITEMS} color={INDIGO} />
      </CCard>
      <SectionGap />

      {/* 9. PCI — Prevention and Control of Infections */}
      <CCard isDark={isDark}>
        <View
          style={{
            alignSelf: "flex-start",
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 8,
            backgroundColor: GREEN + "20",
            borderWidth: 1,
            borderColor: GREEN + "45",
            marginBottom: 8,
          }}
        >
          <Text style={{ fontSize: Math.round(11 * ts), fontWeight: "800", color: GREEN }}>
            PCI · Prevention and Control of Infections (chapter overview)
          </Text>
        </View>
        <CTitle isDark={isDark} color={GREEN}>
          Infection Prevention &amp; Control — PCI
        </CTitle>
        <StandardQuote
          isDark={isDark}
          code="PCI.03.00"
          text="The hospital reduces the risk of infections associated with medical/surgical equipment, devices, and supplies by proper cleaning, disinfection, sterilization, and storage."
        />
        <StandardQuote
          isDark={isDark}
          code="PCI.05.00"
          text="The hospital implements processes for proper disposal of waste, proper management of human tissues, and safe handling and disposal of sharps and needles."
        />
        <StandardQuote
          isDark={isDark}
          code="PCI.07.00"
          text="The hospital protects patients, visitors, and staff from transmission of infections and communicable diseases."
        />
        <CTitle isDark={isDark}>Standard precautions &amp; bundles</CTitle>
        <CBullets isDark={isDark} items={PCI_PRECAUTION_ITEMS} color={GREEN} />
        <View style={{ height: 12 }} />
        <CTitle isDark={isDark}>Equipment, environment &amp; waste</CTitle>
        <CBullets isDark={isDark} items={PCI_ENVIRONMENT_ITEMS} color={GREEN} />
      </CCard>
      <SectionGap />

      <TracerChecklists isDark={isDark} />
      <SectionGap />

      {/* 10. Footer */}
      <CRef isDark={isDark}>
        Content written for bedside education; always follow your unit's own policies. Reference: JCI IPSG, 8th edition; WHO Hand Hygiene (Five Moments).
      </CRef>
      <View style={{ height: 6 }} />
      <CRef isDark={isDark}>
        Quoted standards are from the JCI Accreditation Standards for Hospitals, 8th Edition (2025), © The Joint Commission, on behalf of Joint Commission International (JCI). PeadsCal is an independent educational tool — it is not affiliated with, and is not endorsed by, JCI or The Joint Commission. All explanations and checklists are our own teaching wording.
      </CRef>
    </View>
  );
}
