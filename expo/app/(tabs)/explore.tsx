import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Backdrop, Chip, EmptyCard, Field, Gated, Glass, Headline, ListingCard, LoadFailed, RiseIn, Row, SkeletonRows, useTabBottom, type Listing } from "@/components/rifi/ui";
import { useAccount } from "@/lib/account";
import { listListings } from "@/lib/api.gen";
import { useLoad } from "@/lib/use-load";
import { useThemeColors } from "@/lib/theme";

type Kind = "all" | "ride" | "group" | "request";
const KINDS: { label: string; value: Kind }[] = [
  { label: "All", value: "all" },
  { label: "Rides", value: "ride" },
  { label: "Auto & cab groups", value: "group" },
  { label: "Requests", value: "request" },
];

export default function Explore() {
  const params = useLocalSearchParams<{ kind?: string; q?: string }>();
  const insets = useSafeAreaInsets();
  const tabBottom = useTabBottom();
  const c = useThemeColors();
  const { verified } = useAccount();
  const [kind, setKind] = useState<Kind>("all");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [extra, setExtra] = useState<{ key: string; items: Listing[]; hasMore: boolean } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // A shortcut from Home or Transit arrives as a filter.
  useEffect(() => {
    if (params.kind === "ride" || params.kind === "group" || params.kind === "request") setKind(params.kind);
    if (typeof params.q === "string") {
      setText(params.q);
      setQuery(params.q);
    }
  }, [params.kind, params.q]);

  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 400);
    return () => clearTimeout(t);
  }, [text]);

  const key = `${kind}|${query}`;
  const filter = { ...(kind !== "all" ? { kind } : {}), ...(query ? { q: query } : {}) };
  const first = useLoad(() => listListings(filter), verified, key);
  const more = extra?.key === key ? extra : null;
  const seen = new Set<string>();
  const items = [...(first.data?.listings ?? []), ...(more?.items ?? [])].filter((l) => (seen.has(l.id) ? false : (seen.add(l.id), true)));
  const hasMore = more ? more.hasMore : Boolean(first.data?.hasMore);

  const loadMore = async () => {
    if (!hasMore || loadingMore || !first.data) return;
    setLoadingMore(true);
    try {
      const next = await listListings({ ...filter, offset: items.length });
      setExtra({ key, items: [...(more?.items ?? []), ...next.listings], hasMore: next.hasMore && next.listings.length > 0 });
    } catch {
      // The footer's spinner stops; scrolling again retries.
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <Backdrop />
        <FlatList
          data={verified ? items : []}
          keyExtractor={(l) => l.id}
          renderItem={({ item, index }) => <ListingCard listing={item} index={index} />}
          ItemSeparatorComponent={() => <View className="h-[12px]" />}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: tabBottom, ...(Platform.OS === "web" ? { width: "100%", maxWidth: 520, alignSelf: "center" } : null) }}
          onEndReached={() => void loadMore()}
          onEndReachedThreshold={0.4}
          refreshing={false}
          onRefresh={() => {
            setExtra(null);
            void first.reload();
          }}
          ListHeaderComponent={
            <View className="mb-item gap-item">
              <Headline detail="Rides, shared auto and cab groups, and requests from verified students.">Explore</Headline>
              <RiseIn index={0}>
                <Field label="Search a place" placeholder="Kompally, Medchal, Secunderabad…" value={text} onChangeText={setText} returnKeyType="search" autoCorrect={false} />
              </RiseIn>
              <RiseIn index={1}>
                <View className="flex-row flex-wrap gap-stack">
                  {KINDS.map((k) => (
                    <Chip key={k.value} label={k.label} selected={kind === k.value} onPress={() => setKind(k.value)} />
                  ))}
                </View>
              </RiseIn>
              <RiseIn index={2}>
                <Glass>
                  <Row icon="tram" title="Transit connections" detail="Bus, rail and metro stops near campus" onPress={() => router.push("/transit")} />
                </Glass>
              </RiseIn>
            </View>
          }
          ListEmptyComponent={
            <Gated verified reason="Sign in to see journeys shared by CMR College students.">
              {first.failed ? (
                <LoadFailed what="Journeys" onRetry={() => void first.reload()} />
              ) : first.loading || !first.data ? (
                <SkeletonRows count={4} />
              ) : (
                <RiseIn index={1}>
                  <EmptyCard
                    icon="magnifyingglass"
                    title={query ? "No journeys match that place" : "No open journeys right now"}
                    detail="Post a ride request and students going your way can offer you a seat."
                    action={{ label: "Create a journey", onPress: () => router.push("/(tabs)/create") }}
                  />
                </RiseIn>
              )}
            </Gated>
          }
          ListFooterComponent={loadingMore ? <ActivityIndicator color={c.primary} style={{ marginTop: 16 }} /> : undefined}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
