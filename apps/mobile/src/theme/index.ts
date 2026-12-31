import { useColorScheme } from "react-native";
import { usePrefsStore } from "@/stores/prefs-store";

const brand = {
  primary: "#7C3AED", primaryDark: "#6D28D9", pink: "#EC4899", blue: "#3B82F6",
  gradient: ["#7C3AED", "#C026D3", "#EC4899"] as const,
  gradientCool: ["#6366F1", "#3B82F6"] as const,
};

export const lightColors = {
  ...brand,
  bg: "#F7F7FB", surface: "#FFFFFF", surfaceAlt: "#F1F0F9", border: "#E6E4F0",
  text: "#14111F", textMuted: "#5F5A72", textFaint: "#8E89A3", onPrimary: "#FFFFFF",
  success: "#059669", successBg: "#D1FAE5", warning: "#B45309", warningBg: "#FEF3C7",
  danger: "#DC2626", dangerBg: "#FEE2E2", info: "#2563EB", infoBg: "#DBEAFE", neutralBg: "#EEEDF5",
  overlay: "rgba(10,8,20,0.45)", tabBar: "#FFFFFF", skeleton: "#ECEAF4",
};
export type Colors = typeof lightColors;

export const darkColors: Colors = {
  ...brand,
  primary: "#A78BFA", primaryDark: "#8B5CF6",
  bg: "#070B18", surface: "#10182E", surfaceAlt: "#16203A", border: "#243049",
  text: "#F4F3FA", textMuted: "#B4B0C8", textFaint: "#7D7996", onPrimary: "#FFFFFF",
  success: "#34D399", successBg: "#063D2E", warning: "#FBBF24", warningBg: "#3D2D06",
  danger: "#F87171", dangerBg: "#45121A", info: "#60A5FA", infoBg: "#0E2A52", neutralBg: "#1D2640",
  overlay: "rgba(0,0,0,0.6)", tabBar: "#0B1020", skeleton: "#1A2440",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;
export const type = {
  display: { fontSize: 30, fontWeight: "800" as const, letterSpacing: -0.6 },
  h1: { fontSize: 24, fontWeight: "800" as const, letterSpacing: -0.4 },
  h2: { fontSize: 19, fontWeight: "700" as const, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: "700" as const },
  body: { fontSize: 15, fontWeight: "400" as const, lineHeight: 22 },
  bodyStrong: { fontSize: 15, fontWeight: "600" as const },
  small: { fontSize: 13, fontWeight: "500" as const },
  caption: { fontSize: 12, fontWeight: "500" as const },
};

export const AVATAR_COLORS: Record<string, [string, string]> = {
  violet: ["#8B5CF6", "#6366F1"], pink: ["#EC4899", "#F43F5E"], blue: ["#3B82F6", "#06B6D4"],
  amber: ["#F59E0B", "#F97316"], emerald: ["#10B981", "#14B8A6"], rose: ["#F43F5E", "#E11D48"],
  cyan: ["#06B6D4", "#0EA5E9"], indigo: ["#6366F1", "#8B5CF6"],
};

export function useResolvedScheme(): "light" | "dark" {
  const system = useColorScheme();
  const pref = usePrefsStore((s) => s.theme);
  return pref === "system" ? (system === "dark" ? "dark" : "light") : pref;
}

export function useTheme() {
  const scheme = useResolvedScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;
  return { colors, scheme, spacing, radius, type };
}
