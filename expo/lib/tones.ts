import { useAppColorScheme } from "@/lib/theme";

// Avatar tones a student can pick; light and dark values at one lightness each.
const TONES: Record<string, { light: string; dark: string }> = {
  burgundy: { light: "#6c151e", dark: "#dd9d8b" },
  rose: { light: "#a2475a", dark: "#e5a3b0" },
  sand: { light: "#8a6338", dark: "#dcbb8e" },
  clay: { light: "#9a4e2f", dark: "#e3a888" },
  plum: { light: "#6a3560", dark: "#d3a1cb" },
  olive: { light: "#5d6230", dark: "#c3c68f" },
};

export const TONE_NAMES = ["burgundy", "rose", "sand", "clay", "plum", "olive"] as const;
export type ToneName = (typeof TONE_NAMES)[number];

export function useTone(tone: string): string {
  const scheme = useAppColorScheme();
  return (TONES[tone] ?? TONES["burgundy"]!)[scheme];
}
