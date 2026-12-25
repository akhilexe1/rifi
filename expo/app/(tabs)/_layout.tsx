import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { tabItems } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function AppTabsLayout() {
  const tabs = usePlatformTabsOptions();
  const colors = useThemeColors();

  return (
    <NativeTabs {...tabs} tintColor={colors.primary} indicatorColor={colors.secondary} labelVisibilityMode="labeled">
      {tabItems.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}