import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { tabItems } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function AppTabsWebLayout() {
  const colors = useThemeColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: {
          height: 74,
          paddingTop: 7,
          borderTopColor: colors.border,
          backgroundColor: colors.card,
        },
        tabBarLabelStyle: { fontWeight: "600" },
      }}
    >
      {tabItems.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => (
              <SymbolView name={{ web: tab.web }} size={size} tintColor={color} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}