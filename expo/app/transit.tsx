import { router } from "expo-router";
import { View } from "react-native";

import { Divider, Glass, LoadFailed, Notice, Pill, Row, Screen, SectionTitle, SkeletonRows } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { listTransit } from "@/lib/api.gen";
import { reviewedLabel } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

const MODE = { campus: "Campus", bus: "Bus", rail: "Rail", metro: "Metro", __unknown__: "Other" } as const;

export default function Transit() {
  const load = useLoad(listTransit, true);
  const data = load.data;
  return (
    <Screen refreshing={false} onRefresh={() => void load.reload()}>
      <View className="gap-item">
        <Notice icon="exclamationmark.triangle">This is a fixed reference list, not live arrivals. Check timings with the operator before you travel.</Notice>
        {load.failed ? (
          <LoadFailed what="Transit connections" onRetry={() => void load.reload()} />
        ) : !data ? (
          <SkeletonRows count={5} />
        ) : (
          <>
            <SectionTitle>Stops near campus</SectionTitle>
            <Glass>
              {data.stops.map((s, i) => (
                <View key={s.id}>
                  {i > 0 ? <Divider /> : null}
                  <Row
                    icon={s.stopType === "bus" ? "bus" : s.stopType === "campus" ? "graduationcap" : "tram"}
                    title={s.name}
                    detail={`${MODE[s.stopType]} · ${s.area}${s.transferNote ? ` · ${s.transferNote}` : ""}\nSource: ${s.source}, ${reviewedLabel(s.dataUpdatedAt)}`}
                    onPress={() => router.push({ pathname: "/(tabs)/explore", params: { q: s.name } })}
                  />
                </View>
              ))}
            </Glass>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">Tap a stop to see students travelling to or from it.</Text>

            <SectionTitle>Routes</SectionTitle>
            {data.routes.map((r) => (
              <Glass key={r.id}>
                <View className="gap-item p-inset">
                  <View className="flex-row items-center gap-stack">
                    <Pill strong>{MODE[r.mode]}</Pill>
                    <Text className="flex-1 text-[17px] font-semibold text-foreground">{r.name}</Text>
                  </View>
                  <Text className="text-[15px] leading-[21px] text-foreground">{r.description}</Text>
                  <Text className="text-[15px] leading-[21px] text-muted-foreground">{r.stopNames.join("  →  ")}</Text>
                  <Text className="text-[13px] text-muted-foreground">
                    Source: {r.source}, {reviewedLabel(r.dataUpdatedAt)}
                  </Text>
                </View>
              </Glass>
            ))}
          </>
        )}
      </View>
    </Screen>
  );
}
