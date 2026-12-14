import { STATUS_TONES } from "../color/palette.js";

// The ordinal feelings a journey stage can carry, lowest first: named categories, never scores or equal emotional distances.
export const FEELINGS = Object.freeze({
  "very-negative": Object.freeze({ level: 0, label: "Very negative", icon: "tabler:mood-angry", tone: STATUS_TONES.negative }),
  negative: Object.freeze({ level: 1, label: "Negative", icon: "tabler:mood-sad", tone: STATUS_TONES.negative }),
  neutral: Object.freeze({ level: 2, label: "Neutral", icon: "tabler:mood-empty", tone: STATUS_TONES.neutral }),
  positive: Object.freeze({ level: 3, label: "Positive", icon: "tabler:mood-smile", tone: STATUS_TONES.positive }),
  "very-positive": Object.freeze({ level: 4, label: "Very positive", icon: "tabler:mood-happy", tone: STATUS_TONES.positive }),
});
export const FEELING_IDS = Object.freeze(Object.keys(FEELINGS));
