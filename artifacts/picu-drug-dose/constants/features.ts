/**
 * v1 (2026-12-21, user decision): AI photo features are OFF.
 * Lab report photo/PDF scanning, Vial Photo Check, lab voice entry and
 * the own-Gemini-key settings are hidden, and the server functions
 * (netlify/functions/lab-scan.js and ai.js) return 410. The code is
 * kept so the features can return in a later update with a paid key
 * and updated Privacy Policy / Data safety. Manual lab values, ranges,
 * history and the local X-Ray/ECG checklists stay available.
 * To re-enable: set this true, remove the server 410 guards, and
 * restore the photo/AI Privacy, Terms and Data safety text FIRST.
 */
export const AI_PHOTO_FEATURES_ENABLED = false;
export const LAB_TOOL_TITLE = AI_PHOTO_FEATURES_ENABLED
  ? "Lab Scan — Report Reader"
  : "Lab Ranges — Manual Values";
