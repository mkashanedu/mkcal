/**
 * Share a block of text: the system share sheet on native, the
 * clipboard on web (the pattern the drug detail screen already uses).
 * Returns how it went so the caller can show the right feedback line.
 */
import { Platform, Share } from "react-native";

export type ShareOutcome = "shared" | "copied" | "failed";

export async function shareText(text: string): Promise<ShareOutcome> {
  if (Platform.OS === "web") {
    try {
      await navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      return "failed";
    }
  }
  try {
    await Share.share({ message: text });
    return "shared";
  } catch {
    return "failed";
  }
}
