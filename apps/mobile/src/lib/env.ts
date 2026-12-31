import Constants from "expo-constants";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const env = {
  supabaseUrl: url,
  supabaseAnonKey: anonKey,
  appVariant: (Constants.expoConfig?.extra?.appVariant as string) ?? "development",
  easProjectId: (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ??
    (Constants.easConfig?.projectId as string | undefined),
  appVersion: Constants.expoConfig?.version ?? "1.0.0",
};

export const isConfigured = Boolean(url && anonKey && !url.includes("<project-ref>"));

if (env.appVariant === "production" && url.startsWith("http://")) {
  // Production builds must talk to the API over HTTPS only.
  throw new Error("Production build misconfigured: EXPO_PUBLIC_SUPABASE_URL must use https://");
}
