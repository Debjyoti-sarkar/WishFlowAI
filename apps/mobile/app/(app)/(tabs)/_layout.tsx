import { Tabs } from "expo-router/js-tabs";
import { BottomNavigation } from "@/components";
import { useDashboard } from "@/hooks/queries";

export default function TabsLayout() {
  const { data } = useDashboard();
  return (
    <Tabs tabBar={(props) => <BottomNavigation {...props} />} screenOptions={{ headerShown: false, lazy: true }} backBehavior="history">
      <Tabs.Screen name="home" options={{ title: "Home" }} />
      <Tabs.Screen name="contacts" options={{ title: "Contacts" }} />
      <Tabs.Screen name="calendar" options={{ title: "Calendar" }} />
      <Tabs.Screen name="messages" options={{ title: "Messages", tabBarBadge: data?.pending_approval || undefined }} />
      <Tabs.Screen name="more" options={{ title: "More" }} />
    </Tabs>
  );
}
