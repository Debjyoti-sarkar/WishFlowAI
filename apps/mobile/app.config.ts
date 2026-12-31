import type { ExpoConfig } from "expo/config";

// APP_VARIANT: development | preview | production (set per EAS build profile in eas.json)
const variant = process.env.APP_VARIANT ?? "development";
const isProd = variant === "production";

const config: ExpoConfig = {
  name: variant === "development" ? "WishFlow AI (Dev)" : "WishFlow AI",
  slug: "wishflow-ai",
  scheme: "wishflowai",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  runtimeVersion: { policy: "appVersion" },
  android: {
    package: variant === "development" ? "com.wishflowai.app.dev" : "com.wishflowai.app",
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundColor: "#FFFFFF",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    softwareKeyboardLayoutMode: "resize",
    predictiveBackGestureEnabled: false,
    // Only what the app needs. POST_NOTIFICATIONS is added by expo-notifications;
    // calendar permissions are requested only when the user turns on calendar sync.
    permissions: ["android.permission.READ_CALENDAR", "android.permission.WRITE_CALENDAR"],
    blockedPermissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.CAMERA",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
      // Added by libraries but unused by WishFlow: no biometric unlock, no launcher badge counts,
      // no install-referrer attribution, no Wi-Fi details. (RECEIVE_BOOT_COMPLETED is kept: on-device reminders
      // must be re-registered after a reboot.)
      "android.permission.USE_BIOMETRIC",
      "android.permission.USE_FINGERPRINT",
      "android.permission.ACCESS_WIFI_STATE",
      "com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE",
      "com.sec.android.provider.badge.permission.READ",
      "com.sec.android.provider.badge.permission.WRITE",
      "com.htc.launcher.permission.READ_SETTINGS",
      "com.htc.launcher.permission.UPDATE_SHORTCUT",
      "com.sonyericsson.home.permission.BROADCAST_BADGE",
      "com.sonymobile.home.permission.PROVIDER_INSERT_BADGE",
      "com.anddoes.launcher.permission.UPDATE_COUNT",
      "com.majeur.launcher.permission.UPDATE_BADGE",
      "com.huawei.android.launcher.permission.CHANGE_BADGE",
      "com.huawei.android.launcher.permission.READ_SETTINGS",
      "com.huawei.android.launcher.permission.WRITE_SETTINGS",
      "android.permission.READ_APP_BADGE",
      "com.oppo.launcher.permission.READ_SETTINGS",
      "com.oppo.launcher.permission.WRITE_SETTINGS",
      "me.everything.badger.permission.BADGE_COUNT_READ",
      "me.everything.badger.permission.BADGE_COUNT_WRITE",
    ],
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? undefined,
  },
  ios: { bundleIdentifier: "com.wishflowai.app", supportsTablet: true },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-sqlite",
    "expo-localization",
    "expo-web-browser",
    "expo-font",
    "expo-sharing",
    [
      "expo-splash-screen",
      { image: "./assets/splash-icon.png", imageWidth: 240, resizeMode: "contain", backgroundColor: "#FFFFFF",
        dark: { image: "./assets/splash-icon.png", backgroundColor: "#FFFFFF" } },
    ],
    [
      "expo-notifications",
      { icon: "./assets/notification-icon.png", color: "#7C3AED", defaultChannel: "default" },
    ],
    [
      "expo-calendar",
      { calendarPermission: "WishFlow AI adds your contacts' birthdays to your calendar when you turn on calendar sync." },
    ],
    [
      "expo-image-picker",
      { photosPermission: "WishFlow AI lets you choose a profile photo.", cameraPermission: false, microphonePermission: false },
    ],
    [
      "expo-build-properties",
      // Cleartext HTTP only for non-production builds that point at a local http:// backend.
      { android: { usesCleartextTraffic: !isProd && (process.env.EXPO_PUBLIC_SUPABASE_URL ?? "").startsWith("http://"), minSdkVersion: 24 } },
    ],
    "./plugins/withReleaseSigning",
  ],
  experiments: { typedRoutes: true },
  extra: {
    appVariant: variant,
    eas: process.env.EAS_PROJECT_ID ? { projectId: process.env.EAS_PROJECT_ID } : undefined,
  },
};

export default config;
