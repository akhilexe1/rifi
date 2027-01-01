import { router } from "expo-router";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { LineChart, Sparkline } from "@/components/rifi/charts";
import { EmptyCard, Glass, Icon, ListingCard, LoadFailed, PressScale, RiseIn, Row, Screen, SectionTitle, SignInCard, SkeletonRows, VerifyCard } from "@/components/rifi/ui";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Text } from "@/components/ui/Text";
import { useAccount } from "@/lib/account";
import { getHome } from "@/lib/api.gen";
import { shortDay } from "@/lib/format";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

function Stat({ value, label, index, onPress }: { value: number; label: string; index: number; onPress: () => void }) {
  return (
    <RiseIn index={index} className="w-[48%]">
      <PressScale accessibilityRole="button" accessibilityLabel={`${value} ${label}`} onPress={onPress} scaleTo={0.95} className="min-h-[44px] active:opacity-85">
        <Glass>
          <View className="flex-row items-center justify-between p-inset">
            <View className="flex-1">
              <RollingNumber value={value} size={30} weight="black" accessibilityLabel={`${value}`} />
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
      </PressScale>
    </RiseIn>
  );
}

function SparkleDot({ color, size = 10 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        d="M12 1C12.8 7.5 16.5 11.2 23 12C16.5 12.8 12.8 16.5 12 23C11.2 16.5 7.5 12.8 1 12C7.5 11.2 11.2 7.5 12 1Z"
        fill={color}
      />
    </Svg>
  );
}

/** Compact brand wordmark: bold "Rifi." with four-point sparkle dots on both "i" letters. */
function RifiWordmark({ color }: { color: string }) {
  return (
    <View accessibilityRole="header" accessibilityLabel="Rifi" className="flex-row items-end">
      <Text allowFontScaling={false} style={{ fontSize: 34, lineHeight: 38, fontWeight: "900", color, letterSpacing: -1 }}>
        R
      </Text>
      <View style={{ position: "relative", alignItems: "center", justifyContent: "flex-end" }}>
        <View style={{ position: "absolute", top: 2, zIndex: 2 }}>
          <SparkleDot color={color} size={9} />
        </View>
        <Text allowFontScaling={false} style={{ fontSize: 34, lineHeight: 38, fontWeight: "900", color, letterSpacing: -1 }}>
          ı
        </Text>
      </View>
      <Text allowFontScaling={false} style={{ fontSize: 34, lineHeight: 38, fontWeight: "900", color, letterSpacing: -1 }}>
        f
      </Text>
      <View style={{ position: "relative", alignItems: "center", justifyContent: "flex-end" }}>
        <View style={{ position: "absolute", top: 2, zIndex: 2 }}>
          <SparkleDot color={color} size={9} />
        </View>
        <Text allowFontScaling={false} style={{ fontSize: 34, lineHeight: 38, fontWeight: "900", color, letterSpacing: -1 }}>
          ı
        </Text>
      </View>
      <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: color, marginLeft: 1.5, marginBottom: 7 }} />
    </View>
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
      <RiseIn index={0}>
        <View className="mb-item min-h-[48px] flex-row items-center justify-between">
          <View className="flex-1 gap-[2px]">
            <RifiWordmark color={c.foreground} />
            {account.me ? (
              <Text numberOfLines={1} className="text-[14px] font-semibold text-muted-foreground">
                Hi, {account.me.displayName.split(" ")[0]}
              </Text>
            ) : null}
          </View>
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={data && data.unreadNotifications > 0 ? `Notifications, ${data.unreadNotifications} unread` : "Notifications"}
            onPress={() => router.push(account.signedIn ? "/notifications" : "/sign-in")}
            scaleTo={0.92}
            className="h-[48px] w-[48px] items-center justify-center rounded-full bg-card/70 active:opacity-70"
          >
            <Icon name={data && data.unreadNotifications > 0 ? "bell.badge" : "bell"} size={22} />
          </PressScale>
        </View>
      </RiseIn>

      <RiseIn index={1}>
        <Glass>
          <View className="gap-item p-inset">
            <Text className="text-[24px] font-extrabold leading-[29px] tracking-[-0.5px] text-foreground">
              Your ride. Your route.{"\n"}Our journey.
            </Text>
            <PressScale
              accessibilityRole="button"
              onPress={() => router.push("/(tabs)/explore")}
              scaleTo={0.95}
              className="min-h-[46px] flex-row items-center gap-stack self-start rounded-full bg-primary px-margin active:opacity-85"
            >
              <Text className="text-[16px] font-bold text-primary-foreground">Find a journey</Text>
              <Icon name="arrow.right" size={16} tone="onPrimary" />
            </PressScale>
          </View>
        </Glass>
      </RiseIn>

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
            <Stat index={2} value={data.openRides} label="Rides open" onPress={() => explore("ride")} />
            <Stat index={3} value={data.openGroups} label="Groups forming" onPress={() => explore("group")} />
            <Stat index={4} value={data.openRequests} label="Ride requests" onPress={() => explore("request")} />
            <Stat index={5} value={data.unreadNotifications} label="Unread updates" onPress={() => router.push("/notifications")} />
          </View>

          <RiseIn index={6} className="mt-group">
            <Glass>
              <View className="gap-item p-inset">
                <View className="flex-row items-end justify-between">
                  <View className="flex-1">
                    <Text className="text-[13px] font-semibold text-muted-foreground">Departures, next 7 days</Text>
                    <RollingNumber value={week} size={30} weight="black" accessibilityLabel={`${week}`} />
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
          </RiseIn>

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
              {data.upcoming.map((l, i) => (
                <ListingCard key={l.id} listing={l} index={i} />
              ))}
            </View>
          )}
        </>
      )}

      <SectionTitle>Getting to the bus, train or metro</SectionTitle>
      <RiseIn index={7}>
        <Glass>
          <Row icon="tram" title="Transit connections" detail="Stops near campus and students heading there. Not live arrivals." onPress={() => router.push("/transit")} />
        </Glass>
      </RiseIn>
    </Screen>
  );
}
