import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState, type ReactNode } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { canRequestSeats } from "@/lib/ride-rules";
import { exampleTransitStops, getExampleTrips, transitFreshness, type ExampleTrip } from "@/lib/rifi-data";
import { useSampleState } from "@/lib/sample-state";
import { symbolProps } from "@/lib/symbols";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";

type ScreenProps = { children: ReactNode; keyboard?: boolean; contentClassName?: string };

function Page({ children, keyboard = false, contentClassName = "" }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const top = Platform.OS === "ios" ? 16 : insets.top + 16;
  const bottom = Platform.OS === "web" ? insets.bottom + 104 : 28;
  const scroll = (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: top, paddingBottom: bottom }}
      keyboardShouldPersistTaps="handled"
    >
      <View className={contentClassName}>{children}</View>
    </ScrollView>
  );
  if (!keyboard) return scroll;
  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {scroll}
    </KeyboardAvoidingView>
  );
}

function GlassPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  const colors = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  return (
    <View
      className={`overflow-hidden rounded-card border border-primary/15 bg-card/65 ${className}`}
      style={{
        shadowColor: colors.primary,
        shadowOpacity: dark ? 0.04 : 0.1,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 7 },
        elevation: 3,
      }}
    >
      <BlurView tint={dark ? "dark" : "light"} intensity={45} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" className="absolute inset-0 bg-card/60" />
      <View className="relative">{children}</View>
    </View>
  );
}

function Icon({ name, size = 20 }: { name: Parameters<typeof symbolProps>[0]; size?: number }) {
  const colors = useThemeColors();
  return <SymbolView {...symbolProps(name)} size={size} tintColor={colors.primary} />;
}

function PageHeading({ eyebrow, title, detail }: { eyebrow: string; title: string; detail?: string }) {
  return (
    <View className="mb-5">
      <Text className="mb-1 text-[12px] font-semibold tracking-[1.4px] text-muted-foreground">{eyebrow.toUpperCase()}</Text>
      <Text className="text-[27px] font-bold leading-[33px] text-foreground">{title}</Text>
      {detail ? <Text className="mt-1 text-[15px] leading-5 text-muted-foreground">{detail}</Text> : null}
    </View>
  );
}

function TripCard({ trip, onRequest }: { trip: ExampleTrip; onRequest: () => void }) {
  const hasSeat = canRequestSeats(trip.seatsOpen, 1);
  const when = `Leaves in ${trip.minutesFromNow} min`;
  return (
    <GlassPanel className="mb-3">
      <View className="p-4">
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-secondary">
              <Text className="text-[14px] font-bold text-primary">{trip.initials}</Text>
            </View>
            <View>
              <Text className="text-[15px] font-semibold text-foreground">{trip.riderName}</Text>
              <Text className="text-[13px] text-muted-foreground">{trip.kind} · {trip.mode}</Text>
            </View>
          </View>
          <Text className="text-[13px] font-semibold text-primary">{when}</Text>
        </View>
        <View className="mb-3 ml-[5px] border-l-2 border-primary/30 pl-4">
          <Text className="mb-1 text-[15px] font-semibold text-foreground">{trip.origin}</Text>
          <Text className="text-[15px] font-semibold text-foreground">{trip.destination}</Text>
        </View>
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text className="text-[13px] text-muted-foreground">{trip.seatsOpen} seat{trip.seatsOpen === 1 ? "" : "s"} open</Text>
          {trip.contributionEstimate !== undefined ? (
            <Text className="text-[13px] text-muted-foreground">Est. ₹{trip.contributionEstimate} · display only</Text>
          ) : (
            <Text className="text-[13px] text-muted-foreground">No contribution listed</Text>
          )}
        </View>
        <Button
          accessibilityLabel={`Request one seat with ${trip.riderName}`}
          disabled={!hasSeat}
          onPress={onRequest}
          className="mt-3 w-full"
          variant="tinted"
        >
          {hasSeat ? "Request a seat" : "No seats available"}
        </Button>
      </View>
    </GlassPanel>
  );
}

function ExampleLabel({ onPress }: { onPress?: () => void }) {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <Text className="text-[12px] font-medium text-muted-foreground">Example trips</Text>
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear example trips" onPress={onPress} className="min-h-[44px] justify-center px-2 active:opacity-70">
          <Text className="text-[13px] font-semibold text-primary">Clear</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function EmptyExamples({ onRestore }: { onRestore: () => void }) {
  return (
    <GlassPanel>
      <View className="items-start p-5">
        <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-secondary">
          <Icon name="bicycle" size={23} />
        </View>
        <Text className="mb-1 text-[18px] font-semibold text-foreground">No example trips</Text>
        <Text className="mb-4 text-[14px] leading-5 text-muted-foreground">Nearby rides and groups will show here when students post them.</Text>
        <Button variant="tinted" onPress={onRestore}>Restore examples</Button>
      </View>
    </GlassPanel>
  );
}

function askToSignIn(message: string) {
  Alert.alert("Student account needed", `${message} Sign in and verify your CMR student status first. Nothing has been sent.`);
}

export function HomeScreen() {
  const { cleared, restore } = useSampleState();
  const trips = useMemo(() => getExampleTrips(), []);
  const nearest = cleared ? undefined : trips[0];
  const colors = useThemeColors();

  return (
    <Page>
      <View className="mb-5 flex-row items-end justify-between">
        <View className="flex-1 pr-3">
          <Text className="mb-1 text-[12px] font-semibold tracking-[1.3px] text-muted-foreground">CMR COLLEGE · KANDLAKOYA</Text>
          <Text className="text-[27px] font-bold leading-[33px] text-foreground">Where to next?</Text>
        </View>
        <Text className="mb-1 text-[19px] font-extrabold tracking-[-0.7px] text-primary">Rifi</Text>
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel="Explore rides near CMR College" onPress={() => router.push("/(tabs)/explore")} className="mb-4 active:opacity-90">
        <View className="relative h-[238px] overflow-hidden rounded-hero border border-primary/15">
          <Image source={require("../../assets/rifi-campus-rides.jpg")} contentFit="cover" style={{ width: "100%", height: "100%" }} />
          <View className="absolute bottom-3 left-3 right-3 overflow-hidden rounded-card border border-primary/15 bg-card/80">
            <BlurView tint="light" intensity={45} style={StyleSheet.absoluteFill} />
            <View className="p-3">
              <Text className="mb-1 text-[12px] font-semibold tracking-[1px] text-muted-foreground">YOUR CAMPUS, CONNECTED</Text>
              <Text className="text-[19px] font-bold text-foreground">CMR College, together.</Text>
              <Text className="mt-1 text-[13px] text-muted-foreground">Find a shared ride or plan a transit connection.</Text>
            </View>
          </View>
        </View>
      </Pressable>

      <View className="mb-6 flex-row gap-2">
        <Shortcut title="Find a ride" icon="magnifyingglass" onPress={() => router.push("/(tabs)/explore")} />
        <Shortcut title="Offer a seat" icon="plus" onPress={() => router.push("/(tabs)/create")} />
        <Shortcut title="Transit" icon="bus" onPress={() => router.push("/transit")} />
      </View>

      <View className="mb-2 flex-row items-center justify-between">
        <Text className="text-[20px] font-bold text-foreground">Around campus</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/explore")} className="min-h-[44px] justify-center px-1 active:opacity-70">
          <Text className="text-[14px] font-semibold text-primary">Explore</Text>
        </Pressable>
      </View>
      {nearest ? (
        <>
          <ExampleLabel />
          <TripCard trip={nearest} onRequest={() => askToSignIn("Your seat request is only a suggestion until the ride provider accepts it.")} />
        </>
      ) : (
        <EmptyExamples onRestore={restore} />
      )}

      <GlassPanel className="mt-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Open campus transit connections" onPress={() => router.push("/transit")} className="min-h-[72px] flex-row items-center gap-3 p-4 active:bg-secondary/50">
          <View className="h-11 w-11 items-center justify-center rounded-full bg-secondary"><Icon name="bus" size={22} /></View>
          <View className="flex-1">
            <Text className="text-[15px] font-semibold text-foreground">Campus-to-transit</Text>
            <Text className="text-[13px] text-muted-foreground">Stops and connections · sample data</Text>
          </View>
          <Icon name="chevron.right" size={18} />
        </Pressable>
      </GlassPanel>
      <View style={{ height: 10, backgroundColor: colors.background }} />
    </Page>
  );
}

function Shortcut({ title, icon, onPress }: { title: string; icon: Parameters<typeof symbolProps>[0]; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} className="min-h-[58px] flex-1 items-center justify-center gap-1 rounded-card border border-primary/10 bg-card/60 px-1 active:bg-secondary">
      <Icon name={icon} size={19} />
      <Text className="text-center text-[11px] font-semibold text-foreground">{title}</Text>
    </Pressable>
  );
}

type ExploreItem = ExampleTrip | (typeof exampleTransitStops)[number];

export function ExploreScreen() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const { cleared, restore } = useSampleState();
  const insets = useSafeAreaInsets();
  const sampleTrips = useMemo(() => (cleared ? [] : getExampleTrips()), [cleared]);
  const filtered = useMemo<ExploreItem[]>(() => {
    const needle = query.trim().toLowerCase();
    if (filter === "Transit") {
      return exampleTransitStops.filter((stop) => !needle || `${stop.name} ${stop.direction}`.toLowerCase().includes(needle));
    }
    return sampleTrips.filter((trip) => {
      const matchesMode = filter === "All" || (filter === "Private" ? trip.kind === "Private ride" : trip.kind !== "Private ride");
      return matchesMode && (!needle || `${trip.origin} ${trip.destination} ${trip.riderName} ${trip.mode}`.toLowerCase().includes(needle));
    });
  }, [filter, query, sampleTrips]);

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: Platform.OS === "ios" ? 16 : insets.top + 16, paddingBottom: Platform.OS === "web" ? insets.bottom + 104 : 28 }}
        ListHeaderComponent={
          <View>
            <PageHeading eyebrow="Find your way" title="Explore journeys" detail="Browse private rides, shared groups, and transit points." />
            <View className="mb-3 min-h-[50px] flex-row items-center gap-3 rounded-card border border-primary/10 bg-card/75 px-4">
              <Icon name="magnifyingglass" size={19} />
              <TextInput
                accessibilityLabel="Search places and ride types"
                value={query}
                onChangeText={setQuery}
                placeholder="Search a place or person"
                placeholderTextColor={useThemeColors().mutedForeground}
                className="min-h-[48px] flex-1 text-[15px] text-foreground"
                returnKeyType="search"
              />
            </View>
            <View className="mb-4 flex-row flex-wrap gap-2">
              {(["All", "Private", "Groups", "Transit"] as const).map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === value }}
                  onPress={() => setFilter(value)}
                  className={`min-h-[44px] items-center justify-center rounded-full px-4 ${filter === value ? "bg-primary" : "bg-card/75"} active:opacity-80`}
                >
                  <Text className={`text-[14px] font-semibold ${filter === value ? "text-primary-foreground" : "text-foreground"}`}>{value}</Text>
                </Pressable>
              ))}
            </View>
            {filter === "Transit" ? (
              <GlassPanel className="mb-4"><View className="p-4"><Text className="text-[13px] text-muted-foreground">{transitFreshness}</Text></View></GlassPanel>
            ) : (
              <ExampleLabel />
            )}
          </View>
        }
        renderItem={({ item }) =>
          "mode" in item ? (
            <TripCard trip={item} onRequest={() => askToSignIn("Sign in and complete student verification to send a request.")} />
          ) : (
            <TransitStopRow name={item.name} kind={item.kind} direction={item.direction} onPress={() => router.push("/transit")} />
          )
        }
        ListEmptyComponent={
          <GlassPanel>
            <View className="p-5">
              <Text className="mb-1 text-[18px] font-semibold text-foreground">No matching journeys</Text>
              <Text className="text-[14px] leading-5 text-muted-foreground">Try another place or mode. A match is always a suggestion, not a confirmed ride.</Text>
              {cleared && filter !== "Transit" ? <Button variant="tinted" className="mt-4 self-start" onPress={restore}>Restore examples</Button> : null}
            </View>
          </GlassPanel>
        }
      />
    </KeyboardAvoidingView>
  );
}

function TransitStopRow({ name, kind, direction, onPress }: { name: string; kind: string; direction: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Transit point ${name}`} onPress={onPress} className="mb-3 active:opacity-80">
      <GlassPanel>
        <View className="min-h-[78px] flex-row items-center gap-3 p-4">
          <View className="h-11 w-11 items-center justify-center rounded-full bg-secondary"><Icon name="mappin.and.ellipse" size={20} /></View>
          <View className="flex-1">
            <Text className="text-[15px] font-semibold text-foreground">{name}</Text>
            <Text className="text-[13px] text-muted-foreground">{kind} · {direction}</Text>
          </View>
          <Icon name="chevron.right" size={18} />
        </View>
      </GlassPanel>
    </Pressable>
  );
}

export function CreateScreen() {
  const [kind, setKind] = useState("Request a ride");
  const [from, setFrom] = useState("CMR College Gate");
  const [to, setTo] = useState("");
  const [passengers, setPassengers] = useState("1");
  const labels = ["Offer a ride", "Request a ride", "Auto / cab group"] as const;
  const colors = useThemeColors();

  const submit = () => {
    if (!from.trim() || !to.trim()) {
      Alert.alert("Add your route", "Enter both a starting point and destination before continuing.");
      return;
    }
    const count = Number.parseInt(passengers, 10);
    if (!Number.isInteger(count) || count < 1 || count > 6) {
      Alert.alert("Check the passenger count", "Choose between 1 and 6 passengers for this request.");
      return;
    }
    askToSignIn("Your journey has not been posted yet.");
  };

  return (
    <Page keyboard>
      <PageHeading eyebrow="Start a journey" title="Create a trip" detail="Offer a seat, request a ride, or find people for an auto or cab." />
      <View className="mb-4 flex-row flex-wrap gap-2">
        {labels.map((label) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityState={{ selected: kind === label }}
            onPress={() => setKind(label)}
            className={`min-h-[44px] justify-center rounded-full px-4 ${kind === label ? "bg-primary" : "bg-card/75"} active:opacity-80`}
          >
            <Text className={`text-[14px] font-semibold ${kind === label ? "text-primary-foreground" : "text-foreground"}`}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <GlassPanel>
        <View className="gap-3 p-4">
          <Field label="Starting point" value={from} onChangeText={setFrom} placeholder="Where from?" />
          <Field label="Destination" value={to} onChangeText={setTo} placeholder="Where to?" />
          <View className="flex-row gap-3">
            <View className="flex-1"><Field label="Travel day" value="Today" onChangeText={() => {}} editable={false} /></View>
            <View className="flex-1"><Field label="Leave around" value="4:30 PM" onChangeText={() => {}} editable={false} /></View>
          </View>
          <Field label="Passengers" value={passengers} onChangeText={setPassengers} keyboardType="number-pad" />
          {kind === "Offer a ride" ? (
            <View className="rounded-control bg-secondary/70 p-3">
              <Text className="mb-1 text-[14px] font-semibold text-foreground">Vehicle details</Text>
              <Text className="text-[13px] leading-5 text-muted-foreground">Add a verified vehicle and its legal passenger capacity before publishing.</Text>
            </View>
          ) : null}
          <View className="rounded-control bg-secondary/70 p-3">
            <Text className="text-[13px] leading-5 text-muted-foreground">A suggested match never confirms a ride. A private ride is confirmed only when its provider accepts.</Text>
          </View>
        </View>
      </GlassPanel>
      <Button className="mt-4 w-full" onPress={submit}>Continue</Button>
      <Text className="mt-3 px-2 text-center text-[12px] leading-[18px] text-muted-foreground">Contributions are display-only. Rifi does not book an auto or cab.</Text>
      <View style={{ height: 4, backgroundColor: colors.background }} />
    </Page>
  );
}

function Field({ label, value, onChangeText, placeholder, editable = true, keyboardType }: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  editable?: boolean;
  keyboardType?: "default" | "number-pad";
}) {
  const colors = useThemeColors();
  return (
    <View>
      <Text className="mb-1 text-[13px] font-semibold text-foreground">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        editable={editable}
        keyboardType={keyboardType}
        className="min-h-[48px] rounded-control border border-primary/10 bg-card/75 px-3 text-[15px] text-foreground"
      />
    </View>
  );
}

export function JourneysScreen() {
  const { cleared, restore } = useSampleState();
  const examples = cleared ? [] : getExampleTrips().slice(0, 2);
  return (
    <Page>
      <PageHeading eyebrow="Your travel" title="Journeys" detail="Requests stay pending until another student accepts." />
      {!cleared ? <ExampleLabel /> : null}
      {examples.length ? examples.map((trip, index) => (
        <GlassPanel key={trip.id} className="mb-3">
          <View className="p-4">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-[12px] font-semibold tracking-[1px] text-muted-foreground">EXAMPLE · {index === 0 ? "PENDING" : "SUGGESTED"}</Text>
              <Text className="text-[13px] font-semibold text-primary">{trip.minutesFromNow} min</Text>
            </View>
            <Text className="mb-1 text-[17px] font-semibold text-foreground">{trip.origin}</Text>
            <Text className="text-[17px] font-semibold text-foreground">{trip.destination}</Text>
            <Text className="mt-3 text-[13px] leading-5 text-muted-foreground">{index === 0 ? "The provider has not accepted this request." : "This compatible journey is only a suggestion."}</Text>
          </View>
        </GlassPanel>
      )) : (
        <GlassPanel><View className="p-5"><Text className="mb-1 text-[18px] font-semibold text-foreground">No journeys yet</Text><Text className="text-[14px] leading-5 text-muted-foreground">When you ask to join a ride or create a request, its status will appear here.</Text><Button className="mt-4 self-start" variant="tinted" onPress={restore}>Restore examples</Button></View></GlassPanel>
      )}
      <Button variant="tinted" className="mt-2 self-start" onPress={() => router.push("/(tabs)/explore")}>Find a ride</Button>
    </Page>
  );
}

export function ProfileScreen() {
  const { cleared, clear, restore } = useSampleState();
  const toast = useToast();
  const onClearExamples = async () => {
    await clear();
    toast.show({ message: "Example trips cleared", action: { label: "Undo", onPress: restore } });
  };
  return (
    <Page>
      <PageHeading eyebrow="Your account" title="Profile" detail="Keep your student details and safety choices close." />
      <GlassPanel>
        <View className="p-4">
          <View className="mb-3 flex-row items-center gap-3">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-secondary"><Icon name="person.fill" size={26} /></View>
            <View className="flex-1"><Text className="text-[17px] font-semibold text-foreground">Student profile</Text><Text className="text-[13px] text-muted-foreground">Not signed in</Text></View>
          </View>
          <Text className="mb-3 text-[14px] leading-5 text-muted-foreground">Student verification is required to offer, request, or join a trip. A college email by itself does not verify enrollment.</Text>
          <Button onPress={() => askToSignIn("Sign in to start student verification.")}>Set up student account</Button>
        </View>
      </GlassPanel>
      <Text className="mb-2 mt-7 text-[20px] font-bold text-foreground">Safety and privacy</Text>
      <GlassPanel>
        <ProfileRow icon="flag" title="Report a student or listing" detail="Reports go to a moderator." onPress={() => askToSignIn("Sign in to submit a report for review.")} />
        <View className="mx-4 h-px bg-primary/10" />
        <ProfileRow icon="hand.raised" title="Blocked students" detail="Manage who can contact you." onPress={() => askToSignIn("Sign in to manage your block list.")} />
        <View className="mx-4 h-px bg-primary/10" />
        <View className="p-4">
          <Text className="text-[14px] font-semibold text-foreground">SOS is not an emergency service</Text>
          <Text className="mt-1 text-[13px] leading-5 text-muted-foreground">If you are in danger, contact local emergency services or someone you trust.</Text>
        </View>
      </GlassPanel>
      <Text className="mb-2 mt-7 text-[20px] font-bold text-foreground">On this phone</Text>
      <GlassPanel>
        <View className="p-4">
          <Text className="mb-1 text-[15px] font-semibold text-foreground">Example trip data</Text>
          <Text className="mb-3 text-[13px] text-muted-foreground">These CMR-area examples are not real student listings.</Text>
          <Button variant="tinted" onPress={cleared ? restore : onClearExamples}>{cleared ? "Restore example trips" : "Clear example trips"}</Button>
        </View>
      </GlassPanel>
      <Pressable accessibilityRole="button" onPress={() => Alert.alert("Privacy", "Rifi uses student profile and journey information only for campus mobility coordination. You control what you share and can request account deletion from your profile settings.")} className="mt-4 min-h-[48px] justify-center px-1 active:opacity-70">
        <Text className="text-[14px] font-semibold text-primary">Privacy information</Text>
      </Pressable>
    </Page>
  );
}

function ProfileRow({ icon, title, detail, onPress }: { icon: Parameters<typeof symbolProps>[0]; title: string; detail: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[72px] flex-row items-center gap-3 px-4 py-3 active:bg-secondary/60">
      <Icon name={icon} size={20} />
      <View className="flex-1"><Text className="text-[15px] font-semibold text-foreground">{title}</Text><Text className="text-[13px] text-muted-foreground">{detail}</Text></View>
      <Icon name="chevron.right" size={17} />
    </Pressable>
  );
}

export function TransitScreen() {
  return (
    <Page>
      <Pressable accessibilityRole="button" onPress={() => router.back()} className="mb-4 min-h-[44px] flex-row items-center gap-2 active:opacity-70">
        <Icon name="chevron.left" size={19} /><Text className="text-[15px] font-semibold text-primary">Back</Text>
      </Pressable>
      <PageHeading eyebrow="Campus connections" title="Transit points" detail="Plan a connection from campus to nearby public transport." />
      <GlassPanel className="mb-4"><View className="p-4"><Text className="text-[13px] leading-5 text-muted-foreground">{transitFreshness}. Arrival times are not shown.</Text></View></GlassPanel>
      {exampleTransitStops.map((stop) => <TransitStopRow key={stop.id} name={stop.name} kind={stop.kind} direction={stop.direction} onPress={() => Alert.alert(stop.name, "This is a sample connection point. Check local transport information before travelling.")} />)}
      <GlassPanel className="mt-2"><View className="p-4"><Text className="mb-1 text-[15px] font-semibold text-foreground">First / last mile</Text><Text className="text-[13px] leading-5 text-muted-foreground">Rifi can suggest a student ride near a stop. A suggestion never books transport or confirms a ride.</Text></View></GlassPanel>
    </Page>
  );
}