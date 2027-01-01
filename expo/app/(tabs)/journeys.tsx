import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "@/components/native";
import { Backdrop, EmptyCard, Gated, Headline, ListingCard, LoadFailed, RiseIn, SkeletonRows, useTabBottom } from "@/components/rifi/ui";
import { useAccount } from "@/lib/account";
import { listMyJourneys } from "@/lib/api.gen";
import { useLoad } from "@/lib/use-load";

export default function Journeys() {
  const insets = useSafeAreaInsets();
  const tabBottom = useTabBottom();
  const { signedIn } = useAccount();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const load = useLoad(listMyJourneys, signedIn);
  const now = Date.now();
  const all = load.data?.journeys ?? [];
  const isPast = (j: (typeof all)[number]) => j.listing.status === "completed" || j.listing.status === "cancelled" || Date.parse(j.listing.departAt) < now - 6 * 3600_000;
  const shown = all.filter((j) => (tab === "past" ? isPast(j) : !isPast(j)));

  return (
    <View className="flex-1 bg-background">
      <Backdrop />
      <FlatList
        data={signedIn ? shown : []}
        keyExtractor={(j) => j.listing.id}
        renderItem={({ item, index }) => (
          <ListingCard listing={item.listing} index={index} {...(item.pendingRequests > 0 ? { badge: `${item.pendingRequests} waiting for your answer` } : {})} />
        )}
        ItemSeparatorComponent={() => <View className="h-[12px]" />}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: tabBottom, ...(Platform.OS === "web" ? { width: "100%", maxWidth: 520, alignSelf: "center" } : null) }}
        refreshing={false}
        onRefresh={() => void load.reload()}
        ListHeaderComponent={
          <View className="mb-item gap-item">
            <Headline detail="Journeys you posted and the ones you asked to join.">Journeys</Headline>
            <RiseIn index={0}>
              <SegmentedControl
                options={[
                  { label: "Upcoming", value: "upcoming" },
                  { label: "Past", value: "past" },
                ]}
                value={tab}
                onChange={setTab}
              />
            </RiseIn>
          </View>
        }
        ListEmptyComponent={
          <Gated reason="Sign in to see the journeys you posted or asked to join.">
            {load.failed ? (
              <LoadFailed what="Your journeys" onRetry={() => void load.reload()} />
            ) : load.loading || !load.data ? (
              <SkeletonRows />
            ) : tab === "upcoming" ? (
              <RiseIn key="upcoming" index={1}>
                <EmptyCard icon="calendar" title="No upcoming journeys" detail="Find a ride going your way, or post your own." action={{ label: "Explore journeys", onPress: () => router.push("/(tabs)/explore") }} />
              </RiseIn>
            ) : (
              <RiseIn key="past" index={1}>
                <EmptyCard icon="clock" title="No past journeys yet" detail="Completed and cancelled journeys are kept here." />
              </RiseIn>
            )}
          </Gated>
        }
      />
    </View>
  );
}
