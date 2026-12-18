/**
 * Calculation history — the most recent drug-dose calculations the user
 * looked at (drug, weight used, and the headline result). Stored locally
 * in AsyncStorage; when the user is signed in, SyncBridge also backs the
 * list up to Firestore under their account. No patient identifiers are
 * ever stored — only drug names, the weight entered, and dose text.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { isPlausibleWeightKg } from "@/lib/plausibility";
import { mergeLoadedHistory, validSyncHistoryEntry } from "@/lib/syncBackup";

export interface HistoryEntry {
  drugId: string;
  drugName: string;
  weightKg: number;
  summary: string;
  at: number; // epoch ms
}

interface HistoryContextValue {
  entries: HistoryEntry[];
  addEntry: (e: Omit<HistoryEntry, "at">) => void;
  clearHistory: () => void;
  /** Sync guard (loop10-2 W2): with expectedVersion, applies only
   *  if history has not changed since that version was captured
   *  from the real ref — returns whether it applied. */
  replaceAll: (entries: HistoryEntry[], expectedVersion?: number) => boolean;
  getHistoryVersion: () => number;
  getEntries: () => HistoryEntry[];
  /** Initial load completion (loop11-2 W2 sync gate). */
  historyLoaded: boolean;
}

const STORAGE_KEY = "picu_calc_history_v1";
const MAX_ENTRIES = 30;

const HistoryContext = createContext<HistoryContextValue>({
  entries: [],
  addEntry: () => {},
  clearHistory: () => {},
  replaceAll: () => false,
  getHistoryVersion: () => 0,
  getEntries: () => [],
  historyLoaded: false,
});

export function HistoryProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const loadedRef = useRef(false);
  const entriesRef = useRef<HistoryEntry[]>([]);
  const versionRef = useRef(0);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((val) => {
        if (val) {
          try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) {
              const loaded = parsed.filter(validSyncHistoryEntry).slice(0, MAX_ENTRIES); // full shape, null-safe (M6)
              // M4/W2: addEntry is blocked pre-load, so a version
              // bump means explicit clear/replace — it wins whole;
              // stored entries never resurrect over it.
              const merged = mergeLoadedHistory(versionRef.current, entriesRef.current, loaded);
              entriesRef.current = merged;
              setEntries(merged);
            }
          } catch {}
        }
      })
      .catch(() => {})
      .finally(() => {
        loadedRef.current = true;
        setHistoryLoaded(true);
      });
  }, []);

  const persist = useCallback((next: HistoryEntry[]) => {
    versionRef.current += 1;
    entriesRef.current = next;
    setEntries(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const addEntry = useCallback(
    (e: Omit<HistoryEntry, "at">) => {
      if (!loadedRef.current) return;
      // Implausible weights never enter history (reaudit-loop7-1 M3).
      if (!isPlausibleWeightKg(e.weightKg)) return;
      versionRef.current += 1;
      const filtered = entriesRef.current.filter(
        (x) => !(x.drugId === e.drugId && Math.abs(x.weightKg - e.weightKg) < 0.001)
      );
      const next = [{ ...e, at: Date.now() }, ...filtered].slice(0, MAX_ENTRIES);
      entriesRef.current = next;
      setEntries(next);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
    },
    []
  );

  const clearHistory = useCallback(() => persist([]), [persist]);

  const replaceAll = useCallback(
    // Full shape validation (M6): a null/non-string entry can never
    // throw here or persist/sync back. Version guard (W2): history
    // added during a sync pull is never overwritten by the cloud.
    (next: HistoryEntry[], expectedVersion?: number) => {
      if (expectedVersion !== undefined && versionRef.current !== expectedVersion) return false;
      persist((Array.isArray(next) ? next : []).filter(validSyncHistoryEntry).slice(0, MAX_ENTRIES));
      return true;
    },
    [persist]
  );
  const getHistoryVersion = useCallback(() => versionRef.current, []);
  const getEntries = useCallback(() => [...entriesRef.current], []);

  return (
    <HistoryContext.Provider value={{ entries, addEntry, clearHistory, replaceAll, getHistoryVersion, getEntries, historyLoaded }}>
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  return useContext(HistoryContext);
}
