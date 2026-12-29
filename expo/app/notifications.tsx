import { router } from "expo-router";
import { useEffect } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Backdrop, EmptyCard, Gated, Glass, Icon, LoadFailed, SkeletonRows } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useAccount } from "@/lib/account";
import { listNotifications, markNotificationsRead } from "@/lib/api.gen";
import { departLabel } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

export default function Notifications() {
  const insets = useSafeAreaInsets();
  const { signedIn } = useAccount();
  const load = useLoad(listNotifications, signedIn);
  const unread = load.data?.notifications.some((n) => !n.read) ?? false;

  // Seeing the list is reading it; the rows keep their unread dot until the screen is opened again.
  useEffect(() => {
    if (unread) void markNotificationsRead().catch(() => undefined);
  }, [unread]);

  return (
    <View className="flex-1 bg-background">
      <Backdrop />
      <FlatList
        data={signedIn ? (load.data?.notifications ?? []) : []}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 24 }}
        ItemSeparatorComponent={() => <View className="h-[12px]" />}
        refreshing={false}
        onRefresh={() => void load.reload()}
        renderItem={({ item }) => {
          const listingId = item.listingId;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.read ? "" : "Unread. "}${item.title}. ${item.body}`}
              disabled={!listingId}
              onPress={() => listingId && router.push({ pathname: "/listing/[id]", params: { id: listingId } })}
              className="active:opacity-80"
            >
              <Glass>
                <View className="flex-row gap-item p-inset">
                  <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-primary/10">
                    <Icon name={item.read ? "bell" : "bell.badge"} size={20} />
                  </View>
                  <View className="flex-1 gap-inline">
                    <Text className="text-[17px] font-semibold text-foreground">{item.title}</Text>
                    <Text className="text-[15px] leading-[21px] text-foreground">{item.body}</Text>
                    <Text className="text-[13px] text-muted-foreground">{departLabel(item.createdAt)}</Text>
                  </View>
                  {listingId ? <Icon name="chevron.right" size={16} tone="muted" /> : null}
                </View>
              </Glass>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <Gated reason="Sign in to see updates about your journeys.">
            {load.failed ? (
              <LoadFailed what="Notifications" onRetry={() => void load.reload()} />
            ) : !load.data ? (
              <SkeletonRows />
            ) : (
              <EmptyCard icon="bell" title="No updates yet" detail="You will hear here when someone asks to join, or when an organiser answers your request." action={{ label: "Explore journeys", onPress: () => router.push("/(tabs)/explore") }} />
            )}
          </Gated>
        }
      />
    </View>
  );
}
