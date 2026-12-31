// Entry route: sends people to the right place for their state (onboarding → auth → home).
import { Redirect } from "expo-router";
import { useAuthStore } from "@/stores/auth-store";
import { usePrefsStore } from "@/stores/prefs-store";

export default function Index() {
  const session = useAuthStore((s) => s.session);
  const onboardingDone = usePrefsStore((s) => s.onboardingDone);
  if (session) return <Redirect href="/home" />;
  return <Redirect href={onboardingDone ? "/sign-in" : "/onboarding"} />;
}
