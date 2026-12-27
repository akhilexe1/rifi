import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { LineChart, Sparkline } from "@/components/rifi/charts";
import { EmptyCard, Glass, Icon, ListingCard, LoadFailed, Row, Screen, SectionTitle, SignInCard, SkeletonRows, VerifyCard } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useAccount } from "@/lib/account";
import { getHome } from "@/lib/api.gen";
import { shortDay } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useThemeColors } from "@/lib/theme";

function Stat({ value, label, onPress }: { value: number; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${value} ${label}`} onPress={onPress} className="min-h-[44px] w-[48%] active:opacity-80">
      <Glass>
        <View className="flex-row items-center justify-between p-inset">
          <View className="flex-1">
            <Text className="text-[30px] font-extrabold tracking-[-0.6px] text-foreground">{value}</Text>
            <View className="flex-row items-center gap-stack">
              <View className="h-[8px] w-[8px] rounded-full bg-primary" />
              <Text numberOfLines={1} className="flex-1 text-[13px] font-semibold text-muted-foreground">
                {label}
              </Text>
            </View>
          </View>
          <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-primary/15">
            <Icon name="arrow.right" size={16} />
          </View>
        </View>
      </Glass>
    </Pressable>
  );
}

export default function Home() {
  const c = useThemeColors();
  const account = useAccount();
  const home = useLoad(getHome, account.signedIn);
  const data = home.data;
  const totals = data?.departures.map((d) => d.total) ?? [];
  const week = totals.reduce((sum, n) => sum + n, 0);
  const explore = (kind: string) => router.push({ pathname: "/(tabs)/explore", params: { kind } });

  return (
    <Screen tab refreshing={false} onRefresh={() => void home.reload()}>
      <View className="mb-item min-h-[48px] flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-[13px] font-semibold text-muted-foreground">CMR College · Kandlakoya</Text>
          <Text accessibilityRole="header" numberOfLines={1} className="text-[28px] font-extrabold tracking-[-0.6px] text-foreground">
            {account.me ? `Hi, ${account.me.displayName.split(" ")[0]}` : "Rifi"}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={data && data.unreadNotifications > 0 ? `Notifications, ${data.unreadNotifications} unread` : "Notifications"}
          onPress={() => router.push(account.signedIn ? "/notifications" : "/sign-in")}
          className="h-[48px] w-[48px] items-center justify-center rounded-full bg-card/70 active:opacity-70"
        >
          <Icon name={data && data.unreadNotifications > 0 ? "bell.badge" : "bell"} size={22} />
        </Pressable>
      </View>

      <View className="overflow-hidden rounded-card">
        <Image
          source={require("@/assets/rifi-campus-rides.jpg")}
          style={{ width: "100%", height: 250 }}
          contentFit="cover"
          accessibilityLabel="Three students with a scooty and a bicycle outside the campus"
        />
        <LinearGradient colors={["transparent", c.primary]} locations={[0.25, 1]} style={StyleSheet.absoluteFill} />
        <View className="absolute bottom-0 left-0 right-0 gap-item p-inset">
          <Text className="text-[30px] font-extrabold leading-[34px] tracking-[-0.6px] text-primary-foreground">Your ride. Your route.{"\n"}Our journey.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(tabs)/explore")}
            className="min-h-[46px] flex-row items-center gap-stack self-start rounded-full bg-card px-margin active:opacity-80"
          >
            <Text className="text-[16px] font-bold text-primary">Find a journey</Text>
            <Icon name="arrow.right" size={16} />
          </Pressable>
        </View>
      </View>

      {!account.signedIn && !account.loading ? (
        <View className="mt-group">
          <SignInCard reason="Sign in to see rides, auto and cab groups, and ride requests from CMR College students." />
        </View>
      ) : home.failed ? (
        <View className="mt-group">
          <LoadFailed what="Today's journeys" onRetry={() => void home.reload()} />
        </View>
      ) : !data ? (
        <View className="mt-group">
          <SkeletonRows count={4} />
        </View>
      ) : (
        <>
          {account.me && !account.verified ? (
            <View className="mt-group">
              <VerifyCard />
            </View>
          ) : null}
          <View className="mt-group flex-row flex-wrap justify-between gap-y-item">
            <Stat value={data.openRides} label="Rides open" onPress={() => explore("ride")} />
            <Stat value={data.openGroups} label="Groups forming" onPress={() => explore("group")} />
            <Stat value={data.openRequests} label="Ride requests" onPress={() => explore("request")} />
            <Stat value={data.unreadNotifications} label="Unread updates" onPress={() => router.push("/notifications")} />
          </View>

          <View className="mt-group">
            <Glass>
              <View className="gap-item p-inset">
                <View className="flex-row items-end justify-between">
                  <View className="flex-1">
                    <Text className="text-[13px] font-semibold text-muted-foreground">Departures, next 7 days</Text>
                    <Text className="text-[30px] font-extrabold tracking-[-0.6px] text-foreground">{week}</Text>
                  </View>
                  <Sparkline values={totals} />
                </View>
                <LineChart
                  values={totals}
                  labels={data.departures.map((d) => shortDay(d.day))}
                  summary={`${week} journeys are planned to leave over the next 7 days`}
                />
              </View>
            </Glass>
          </View>

          <SectionTitle action={{ label: "All journeys", onPress: () => router.push("/(tabs)/journeys") }}>Your next journeys</SectionTitle>
          {data.upcoming.length === 0 ? (
            <EmptyCard
              icon="calendar"
              title="Nothing planned yet"
              detail="Rides you offer, groups you join and requests you post will show here."
              action={{ label: "Create a journey", onPress: () => router.push("/(tabs)/create") }}
            />
          ) : (
            <View className="gap-item">
              {data.upcoming.map((l) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </View>
          )}
        </>
      )}

      <SectionTitle>Getting to the bus, train or metro</SectionTitle>
      <Glass>
        <Row icon="tram" title="Transit connections" detail="Stops near campus and students heading there. Not live arrivals." onPress={() => router.push("/transit")} />
      </Glass>
    </Screen>
  );
}
