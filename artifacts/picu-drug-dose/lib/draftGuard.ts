/**
 * Async-completion draft guard (loop11 M3): a settings/BYOK save,
 * reset or remove that completes after the view unmounted must not
 * overwrite a NEWER draft typed in a remounted view. The completion
 * may emit its draft only while the parent draft is still the exact
 * draft that was submitted.
 */
export function completionDraftIsCurrent(
  submitted: unknown,
  current: unknown,
): boolean {
  if (submitted === current) return true;
  if (typeof submitted === "string" || typeof current === "string")
    return submitted === current;
  if (!submitted || !current || typeof submitted !== "object" || typeof current !== "object")
    return false;
  // SettingsDraft: loadedFields is the dirty baseline the completion
  // itself moves — it is not part of the user's submitted edits.
  const strip = (d: Record<string, unknown>): string =>
    JSON.stringify(
      Object.keys(d).sort()
        .filter((k) => k !== "loadedFields")
        .map((k) => [k, d[k]]),
    );
  return strip(submitted as Record<string, unknown>) ===
    strip(current as Record<string, unknown>);
}
