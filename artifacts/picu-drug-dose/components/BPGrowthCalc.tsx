/**
 * Pediatric BP & Growth Centile Calculator
 *
 * Blood Pressure:  AAP 2017 CPG (Flynn et al., Pediatrics 2017) tables as
 *                  reproduced in Harriet Lane 24e Tables 19.5/19.6 (Ch.19).
 *                  Ages 1–17 · 7 height-percentile columns. The previous
 *                  Fourth-Report values (audit S-5: 1113/1428 cells differed)
 *                  were replaced cell-for-cell on 2026-12-12.
 * Height centile:  estimate interpolated between the HL/AAP height anchors
 * Weight centile:  approximate estimate from anchor percentiles (labelled;
 *                  weight-for-age never defines SAM/MAM)
 * Classification:  AAP 2017 — <13 yr percentile-based with 120/80, 130/80,
 *                  140/90 lower bounds; >=13 yr fixed thresholds only
 */
import React, { useMemo, useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { interpolateAnchorRefs, isPlausibleWeightKg, strictNumber } from "@/lib/plausibility";
import { convertWeightText } from "@/lib/patientContext";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { Feather } from "@expo/vector-icons";

// ─── Normal CDF (Abramowitz & Stegun, error < 7.5e-8) ────────────────────────
function normCDF(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.7814779 + t * (-1.8212560 + t * 1.3302744))));
  return z >= 0 ? 1 - p : p;
}
function zToPct(z: number) { return Math.min(99.9, Math.max(0.1, normCDF(z) * 100)); }

// ─── Z-scores at the 7 reference height-percentile columns ──────────────────
const Z7 = [-1.6449, -1.2816, -0.6745, 0, 0.6745, 1.2816, 1.6449];
const PCT7_LABELS = ["5th","10th","25th","50th","75th","90th","95th"];

// ─── AAP 2017 BP tables as reproduced in Harriet Lane 24e Tables 19.5 (girls)
// and 19.6 (boys), Ch.19 — rebuilt cell-for-cell 2026-12-12 (audit S-5).
// Rows per age: [50th, 90th, 95th, 95th+12 mm Hg]; columns are height
// percentiles [5,10,25,50,75,90,95]. There is NO 99th-percentile row in
// AAP 2017 — stage 2 threshold is 95th + 12. Height anchors below are the
// measured heights printed in the same HL tables.
type BPRows = [number[], number[], number[], number[]];
const HT_B: Record<number,number[]> = {
  1:[77.2,78.3,80.2,82.4,84.6,86.7,87.9],
  2:[86.1,87.4,89.6,92.1,94.7,97.1,98.5],
  3:[92.5,93.9,96.3,99.0,101.8,104.3,105.8],
  4:[98.5,100.2,102.9,105.9,108.9,111.5,113.2],
  5:[104.4,106.2,109.1,112.4,115.7,118.6,120.3],
  6:[110.3,112.2,115.3,118.9,122.4,125.6,127.5],
  7:[116.1,118.0,121.4,125.1,128.9,132.4,134.5],
  8:[121.4,123.5,127.0,131.0,135.1,138.8,141.0],
  9:[126.0,128.3,132.1,136.3,140.7,144.7,147.1],
  10:[130.2,132.7,136.7,141.3,145.9,150.1,152.7],
  11:[134.7,137.3,141.5,146.4,151.3,155.8,158.6],
  12:[140.3,143.0,147.5,152.7,157.9,162.6,165.5],
  13:[147.0,150.0,154.9,160.3,165.7,170.5,173.4],
  14:[153.8,156.9,162.0,167.5,172.7,177.4,180.1],
  15:[159.0,162.0,166.9,172.2,177.2,181.6,184.2],
  16:[162.1,165.0,169.6,174.6,179.5,183.8,186.4],
  17:[163.8,166.5,170.9,175.8,180.7,184.9,187.5],
};
const HT_G: Record<number,number[]> = {
  1:[75.4,76.6,78.6,80.8,83.0,84.9,86.1],
  2:[84.9,86.3,88.6,91.1,93.7,96.0,97.4],
  3:[91.0,92.4,94.9,97.6,100.5,103.1,104.6],
  4:[97.2,98.8,101.4,104.5,107.6,110.5,112.2],
  5:[103.6,105.3,108.2,111.5,114.9,118.1,120.0],
  6:[110.0,111.8,114.9,118.4,122.1,125.6,127.7],
  7:[115.9,117.8,121.1,124.9,128.8,132.5,134.7],
  8:[121.0,123.0,126.5,130.6,134.7,138.5,140.9],
  9:[125.3,127.6,131.3,135.6,140.1,144.1,146.6],
  10:[129.7,132.2,136.3,141.0,145.8,150.2,152.8],
  11:[135.6,138.3,142.8,147.8,152.8,157.3,160.0],
  12:[142.8,145.5,149.9,154.8,159.6,163.8,166.4],
  13:[148.1,150.6,154.7,159.2,163.7,167.8,170.2],
  14:[150.6,153.0,156.9,161.3,165.7,169.7,172.1],
  15:[151.7,154.0,157.9,162.3,166.7,170.6,173.0],
  16:[152.1,154.5,158.4,162.8,167.1,171.1,173.4],
  17:[152.4,154.7,158.7,163.0,167.4,171.3,173.7],
};
const SBP_B: Record<number,BPRows> = {
  1:[[85,85,86,86,87,88,88],[98,99,99,100,100,101,101],[102,102,103,103,104,105,105],[114,114,115,115,116,117,117]],
  2:[[87,87,88,89,89,90,91],[100,100,101,102,103,103,104],[104,105,105,106,107,107,108],[116,117,117,118,119,119,120]],
  3:[[88,89,89,90,91,92,92],[101,102,102,103,104,105,105],[106,106,107,107,108,109,109],[118,118,119,119,120,121,121]],
  4:[[90,90,91,92,93,94,94],[102,103,104,105,105,106,107],[107,107,108,108,109,110,110],[119,119,120,120,121,122,122]],
  5:[[91,92,93,94,95,96,96],[103,104,105,106,107,108,108],[107,108,109,109,110,111,112],[119,120,121,121,122,123,124]],
  6:[[93,93,94,95,96,97,98],[105,105,106,107,109,110,110],[108,109,110,111,112,113,114],[120,121,122,123,124,125,126]],
  7:[[94,94,95,97,98,98,99],[106,107,108,109,110,111,111],[110,110,111,112,114,115,116],[122,122,123,124,126,127,128]],
  8:[[95,96,97,98,99,99,100],[107,108,109,110,111,112,112],[111,112,112,114,115,116,117],[123,124,124,126,127,128,129]],
  9:[[96,97,98,99,100,101,101],[107,108,109,110,112,113,114],[112,112,113,115,116,118,119],[124,124,125,127,128,130,131]],
  10:[[97,98,99,100,101,102,103],[108,109,111,112,113,115,116],[112,113,114,116,118,120,121],[124,125,126,128,130,132,133]],
  11:[[99,99,101,102,103,104,106],[110,111,112,114,116,117,118],[114,114,116,118,120,123,124],[126,126,128,130,132,135,136]],
  12:[[101,101,102,104,106,108,109],[113,114,115,117,119,121,122],[116,117,118,121,124,126,128],[128,129,130,133,136,138,140]],
  13:[[103,104,105,108,110,111,112],[115,116,118,121,124,126,126],[119,120,122,125,128,130,131],[131,132,134,137,140,142,143]],
  14:[[105,106,109,111,112,113,113],[119,120,123,126,127,128,129],[123,125,127,130,132,133,134],[135,137,139,142,144,145,146]],
  15:[[108,110,112,113,114,114,114],[123,124,126,128,129,130,130],[127,129,131,132,134,135,135],[139,141,143,144,146,147,147]],
  16:[[111,112,114,115,115,116,116],[126,127,128,129,131,131,132],[130,131,133,134,135,136,137],[142,143,145,146,147,148,149]],
  17:[[114,115,116,117,117,118,118],[128,129,130,131,132,133,134],[132,133,134,135,137,138,138],[144,145,146,147,149,150,150]],
};
const DBP_B: Record<number,BPRows> = {
  1:[[40,40,40,41,41,42,42],[52,52,53,53,54,54,54],[54,54,55,55,56,57,57],[66,66,67,67,68,69,69]],
  2:[[43,43,44,44,45,46,46],[55,55,56,56,57,58,58],[57,58,58,59,60,61,61],[69,70,70,71,72,73,73]],
  3:[[45,46,46,47,48,49,49],[58,58,59,59,60,61,61],[60,61,61,62,63,64,64],[72,73,73,74,75,76,76]],
  4:[[48,49,49,50,51,52,52],[60,61,62,62,63,64,64],[63,64,65,66,67,67,68],[75,76,77,78,79,79,80]],
  5:[[51,51,52,53,54,55,55],[63,64,65,65,66,67,67],[66,67,68,69,70,70,71],[78,79,80,81,82,82,83]],
  6:[[54,54,55,56,57,57,58],[66,66,67,68,68,69,69],[69,70,70,71,72,72,73],[81,82,82,83,84,84,85]],
  7:[[56,56,57,58,58,59,59],[68,68,69,70,70,71,71],[71,71,72,73,73,74,74],[83,83,84,85,85,86,86]],
  8:[[57,57,58,59,59,60,60],[69,70,70,71,72,72,73],[72,73,73,74,75,75,75],[84,85,85,86,87,87,87]],
  9:[[57,58,59,60,61,62,62],[70,71,72,73,74,74,74],[74,74,75,76,76,77,77],[86,86,87,88,88,89,89]],
  10:[[59,60,61,62,63,63,64],[72,73,74,74,75,75,76],[76,76,77,77,78,78,78],[88,88,89,89,90,90,90]],
  11:[[61,61,62,63,63,63,63],[74,74,75,75,75,76,76],[77,78,78,78,78,78,78],[89,90,90,90,90,90,90]],
  12:[[61,62,62,62,62,63,63],[75,75,75,75,75,76,76],[78,78,78,78,78,79,79],[90,90,90,90,90,91,91]],
  13:[[61,60,61,62,63,64,65],[74,74,74,75,76,77,77],[78,78,78,78,80,81,81],[90,90,90,90,92,93,93]],
  14:[[60,60,62,64,65,66,67],[74,74,75,77,78,79,80],[77,78,79,81,82,83,84],[89,90,91,93,94,95,96]],
  15:[[61,62,64,65,66,67,68],[75,76,78,79,80,81,81],[78,79,81,83,84,85,85],[90,91,93,95,96,97,97]],
  16:[[63,64,66,67,68,69,69],[77,78,79,80,81,82,82],[80,81,83,84,85,86,86],[92,93,95,96,97,98,98]],
  17:[[65,66,67,68,69,70,70],[78,79,80,81,82,82,83],[81,82,84,85,86,86,87],[93,94,96,97,98,98,99]],
};
const SBP_G: Record<number,BPRows> = {
  1:[[84,85,86,86,87,88,88],[98,99,99,100,101,102,102],[101,102,102,103,104,105,105],[113,114,114,115,116,117,117]],
  2:[[87,87,88,89,90,91,91],[101,101,102,103,104,105,106],[104,105,106,106,107,108,109],[116,117,118,118,119,120,121]],
  3:[[88,89,89,90,91,92,93],[102,103,104,104,105,106,107],[106,106,107,108,109,110,110],[118,118,119,120,121,122,122]],
  4:[[89,90,91,92,93,94,94],[103,104,105,106,107,108,108],[107,108,109,109,110,111,112],[119,120,121,121,122,123,124]],
  5:[[90,91,92,93,94,95,96],[104,105,106,107,108,109,110],[108,109,109,110,111,112,113],[120,121,121,122,123,124,125]],
  6:[[92,92,93,94,96,97,97],[105,106,107,108,109,110,111],[109,109,110,111,112,113,114],[121,121,122,123,124,125,126]],
  7:[[92,93,94,95,97,98,99],[106,106,107,109,110,111,112],[109,110,111,112,113,114,115],[121,122,123,124,125,126,127]],
  8:[[93,94,95,97,98,99,100],[107,107,108,110,111,112,113],[110,111,112,113,115,116,117],[122,123,124,125,127,128,129]],
  9:[[95,95,97,98,99,100,101],[108,108,109,111,112,113,114],[112,112,113,114,116,117,118],[124,124,125,126,128,129,130]],
  10:[[96,97,98,99,101,102,103],[109,110,111,112,113,115,116],[113,114,114,116,117,119,120],[125,126,126,128,129,131,132]],
  11:[[98,99,101,102,104,105,106],[111,112,113,114,116,118,120],[115,116,117,118,120,123,124],[127,128,129,130,132,135,136]],
  12:[[102,102,104,105,107,108,108],[114,115,116,118,120,122,122],[118,119,120,122,124,125,126],[130,131,132,134,136,137,138]],
  13:[[104,105,106,107,108,108,109],[116,117,119,121,122,123,123],[121,122,123,124,126,126,127],[133,134,135,136,138,138,139]],
  14:[[105,106,107,108,109,109,109],[118,118,120,122,123,123,123],[123,123,124,125,126,127,127],[135,135,136,137,138,139,139]],
  15:[[105,106,107,108,109,109,109],[118,119,121,122,123,123,124],[124,124,125,126,127,127,128],[136,136,137,138,139,139,140]],
  16:[[106,107,108,109,109,110,110],[119,120,122,123,124,124,124],[124,125,125,127,127,128,128],[136,137,137,139,139,140,140]],
  17:[[107,108,109,110,110,110,111],[120,121,123,124,124,125,125],[125,125,126,127,128,128,128],[137,137,138,139,140,140,140]],
};
const DBP_G: Record<number,BPRows> = {
  1:[[41,42,42,43,44,45,46],[54,55,56,56,57,58,58],[59,59,60,60,61,62,62],[71,71,72,72,73,74,74]],
  2:[[45,46,47,48,49,50,51],[58,58,59,60,61,62,62],[62,63,63,64,65,66,66],[74,75,75,76,77,78,78]],
  3:[[48,48,49,50,51,53,53],[60,61,61,62,63,64,65],[64,65,65,66,67,68,69],[76,77,77,78,79,80,81]],
  4:[[50,51,51,53,54,55,55],[62,63,64,65,66,67,67],[66,67,68,69,70,70,71],[78,79,80,81,82,82,83]],
  5:[[52,52,53,55,56,57,57],[64,65,66,67,68,69,70],[68,69,70,71,72,73,73],[80,81,82,83,84,85,85]],
  6:[[54,54,55,56,57,58,59],[67,67,68,69,70,71,71],[70,71,72,72,73,74,74],[82,83,84,84,85,86,86]],
  7:[[55,55,56,57,58,59,60],[68,68,69,70,71,72,72],[72,72,73,73,74,74,75],[84,84,85,85,86,86,87]],
  8:[[56,56,57,59,60,61,61],[69,70,71,72,72,73,73],[72,73,74,74,75,75,75],[84,85,86,87,87,87,87]],
  9:[[57,58,59,60,60,61,61],[71,71,72,73,73,73,73],[74,74,75,75,75,75,75],[86,86,87,87,87,87,87]],
  10:[[58,59,59,60,61,61,62],[72,73,73,73,73,73,73],[75,75,76,76,76,76,76],[87,87,88,88,88,88,88]],
  11:[[60,60,60,61,62,63,64],[74,74,74,74,74,75,75],[76,77,77,77,77,77,77],[88,89,89,89,89,89,89]],
  12:[[61,61,61,62,64,65,65],[75,75,75,75,76,76,76],[78,78,78,78,79,79,79],[90,90,90,90,91,91,91]],
  13:[[62,62,63,64,65,65,66],[75,75,75,76,76,76,76],[79,79,79,79,80,80,81],[91,91,91,91,92,92,93]],
  14:[[63,63,64,65,66,66,66],[76,76,76,76,77,77,77],[80,80,80,80,81,81,82],[92,92,92,92,93,93,94]],
  15:[[64,64,64,65,66,67,67],[76,76,76,77,77,78,78],[80,80,80,81,82,82,82],[92,92,92,93,94,94,94]],
  16:[[64,64,65,66,66,67,67],[76,76,76,77,78,78,78],[80,80,80,81,82,82,82],[92,92,92,93,94,94,94]],
  17:[[64,64,65,66,66,66,67],[76,76,77,77,78,78,78],[80,80,80,81,82,82,82],[92,92,92,93,94,94,94]],
};

// Returns height z-score and percentile for given age (years, integer 1-17) + sex
function heightZAndPct(htCm: number, ageYears: number, sex: "M"|"F"): { z: number; pct: number; col: number; colLabel: string } {
  const age = Math.max(1, Math.min(17, Math.floor(ageYears)));
  const refs = sex === "M" ? HT_B[age] : HT_G[age];
  if (!refs) return { z: 0, pct: 50, col: 3, colLabel: "50th" };
  // Clamp and linearly interpolate between the 7 percentile anchors
  let z = 0;
  if (htCm <= refs[0]) {
    z = Z7[0] - (refs[0] - htCm) / (refs[1] - refs[0]) * (Z7[1] - Z7[0]);
  } else if (htCm >= refs[6]) {
    z = Z7[6] + (htCm - refs[6]) / (refs[6] - refs[5]) * (Z7[6] - Z7[5]);
  } else {
    for (let i = 0; i < 6; i++) {
      if (htCm <= refs[i + 1]) {
        const t = (htCm - refs[i]) / (refs[i + 1] - refs[i]);
        z = Z7[i] + t * (Z7[i + 1] - Z7[i]);
        break;
      }
    }
  }
  // Pick nearest measured-height column for BP table lookup (HL tables
  // are indexed by height percentile / measured height).
  let col = 0;
  let best = Math.abs(htCm - refs[0]);
  for (let i = 1; i < 7; i++) {
    const d = Math.abs(htCm - refs[i]);
    if (d < best) { best = d; col = i; }
  }
  return { z: Math.round(z * 100) / 100, pct: zToPct(z), col, colLabel: PCT7_LABELS[col] };
}

// ─── WHO Weight-for-Age (p3, p15, p50, p85, p97) ─────────────────────────────
const WHO_W_B: Record<number,[number,number,number,number,number]> = {
  0:[2.5,3.0,3.5,4.0,4.4],3:[5.0,5.7,6.4,7.2,7.9],6:[6.4,7.1,7.9,8.8,9.7],
  9:[7.1,8.0,8.9,9.9,10.9],12:[7.7,8.7,9.6,10.7,11.5],18:[9.1,10.2,11.1,12.3,13.3],
  24:[10.4,11.5,12.5,13.9,15.0],36:[11.9,13.3,14.6,16.3,17.8],48:[13.0,14.8,16.3,18.4,20.2],
  60:[14.1,16.2,18.0,20.7,23.0],72:[15.3,17.7,19.8,23.0,25.6],84:[16.6,19.2,21.5,25.3,28.5],
  96:[18.0,20.9,23.6,28.0,32.0],108:[19.5,22.9,26.0,31.2,36.2],120:[21.3,25.1,28.9,35.1,41.2],
  144:[27.0,32.0,37.5,46.0,55.0],168:[39.0,47.0,56.0,67.0,78.0],192:[52.0,63.0,73.0,85.0,96.0],
  216:[58.0,70.0,80.0,93.0,104.0],
};
const WHO_W_G: Record<number,[number,number,number,number,number]> = {
  0:[2.4,2.8,3.2,3.7,4.2],3:[4.6,5.2,5.8,6.6,7.3],6:[6.0,6.7,7.3,8.2,9.1],
  9:[6.7,7.5,8.2,9.2,10.2],12:[7.1,8.0,8.9,10.0,11.0],18:[8.4,9.4,10.2,11.6,12.8],
  24:[9.8,10.8,11.9,13.2,14.4],36:[11.3,12.7,14.1,15.9,17.4],48:[12.6,14.2,15.8,18.1,20.1],
  60:[13.7,15.6,17.5,20.4,23.0],72:[14.9,17.0,19.2,22.8,26.0],84:[16.2,18.7,21.2,25.6,29.7],
  96:[17.6,20.5,23.6,29.1,34.3],108:[19.3,22.8,26.5,33.2,39.9],120:[21.5,25.6,30.0,38.0,46.4],
  144:[29.0,35.5,42.5,54.0,64.0],168:[42.0,50.0,58.0,70.0,80.0],192:[48.0,56.0,64.0,76.0,87.0],
  216:[49.0,57.0,65.0,77.0,88.0],
};

function whoWeightPct(wtKg: number, ageMonths: number, sex: "M"|"F") {
  // Interpolated between anchor rows (reaudit-loop4-2 M3) — the old
  // nearest-anchor row was labelled as the entered age.
  const tbl = sex === "M" ? WHO_W_B : WHO_W_G;
  const interp = interpolateAnchorRefs(ageMonths, tbl);
  if (!interp) return null;
  const [p3, , p50, , p97] = interp.refs;
  const sd = (p97-p3)/(2*1.88);
  const z = sd > 0 ? (wtKg-p50)/sd : 0;
  return { z: Math.round(z*100)/100, pct: zToPct(z), p50,
    anchorLowMonths: interp.anchorLowMonths, anchorHighMonths: interp.anchorHighMonths,
    interpolated: interp.interpolated };
}

// ─── BP look-up and derived thresholds ───────────────────────────────────────
interface BPThresholds {
  sbp50:number; sbp90:number; sbp95:number; sbp95p12:number;
  dbp50:number; dbp90:number; dbp95:number; dbp95p12:number;
  htColLabel: string; htPct: number; htZ: number; tableAge: number;
}

function getBPThresholds(ageYears:number, sex:"M"|"F", htCm:number): BPThresholds | null {
  // AAP/HL tables are by completed year of age.
  const age = Math.max(1, Math.min(17, Math.floor(ageYears)));
  const sbpTbl = sex==="M" ? SBP_B : SBP_G;
  const dbpTbl = sex==="M" ? DBP_B : DBP_G;
  const sbpR = sbpTbl[age]; const dbpR = dbpTbl[age];
  if (!sbpR||!dbpR) return null;
  const { z: htZ, pct: htPct, col, colLabel: htColLabel } = heightZAndPct(htCm, age, sex);
  return {
    sbp50:sbpR[0][col], sbp90:sbpR[1][col], sbp95:sbpR[2][col], sbp95p12:sbpR[3][col],
    dbp50:dbpR[0][col], dbp90:dbpR[1][col], dbp95:dbpR[2][col], dbp95p12:dbpR[3][col],
    htColLabel, htPct, htZ, tableAge: age,
  };
}

// ─── Estimated BP percentile for a measured value (normal approximation — an ESTIMATE, not an exact percentile) ───────────────────────
function bpEstimatedPct(measured:number, p50:number, p95:number): number {
  // SD estimated from (p95−p50)/1.6449
  const sd = (p95-p50)/1.6449;
  if (sd<=0) return 50;
  return zToPct((measured-p50)/sd);
}

// ─── AAP 2017 Classification ──────────────────────────────────────────────────
type BPClass = { label:string; shortLabel:string; color:string; level:number };

function classifyAAP2017(
  sbp:number, dbp:number,
  thresholds:BPThresholds,
  ageYears:number
): { sbp:BPClass; dbp:BPClass; overall:BPClass } {
  const mk = (level:number): BPClass =>
    level===3 ? { label:"Stage 2 Hypertension",shortLabel:"Stage 2 HTN",color:"#DC2626",level }
    : level===2 ? { label:"Stage 1 Hypertension",shortLabel:"Stage 1 HTN",color:"#EA580C",level }
    : level===1 ? { label:"Elevated BP",shortLabel:"Elevated",color:"#D97706",level }
    : { label:"Normal",shortLabel:"Normal",color:"#16A34A",level };
  // >=13 yr: AAP fixed thresholds ONLY (DBP 80-89 alone = stage 1, never elevated)
  if (ageYears >= 13) {
    const lvl = (v:number, isDBP:boolean) =>
      v >= (isDBP?90:140) ? 3 : v >= (isDBP?80:130) ? 2 : (!isDBP && v>=120) ? 1 : 0;
    const sbpCat = mk(lvl(sbp,false)), dbpCat = mk(lvl(dbp,true));
    return { sbp:sbpCat, dbp:dbpCat, overall: sbpCat.level>=dbpCat.level ? sbpCat : dbpCat };
  }
  // <13 yr: percentile thresholds, but the absolute lower bound applies
  // whichever is LOWER (elevated 120/80, stage 1 130/80, stage 2 140/90).
  function category(val:number, p90:number, p95:number, p95p12:number, isDBP:boolean): BPClass {
    if (val >= Math.min(p95p12, isDBP?90:140)) return mk(3);
    if (val >= Math.min(p95, isDBP?80:130)) return mk(2);
    if (val >= Math.min(p90, isDBP?80:120)) return mk(1);
    return mk(0);
  }
  const sbpCat = category(sbp,thresholds.sbp90,thresholds.sbp95,thresholds.sbp95p12,false);
  const dbpCat = category(dbp,thresholds.dbp90,thresholds.dbp95,thresholds.dbp95p12,true);
  return { sbp:sbpCat, dbp:dbpCat, overall: sbpCat.level>=dbpCat.level ? sbpCat : dbpCat };
}

// ─── Helper: format percentile display ───────────────────────────────────────
function fmtPct(p:number) {
  if (p>=99.5) return ">99th";
  if (p<=0.5)  return "<1st";
  const r = Math.round(p);
  if (r===1||r===21||r===31||r===41||r===51||r===61||r===71||r===81||r===91) return `${r}st`;
  if (r===2||r===22||r===32||r===42||r===52||r===62||r===72||r===82||r===92) return `${r}nd`;
  if (r===3||r===23||r===33||r===43||r===53||r===63||r===73||r===83||r===93) return `${r}rd`;
  return `${r}th`;
}

// ─── Percentile bar ───────────────────────────────────────────────────────────
function PctBar({ pct, color, isDark }: { pct:number; color:string; isDark:boolean }) {
  const clamped = Math.min(99.9, Math.max(0.1, pct));
  return (
    <View style={{ height:8, borderRadius:4, backgroundColor:isDark?"#1E3A5F":"#E2E8F0", overflow:"hidden", marginTop:4 }}>
      <View style={{ height:8, width:`${clamped}%` as any, backgroundColor:color, borderRadius:4 }} />
      {/* Threshold marks */}
      {[50,90,95].map(t=>(
        <View key={t} style={{ position:"absolute", left:`${t}%` as any, top:0, width:1.5, height:8, backgroundColor:isDark?"#FFFFFF40":"#00000020" }}/>
      ))}
    </View>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────
interface Props { isDark: boolean }

export function BPGrowthCalc({ isDark }: Props) {
  const bg    = isDark ? "#06231D" : "#F0F4F8";
  const card  = isDark ? "#0F1F2E" : "#FFFFFF";
  const card2 = isDark ? "#0B352B" : "#F8FAFC";
  const border = isDark ? "#1E3A5F" : "#E2E8F0";
  const tp    = isDark ? "#C9E8DF" : "#0D1B2A";
  const tm    = isDark ? "#83ACA1" : "#64748B";

  const { weight: ctxWeight, weightConfirmed: ctxWeightConfirmed, age: ctxAge, ageConfirmed: ctxAgeConfirmed } = useWeight();
  const [sex,   setSex]   = useState<"M"|"F"|null>(null);
  const [yrStr, setYrStr] = useState(ctxAgeConfirmed ? String(Math.floor(ctxAge)) : "");
  const [moStr, setMoStr] = useState(ctxAgeConfirmed ? String(Math.round((ctxAge % 1) * 12)) : "");
  const [htStr, setHtStr] = useState("");
  const [wtStr, setWtStr] = useState(ctxWeightConfirmed ? String(ctxWeight) : "");
  useSyncedWeightText(setWtStr); // bound to confirmed patient (M1 census)
  usePatientChangeReset(() => {
    setSex(null); setHtStr(""); setSbpStr(""); setDbpStr(""); setWtUnit("kg");
    setYrStr(ctxAgeConfirmed ? String(Math.floor(ctxAge)) : "");
    setMoStr(ctxAgeConfirmed ? String(Math.round((ctxAge % 1) * 12)) : "");
  });
  const [wtUnit,setWtUnit] = useState<"kg"|"lbs">("kg");
  const [sbpStr,setSbpStr] = useState("");
  const [dbpStr,setDbpStr] = useState("");

  const years   = strictNumber(yrStr) || 0;
  const months  = strictNumber(moStr) || 0; // not parseInt: 11.9 mo must not truncate to 11 (parse census)
  // Months overflow (reaudit-loop6-2 M3): 5 yr 99 mo silently scored
  // as 13.3 yr. Months field is 0-11; >=12 is an entry-format error
  // and blocks every age-based figure until corrected.
  const monthsOverflow = moStr.trim() !== "" && months >= 12;
  // Fractional years + months double-counts (m3): 5.5 yr + 11 mo
  // silently scored 6.42 yr. Whole years + months, or fractional
  // years alone — both together blocks age figures.
  const fractionalYearsWithMonths = moStr.trim() !== "" && months > 0 && yrStr.trim() !== "" && !Number.isInteger(years);
  const totalYears = years + months / 12;
  const totalMonths = Math.round(totalYears * 12);
  const htCm    = strictNumber(htStr) || 0;
  const wtRaw   = strictNumber(wtStr) || 0;
  const wtKg    = wtUnit==="lbs" ? +(wtRaw*0.453592).toFixed(3) : wtRaw; // 1 lb = 0.454 kg, never rounded to plausible 0.5 (m5)
  const sbp     = strictNumber(sbpStr) || 0;
  const dbp     = strictNumber(dbpStr) || 0;

  // Height plausibility: 10 cm or 300 cm previously snapped silently
  // to the extreme table column and classified. No classification
  // outside a plausible paediatric height range.
  const htPlausible = htCm>=50 && htCm<=210;
  const bpPlausible = sbp>=40 && sbp<=260 && dbp>=20 && dbp<=180 && dbp<sbp;
  const thresholds = useMemo(()=>{
    if (!sex||totalYears<1||totalYears>=18||!htPlausible||monthsOverflow||fractionalYearsWithMonths) return null;
    return getBPThresholds(totalYears,sex,htCm);
  },[totalYears,sex,htCm,htPlausible,monthsOverflow,fractionalYearsWithMonths]);
  // Height-age contradiction (M3): 210 cm at 1 yr / 50 cm at 17 yr
  // classified against the extreme column with no warning. |z|>4 is
  // beyond the chart — warn to re-check height/age/sex; if truly
  // correct the extreme column is the right one, so warn, not block.
  const htContradiction = sex && totalYears>=1 && totalYears<18 && htPlausible && !monthsOverflow && !fractionalYearsWithMonths
    ? Math.abs(heightZAndPct(htCm,totalYears,sex).z) > 4 : false;

  const classification = useMemo(()=>{
    // BOTH SBP and DBP required — SBP alone with DBP blank previously
    // classified with DBP shown as "Normal".
    if (!thresholds||!bpPlausible) return null;
    return classifyAAP2017(sbp,dbp,thresholds,totalYears);
  },[thresholds,sbp,dbp,totalYears,bpPlausible]);

  // Percentile bars only for a PLAUSIBLE BP (M3): 1000/900 or DBP>SBP
  // printed ">99.9 pct" bars under "No classification shown".
  const sbpEstPct = thresholds&&bpPlausible ? bpEstimatedPct(sbp,thresholds.sbp50,thresholds.sbp95) : null;
  const dbpEstPct = thresholds&&bpPlausible ? bpEstimatedPct(dbp,thresholds.dbp50,thresholds.dbp95) : null;

  const htInfo = useMemo(()=>{
    if (!sex||totalYears<1||totalYears>=18||!htPlausible||monthsOverflow||fractionalYearsWithMonths) return null;
    return heightZAndPct(htCm,totalYears,sex);
  },[totalYears,sex,htCm,htPlausible,monthsOverflow,fractionalYearsWithMonths]);

  const wtInfo = useMemo(()=>{
    // Age gate: WHO weight-for-age table ends at 216 months — beyond
    // that no centile (previously a 25-yr-old vs the 216-mo anchor).
    if (!sex||!isPlausibleWeightKg(wtKg)||totalMonths<=0||totalMonths>216||monthsOverflow||fractionalYearsWithMonths) return null;
    return whoWeightPct(wtKg,totalMonths,sex);
  },[wtKg,totalMonths,sex,monthsOverflow,fractionalYearsWithMonths]);

  const inp = {
    backgroundColor: isDark ? "#041B16" : "#F1F5F9",
    borderWidth:1.5, borderRadius:10, borderColor:border,
    color:tp, fontSize:16, fontWeight:"700" as const,
    paddingHorizontal:12, paddingVertical:9,
  };

  const ROWS = thresholds ? [
    { pctLabel:"50th", sbp:thresholds.sbp50, dbp:thresholds.dbp50, color:"#16A34A" },
    { pctLabel:"90th", sbp:thresholds.sbp90, dbp:thresholds.dbp90, color:"#D97706" },
    { pctLabel:"95th", sbp:thresholds.sbp95, dbp:thresholds.dbp95, color:"#EA580C" },
    { pctLabel:"95th + 12", sbp:thresholds.sbp95p12, dbp:thresholds.dbp95p12, color:"#DC2626" },
  ] : [];

  return (
    <View style={{ backgroundColor:card, borderRadius:16, borderWidth:1.5, borderColor:"#0D948830", overflow:"hidden" }}>

      {/* ── Header ── */}
      <View style={{ backgroundColor:"#0D9488", paddingHorizontal:16, paddingVertical:12, flexDirection:"row", alignItems:"center", gap:10 }}>
        <View style={{ width:32,height:32,borderRadius:10,backgroundColor:"#FFFFFF20",alignItems:"center",justifyContent:"center" }}>
          <Feather name="activity" size={18} color="#FFFFFF"/>
        </View>
        <View style={{ flex:1 }}>
          <Text style={{ color:"#FFFFFF",fontSize:15,fontWeight:"800",letterSpacing:-0.3 }}>BP & Growth Centile Calculator</Text>
          <Text style={{ color:"rgba(255,255,255,0.8)",fontSize:11,marginTop:1 }}>AAP 2017 (Harriet Lane 24e Tables 19.5/19.6) · Ages 1–17 years</Text>
        </View>
      </View>

      <View style={{ padding:14, gap:12 }}>

        {/* ── Sex ── */}
        <View style={{ flexDirection:"row", gap:8 }}>
          {(["M","F"] as const).map(s=>(
            <TouchableOpacity key={s} onPress={()=>setSex(s)}
              style={{ flex:1,paddingVertical:10,borderRadius:10,alignItems:"center",
                backgroundColor: sex===s ? (s==="M"?"#0D9488":"#A855F7") : isDark?"#041B16":"#F1F5F9",
                borderWidth:1.5, borderColor: sex===s ? (s==="M"?"#0D9488":"#A855F7") : border }}>
              <Text style={{ fontWeight:"700",fontSize:14,color:sex===s?"#FFFFFF":tm }}>
                {s==="M"?"♂ Male":"♀ Female"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Age row ── */}
        <View style={{ flexDirection:"row", gap:8, alignItems:"flex-end" }}>
          <View style={{ flex:1.2 }}>
            <Text style={{ fontSize:11,fontWeight:"700",color:tm,marginBottom:6,textTransform:"uppercase",letterSpacing:0.4 }}>Years</Text>
            <TextInput style={inp} value={yrStr} onChangeText={setYrStr} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={tm}/>
          </View>
          <View style={{ flex:1 }}>
            <Text style={{ fontSize:11,fontWeight:"700",color:tm,marginBottom:6,textTransform:"uppercase",letterSpacing:0.4 }}>Months</Text>
            <TextInput style={inp} value={moStr} onChangeText={setMoStr} keyboardType="number-pad" placeholder="0" placeholderTextColor={tm} maxLength={2}/>
          </View>
          <View style={{ flex:1.5, paddingBottom:1 }}>
            <Text style={{ fontSize:12,color:tm,fontStyle:"italic" }}>
              {totalYears>0 ? `= ${totalYears<1?`${totalMonths} mo`:`${totalYears.toFixed(1)} yr`}` : ""}
            </Text>
          </View>
        </View>

        {/* ── Height ── */}
        <View>
          <Text style={{ fontSize:11,fontWeight:"700",color:tm,marginBottom:6,textTransform:"uppercase",letterSpacing:0.4 }}>Height (cm)</Text>
          <TextInput style={inp} value={htStr} onChangeText={setHtStr} keyboardType="decimal-pad" placeholder="e.g. 130" placeholderTextColor={tm}/>
        </View>

        {/* ── Weight ── */}
        <View>
          <Text style={{ fontSize:11,fontWeight:"700",color:tm,marginBottom:6,textTransform:"uppercase",letterSpacing:0.4 }}>Weight</Text>
          <View style={{ flexDirection:"row",gap:8 }}>
            <TextInput style={[inp,{flex:1}]} value={wtStr} onChangeText={setWtStr} keyboardType="decimal-pad" placeholder="e.g. 40" placeholderTextColor={tm}/>
            <View style={{ flexDirection:"row",borderRadius:10,overflow:"hidden",borderWidth:1.5,borderColor:border }}>
              {(["kg","lbs"] as const).map(u=>(
                <TouchableOpacity key={u} onPress={()=>{ setWtStr((cur)=>convertWeightText(cur,wtUnit,u)); setWtUnit(u); }}
                  style={{ paddingHorizontal:14,paddingVertical:9,backgroundColor:wtUnit===u?"#0D9488":isDark?"#041B16":"#F1F5F9" }}>
                  <Text style={{ fontWeight:"700",fontSize:13,color:wtUnit===u?"#FFFFFF":tm }}>{u}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          {wtUnit==="lbs"&&wtRaw>0&&<Text style={{ fontSize:11,color:tm,marginTop:4 }}>= {wtKg} kg</Text>}
        </View>

        {/* ── Actual BP ── */}
        <View style={{ flexDirection:"row", gap:8 }}>
          <View style={{ flex:1 }}>
            <Text style={{ fontSize:11,fontWeight:"700",color:tm,marginBottom:6,textTransform:"uppercase",letterSpacing:0.4 }}>Systolic (mmHg)</Text>
            <TextInput style={inp} value={sbpStr} onChangeText={setSbpStr} keyboardType="decimal-pad" placeholder="e.g. 120" placeholderTextColor={tm}/>
          </View>
          <View style={{ flex:1 }}>
            <Text style={{ fontSize:11,fontWeight:"700",color:tm,marginBottom:6,textTransform:"uppercase",letterSpacing:0.4 }}>Diastolic (mmHg)</Text>
            <TextInput style={inp} value={dbpStr} onChangeText={setDbpStr} keyboardType="decimal-pad" placeholder="e.g. 78" placeholderTextColor={tm}/>
          </View>
        </View>

        {monthsOverflow&&(
          <View style={{ flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#FEE2E2",borderRadius:10,padding:10 }}>
            <Feather name="alert-triangle" size={14} color="#991B1B"/>
            <Text style={{ flex:1,fontSize:12,color:"#991B1B",fontWeight:"700" }}>Months must be 0–11 (entered {months}) — add whole years to the Years field. No centile or BP figure is shown until the age entry is corrected.</Text>
          </View>
        )}
        {fractionalYearsWithMonths&&(
          <View style={{ flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#FEE2E2",borderRadius:10,padding:10 }}>
            <Feather name="alert-triangle" size={14} color="#991B1B"/>
            <Text style={{ flex:1,fontSize:12,color:"#991B1B",fontWeight:"700" }}>Age entered as fractional years ({years}) AND months ({months}) — that double-counts. Enter whole years + months, or fractional years alone. No age figure is shown until corrected.</Text>
          </View>
        )}
        {htContradiction&&(
          <View style={{ flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#FEF3C7",borderRadius:10,padding:10 }}>
            <Feather name="alert-triangle" size={14} color="#92400E"/>
            <Text style={{ flex:1,fontSize:12,color:"#92400E",fontWeight:"700" }}>Height {htCm} cm contradicts age {totalYears.toFixed(1)} yr (height z beyond ±4, off the chart) — re-check height, age and sex entries (cm vs inches, years vs months). If all are truly correct, the extreme BP-table column below is the applicable one.</Text>
          </View>
        )}
        {[[yrStr,"Years"],[moStr,"Months"],[htStr,"Height"],[wtStr,"Weight"],[sbpStr,"Systolic"],[dbpStr,"Diastolic"]].some(([v])=>v.trim()!==""&&!Number.isFinite(strictNumber(v)))&&(
          <View style={{ flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#FEE2E2",borderRadius:10,padding:10 }}>
            <Feather name="alert-triangle" size={14} color="#991B1B"/>
            <Text style={{ flex:1,fontSize:12,color:"#991B1B",fontWeight:"700" }}>An entered value is not a plain number and was NOT used — re-check the fields (no commas, exponents or units in the boxes).</Text>
          </View>
        )}

        {/* ── Out-of-range warning ── */}
        {htCm>0&&!htPlausible&&(
          <View style={{ flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#FEE2E2",borderRadius:10,padding:10 }}>
            <Feather name="alert-triangle" size={14} color="#991B1B"/>
            <Text style={{ flex:1,fontSize:12,color:"#991B1B",fontWeight:"700" }}>Height {htCm} cm is implausible (expected 50–210 cm) — check the entry. No BP column or centile is shown for an implausible height.</Text>
          </View>
        )}
        {sbp>0&&dbp<=0&&(
          <View style={{ flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#FEF3C7",borderRadius:10,padding:10 }}>
            <Feather name="alert-triangle" size={14} color="#92400E"/>
            <Text style={{ flex:1,fontSize:12,color:"#92400E",fontWeight:"700" }}>Enter DBP as well — BP is not classified on SBP alone.</Text>
          </View>
        )}
        {sbp>0&&dbp>0&&!bpPlausible&&(
          <View style={{ flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#FEE2E2",borderRadius:10,padding:10 }}>
            <Feather name="alert-triangle" size={14} color="#991B1B"/>
            <Text style={{ flex:1,fontSize:12,color:"#991B1B",fontWeight:"700" }}>BP {sbp}/{dbp} mmHg is implausible (SBP 40–260, DBP 20–180, DBP must be below SBP) — re-measure/re-check. No classification shown.</Text>
          </View>
        )}
        {totalMonths>216&&wtKg>0&&(
          <View style={{ flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#FEF3C7",borderRadius:10,padding:10 }}>
            <Feather name="alert-triangle" size={14} color="#92400E"/>
            <Text style={{ flex:1,fontSize:12,color:"#92400E",fontWeight:"700" }}>Age is beyond the WHO weight-for-age table (max 216 months) — no weight centile is shown.</Text>
          </View>
        )}
        {(totalYears>0&&(totalYears<1||totalYears>=18)||!sex)&&(
          <View style={{ flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#FEF3C7",borderRadius:10,padding:10 }}>
            <Feather name="alert-triangle" size={14} color="#92400E"/>
            <Text style={{ flex:1,fontSize:12,color:"#92400E" }}>BP tables available for ages 1–17 years (AAP 2017 / Harriet Lane 24e). Select sex, age and height — no defaults are assumed.</Text>
          </View>
        )}

        {/* ═══════════════════════════════════════════════════════
            GROWTH CENTILE CARD
        ═══════════════════════════════════════════════════════ */}
        {(htInfo||wtInfo)&&(
          <View style={{ backgroundColor:isDark?"#041B16":"#F0FDF4", borderRadius:12, borderWidth:1.5, borderColor:isDark?"#1A3A2A":"#86EFAC", padding:12, gap:8 }}>
            <Text style={{ fontSize:12,fontWeight:"800",color:"#16A34A",marginBottom:2 }}>Growth Centiles</Text>

            {htInfo&&(
              <View>
                <View style={{ flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:3 }}>
                  <Text style={{ fontSize:12,color:tm }}>Height ({htCm} cm)</Text>
                  <View style={{ flexDirection:"row",alignItems:"center",gap:6 }}>
                    <Text style={{ fontSize:14,fontWeight:"800",color:"#16A34A" }}>{fmtPct(htInfo.pct)} pct</Text>
                    <Text style={{ fontSize:11,color:tm }}>z = {htInfo.z>0?"+":""}{htInfo.z}</Text>
                  </View>
                </View>
                <PctBar pct={htInfo.pct} color="#16A34A" isDark={isDark}/>
                <Text style={{ fontSize:10,color:tm,marginTop:3 }}>
                  BP table column: <Text style={{ fontWeight:"700" }}>{htInfo.colLabel} ht percentile</Text>
                  {sex==="M"?" · Boys":" · Girls"}
                </Text>
              </View>
            )}

            {wtInfo&&(
              <View style={{ marginTop:4 }}>
                <View style={{ flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:3 }}>
                  <Text style={{ fontSize:12,color:tm }}>Weight ({wtKg} kg)</Text>
                  <View style={{ flexDirection:"row",alignItems:"center",gap:6 }}>
                    <Text style={{
                      fontSize:14,fontWeight:"800",
                      color:wtInfo.z<-2?"#DC2626":wtInfo.z<-1?"#D97706":wtInfo.z>2?"#EA580C":"#16A34A"
                    }}>{fmtPct(wtInfo.pct)} pct</Text>
                    <Text style={{ fontSize:11,color:tm }}>z = {wtInfo.z>0?"+":""}{wtInfo.z}</Text>
                  </View>
                </View>
                <PctBar
                  pct={wtInfo.pct}
                  color={wtInfo.z<-2?"#DC2626":wtInfo.z<-1?"#D97706":wtInfo.z>2?"#EA580C":"#16A34A"}
                  isDark={isDark}
                />
                <Text style={{ fontSize:10,color:tm,marginTop:3 }}>WHO median for age: {wtInfo.p50} kg{wtInfo.interpolated?` (interpolated between ${wtInfo.anchorLowMonths}-mo and ${wtInfo.anchorHighMonths}-mo anchors)`:""}</Text>
              </View>
            )}
          </View>
        )}

        {/* ═══════════════════════════════════════════════════════
            BP THRESHOLDS TABLE
        ═══════════════════════════════════════════════════════ */}
        {thresholds&&(
          <View style={{ backgroundColor:card2, borderRadius:12, borderWidth:1.5, borderColor:border, overflow:"hidden" }}>
            {/* Table header */}
            <View style={{ flexDirection:"row", backgroundColor:"#0D948810", paddingVertical:8, paddingHorizontal:12, borderBottomWidth:1, borderBottomColor:border }}>
              <Text style={{ flex:1.2,fontSize:11,fontWeight:"800",color:"#0D9488" }}>PERCENTILE</Text>
              <Text style={{ flex:1,fontSize:11,fontWeight:"800",color:"#0D9488",textAlign:"center" }}>SBP (mmHg)</Text>
              <Text style={{ flex:1,fontSize:11,fontWeight:"800",color:"#0D9488",textAlign:"center" }}>DBP (mmHg)</Text>
            </View>

            {ROWS.map((row,i)=>{
              const sbpHit = bpPlausible && sbp >= row.sbp && (i===ROWS.length-1 || sbp < ROWS[i+1].sbp);
              const dbpHit = bpPlausible && dbp >= row.dbp && (i===ROWS.length-1 || dbp < ROWS[i+1].dbp);
              return (
                <View key={row.pctLabel}
                  style={{ flexDirection:"row", alignItems:"center", paddingVertical:8, paddingHorizontal:12,
                    borderBottomWidth: i<ROWS.length-1?1:0, borderBottomColor:border,
                    backgroundColor: (sbpHit||dbpHit) ? row.color+"14" : "transparent" }}>
                  <View style={{ flex:1.2,flexDirection:"row",alignItems:"center",gap:5 }}>
                    <View style={{ width:8,height:8,borderRadius:4,backgroundColor:row.color }}/>
                    <Text style={{ fontSize:13,fontWeight:"700",color:row.color }}>{row.pctLabel}</Text>
                  </View>
                  <View style={{ flex:1,alignItems:"center" }}>
                    <Text style={{ fontSize:14,fontWeight:"700",color:(sbpHit?row.color:tp) }}>{row.sbp}</Text>
                    {sbpHit&&<Text style={{ fontSize:9,color:row.color,fontWeight:"700" }}>← your SBP</Text>}
                  </View>
                  <View style={{ flex:1,alignItems:"center" }}>
                    <Text style={{ fontSize:14,fontWeight:"700",color:(dbpHit?row.color:tp) }}>{row.dbp}</Text>
                    {dbpHit&&<Text style={{ fontSize:9,color:row.color,fontWeight:"700" }}>← your DBP</Text>}
                  </View>
                </View>
              );
            })}

            <View style={{ padding:10, borderTopWidth:1, borderTopColor:border, backgroundColor:"#0D948808" }}>
              <Text style={{ fontSize:10,color:tm }}>
                Table age {thresholds.tableAge} yr (completed years) · Height column used: <Text style={{ fontWeight:"700" }}>{thresholds.htColLabel}</Text> percentile
                {" "}(actual ht = <Text style={{ fontWeight:"700" }}>{htCm} cm</Text>,
                {" "}ht z = {thresholds.htZ>0?"+":""}{thresholds.htZ})
              </Text>
            </View>
          </View>
        )}

        {/* ═══════════════════════════════════════════════════════
            EXACT PERCENTILE BARS
        ═══════════════════════════════════════════════════════ */}
        {thresholds&&bpPlausible&&sbpEstPct!==null&&(
          <View style={{ backgroundColor:card2, borderRadius:12, borderWidth:1.5, borderColor:border, padding:12, gap:10 }}>
            <Text style={{ fontSize:12,fontWeight:"800",color:tp }}>Your Patient's BP Percentile (estimate)</Text>
            {/* SBP */}
            <View>
              <View style={{ flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:3 }}>
                <Text style={{ fontSize:12,color:tm }}>SBP {sbp} mmHg</Text>
                <Text style={{ fontSize:15,fontWeight:"800",color:classification?.sbp.color||tp }}>
                  {fmtPct(sbpEstPct)} pct
                </Text>
              </View>
              <PctBar pct={sbpEstPct} color={classification?.sbp.color||"#0D9488"} isDark={isDark}/>
            </View>
            {/* DBP */}
            {bpPlausible&&dbpEstPct!==null&&(
              <View>
                <View style={{ flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:3 }}>
                  <Text style={{ fontSize:12,color:tm }}>DBP {dbp} mmHg</Text>
                  <Text style={{ fontSize:15,fontWeight:"800",color:classification?.dbp.color||tp }}>
                    {fmtPct(dbpEstPct)} pct
                  </Text>
                </View>
                <PctBar pct={dbpEstPct} color={classification?.dbp.color||"#0D9488"} isDark={isDark}/>
              </View>
            )}
            <View style={{ flexDirection:"row",alignItems:"center",gap:8 }}>
              {[{l:"50th",c:"#16A34A"},{l:"90th",c:"#D97706"},{l:"95th",c:"#EA580C"}].map(m=>(
                <View key={m.l} style={{ flexDirection:"row",alignItems:"center",gap:3 }}>
                  <View style={{ width:6,height:6,backgroundColor:m.c,borderRadius:3 }}/>
                  <Text style={{ fontSize:9,color:tm }}>{m.l}</Text>
                </View>
              ))}
              <Text style={{ fontSize:9,color:tm,marginLeft:4 }}>threshold markers</Text>
            </View>
          </View>
        )}

        {/* ═══════════════════════════════════════════════════════
            AAP 2017 CLASSIFICATION BANNER
        ═══════════════════════════════════════════════════════ */}
        {classification&&(
          <View>
            <View style={{ borderRadius:12, padding:14, backgroundColor:classification.overall.color+"18",
              borderWidth:2, borderColor:classification.overall.color+"60", flexDirection:"row", alignItems:"center", gap:12 }}>
              <View style={{ width:44,height:44,borderRadius:22,backgroundColor:classification.overall.color+"25",
                alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                <Feather
                  name={classification.overall.level===0?"check-circle":classification.overall.level===3?"alert-circle":"alert-triangle"}
                  size={22} color={classification.overall.color}/>
              </View>
              <View style={{ flex:1 }}>
                <Text style={{ fontSize:16,fontWeight:"800",color:classification.overall.color }}>
                  {classification.overall.label}
                </Text>
                <Text style={{ fontSize:11,color:tm,marginTop:3 }}>
                  SBP: <Text style={{ color:classification.sbp.color,fontWeight:"700" }}>{classification.sbp.shortLabel}</Text>
                  {"  "}DBP: <Text style={{ color:classification.dbp.color,fontWeight:"700" }}>{classification.dbp.shortLabel}</Text>
                </Text>
                <Text style={{ fontSize:10,color:tm,marginTop:2 }}>
                  AAP 2017 CPG · {totalYears>=13?"Age ≥13: fixed thresholds only (120/80 · 130/80 · 140/90)":"Age <13: percentile criteria with 120/80 · 130/80 · 140/90 lower bounds"} · HTN needs repeat measurement on 3 encounters
                </Text>
              </View>
            </View>

            {/* Interpretation notes */}
            {classification.overall.level>=2&&(
              <View style={{ marginTop:8, backgroundColor:"#FEF2F2",borderRadius:10,padding:10,borderLeftWidth:3,borderLeftColor:"#DC2626" }}>
                <Text style={{ fontSize:12,color:"#991B1B",fontWeight:"700",marginBottom:3 }}>Clinical Guidance</Text>
                <Text style={{ fontSize:12,color:"#7F1D1D",lineHeight:18 }}>
                  {classification.overall.level===3
                    ? "Stage 2 HTN: Confirm on repeat measurement. Prompt evaluation. If symptomatic, consider urgent referral. Initiate pharmacotherapy."
                    : "Stage 1 HTN: Repeat BP in 1–2 weeks. Lifestyle intervention. If persists on 3 visits, initiate full evaluation."}
                </Text>
              </View>
            )}
            {classification.overall.level===1&&(
              <View style={{ marginTop:8, backgroundColor:"#FFFBEB",borderRadius:10,padding:10,borderLeftWidth:3,borderLeftColor:"#D97706" }}>
                <Text style={{ fontSize:12,color:"#92400E",fontWeight:"700",marginBottom:3 }}>Clinical Guidance</Text>
                <Text style={{ fontSize:12,color:"#78350F",lineHeight:18 }}>
                  Elevated BP: Repeat in 6 months. Counsel on healthy weight, diet (DASH), physical activity, screen-time reduction. No pharmacotherapy yet.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Reference footer */}
        <Text style={{ fontSize:10,color:tm,fontStyle:"italic",textAlign:"center",paddingTop:4,lineHeight:15 }}>
          Flynn JT et al. AAP CPG. Pediatrics 2017;140:e20171904, tables as in Harriet Lane 24e Ch.19 (Tables 19.5/19.6){"\n"}
          Height/weight centiles are estimates interpolated between anchor percentiles — confirm on a growth chart. Weight-for-age does not define SAM/MAM.
        </Text>
      </View>
    </View>
  );
}
