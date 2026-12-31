import React, { useMemo, useRef, useState } from "react";
import { Dimensions, FlatList, Image, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Localization from "expo-localization";
import { LANGUAGES, TIMEZONES } from "@wishflow/shared";
import { AppButton, SelectField, T } from "@/components";
import { requestPermission } from "@/lib/notifications";
import { usePrefsStore } from "@/stores/prefs-store";
import { useTheme } from "@/theme";

const { width } = Dimensions.get("window");
const STEPS = ["welcome", "features", "notifications", "preferences"] as const;

export default function Onboarding() {
  const { colors } = useTheme();
  const setPrefs = usePrefsStore((s) => s.set);
  const deviceTz = Localization.getCalendars()[0]?.timeZone ?? "UTC";
  const deviceLang = Localization.getLocales()[0]?.languageCode ?? "en";
  const [tz, setTz] = useState<string>(deviceTz);
  const [lang, setLang] = useState<string>(LANGUAGES.some((l) => l.code === deviceLang) ? deviceLang : "en");
  const [notif, setNotif] = useState<"idle" | "granted" | "denied">("idle");
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const tzOptions = useMemo(() => [...new Set([deviceTz, ...TIMEZONES])].map((z) => ({ id: z, label: z.replace(/_/g, " ") })), [deviceTz]);

  const go = (i: number) => { setIndex(i); list.current?.scrollToIndex({ index: i, animated: true }); };
  const finish = () => setPrefs({ onboardingDone: true, timezone: tz, language: lang });

  const page = (step: (typeof STEPS)[number]) => {
    switch (step) {
      case "welcome":
        return (
          <View style={styles.page}>
            <Image source={require("../assets/splash-icon.png")} style={{ width: 230, height: 230 }} resizeMode="contain" accessibilityLabel="WishFlow AI logo" />
            <T variant="display" style={styles.center}>Never miss a birthday again</T>
            <T variant="body" color="textMuted" style={[styles.center, { marginTop: 10 }]}>
              WishFlow AI remembers the dates, writes heartfelt personal wishes with AI, and sends them right on time.
            </T>
          </View>
        );
      case "features":
        return (
          <View style={styles.page}>
            <T variant="h1" style={styles.center}>How it works</T>
            {[
              ["people", "Add the people you care about", "Birthdays, interests and shared memories — or import a CSV."],
              ["sparkles", "AI writes the wish", "Personal messages in their language and your tone. You edit and approve."],
              ["paper-plane", "Delivered on time", "Our servers send by email, SMS or WhatsApp — even if your phone is off."],
            ].map(([icon, title, body]) => (
              <View key={title} style={[styles.feature, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.featureIcon, { backgroundColor: colors.surfaceAlt }]}><Ionicons name={icon as any} size={22} color={colors.primary} /></View>
                <View style={{ flex: 1 }}><T variant="bodyStrong">{title}</T><T variant="small">{body}</T></View>
              </View>
            ))}
          </View>
        );
      case "notifications":
        return (
          <View style={styles.page}>
            <View style={[styles.bigIcon, { backgroundColor: colors.surfaceAlt }]}><Ionicons name="notifications" size={44} color={colors.primary} /></View>
            <T variant="h1" style={styles.center}>Stay in the loop</T>
            <T variant="body" color="textMuted" style={[styles.center, { marginTop: 10 }]}>
              We'll notify you the day before and on each birthday, when an automated wish needs your approval, and if a message
              fails to send. You can fine-tune or turn these off anytime in Settings.
            </T>
            <View style={{ height: 24 }} />
            {notif === "idle" ? (
              <AppButton title="Turn on reminders" icon="notifications-outline" onPress={async () => setNotif((await requestPermission()) === "granted" ? "granted" : "denied")} />
            ) : (
              <T variant="bodyStrong" style={{ color: notif === "granted" ? colors.success : colors.warning, textAlign: "center" }}>
                {notif === "granted" ? "✓ Reminders are on" : "Notifications are off. You can enable them later in Settings."}
              </T>
            )}
          </View>
        );
      case "preferences":
        return (
          <View style={[styles.page, { alignItems: "stretch" }]}>
            <T variant="h1" style={styles.center}>A couple of preferences</T>
            <T variant="body" color="textMuted" style={[styles.center, { marginBottom: 20, marginTop: 8 }]}>
              Your time zone decides when "today" starts for reminders. Language is the default for AI-written wishes.
            </T>
            <SelectField label="Your time zone" value={tz} onChange={(v) => setTz(v as string)} options={tzOptions} searchable />
            <SelectField label="Preferred wish language" value={lang} onChange={(v) => setLang(v as string)}
              options={LANGUAGES.map((l) => ({ id: l.code, label: l.label }))} searchable />
          </View>
        );
    }
  };

  const last = index === STEPS.length - 1;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "bottom"]}>
      <FlatList
        ref={list} data={STEPS} horizontal pagingEnabled scrollEnabled={false} showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s} renderItem={({ item }) => <View style={{ width }}>{page(item)}</View>}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
      />
      <View style={styles.footer}>
        <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => <View key={s} style={[styles.dot, { backgroundColor: i === index ? colors.primary : colors.border, width: i === index ? 22 : 8 }]} />)}
        </View>
        <AppButton title={last ? "Get started" : "Continue"} onPress={() => (last ? finish() : go(index + 1))} icon={last ? "rocket-outline" : undefined} />
        {index > 0 && <AppButton title="Back" variant="ghost" onPress={() => go(index - 1)} style={{ marginTop: 6 }} />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 24, alignItems: "center", justifyContent: "center" },
  center: { textAlign: "center" },
  feature: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 16, borderWidth: 1, marginTop: 14, alignSelf: "stretch" },
  featureIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  bigIcon: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  footer: { padding: 20 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginBottom: 18 },
  dot: { height: 8, borderRadius: 4 },
});
