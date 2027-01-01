import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { DateField, SegmentedControl, Stepper } from "@/components/native";
import { ActionButton, Chip, EmptyCard, Field, Gated, Glass, Headline, Notice, RiseIn, Screen } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { createListing, listTransit, type CreateListingInput } from "@/lib/api.gen";
import { failureMessage, transportLabel } from "@/lib/format";

type Kind = "ride" | "group" | "request";
const CAMPUS = "CMR College, Kandlakoya";

function nextHour(): Date {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
  return d;
}

export default function Create() {
  const { me } = useAccount();
  const toast = useToast();
  const [kind, setKind] = useState<Kind>("ride");
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [groupTransport, setGroupTransport] = useState<"auto" | "cab">("auto");
  const [wanted, setWanted] = useState<"any" | "bike" | "scooty" | "car" | "auto" | "cab">("any");
  const [origin, setOrigin] = useState(CAMPUS);
  const [destination, setDestination] = useState("");
  const [when, setWhen] = useState(nextHour);
  const [flex, setFlex] = useState(15);
  const [seats, setSeats] = useState(1);
  const [party, setParty] = useState(1);
  const [amount, setAmount] = useState("");
  const [agreed, setAgreed] = useState<"estimate" | "agreed">("estimate");
  const [split, setSplit] = useState("");
  const [notes, setNotes] = useState("");
  const [places, setPlaces] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listTransit()
      .then((t) => setPlaces(t.stops.filter((s) => s.stopType !== "campus").map((s) => s.name).slice(0, 8)))
      .catch(() => setPlaces([]));
  }, []);

  const vehicles = me?.vehicles.filter((v) => v.reviewStatus !== "rejected") ?? [];
  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? vehicles[0] ?? null;
  const groupMax = groupTransport === "auto" ? 3 : 6;
  const maxSeats = kind === "ride" ? (vehicle?.passengerCapacity ?? 1) : kind === "group" ? Math.max(1, groupMax - party) : 1;
  const openSeats = Math.min(seats, maxSeats);
  const money = amount.trim() === "" ? null : Number(amount);
  const moneyBad = money !== null && (!Number.isFinite(money) || money < 0);
  const ready = origin.trim().length >= 2 && destination.trim().length >= 2 && (kind === "request" || !moneyBad) && (kind !== "ride" || vehicle !== null) && when.getTime() > Date.now();

  const submit = async () => {
    setBusy(true);
    try {
      const input: CreateListingInput = {
        kind,
        transport: kind === "ride" ? (vehicle?.vehicleType === "bike" || vehicle?.vehicleType === "scooty" || vehicle?.vehicleType === "car" ? vehicle.vehicleType : "car") : kind === "group" ? groupTransport : wanted,
        origin: origin.trim(),
        destination: destination.trim(),
        departAt: when.toISOString(),
        windowMinutes: flex,
        seats: openSeats,
        ...(kind !== "ride" ? { partySize: party } : {}),
        ...(kind === "ride" && vehicle ? { vehicleId: vehicle.id } : {}),
        ...(kind !== "request" && money !== null ? { contributionAmount: money, contributionKind: agreed } : {}),
        ...(split.trim() ? { splitMethod: split.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      };
      const made = await createListing(input);
      toast.show({ message: kind === "ride" ? "Ride posted" : kind === "group" ? "Group started" : "Ride request posted" });
      setDestination("");
      setNotes("");
      setAmount("");
      router.push({ pathname: "/listing/[id]", params: { id: made.id } });
    } catch (e) {
      toast.show({ message: failureMessage(e, "The journey could not be posted. Try again.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen tab keyboard>
      <Headline detail="Offer a seat, start an auto or cab group, or ask for a ride.">Create</Headline>
      <Gated verified reason="Sign in to offer a ride, start a group or post a ride request.">
        <View className="gap-item">
          <RiseIn index={0}>
            <SegmentedControl
              options={[
                { label: "Offer ride", value: "ride" },
                { label: "Start group", value: "group" },
                { label: "Need a ride", value: "request" },
              ]}
              value={kind}
              onChange={setKind}
            />
          </RiseIn>

          <RiseIn key={kind} index={1}>
          {kind === "ride" ? (
            vehicles.length === 0 ? (
              <EmptyCard icon="car" title="Add your vehicle first" detail="A ride needs the bike, scooty or car you will use, so seats never exceed what it can carry." action={{ label: "Add a vehicle", onPress: () => router.push("/vehicles") }} />
            ) : (
              <Glass>
                <View className="gap-item p-inset">
                  <Text className="text-[13px] font-semibold text-muted-foreground">Vehicle</Text>
                  <View className="flex-row flex-wrap gap-stack">
                    {vehicles.map((v) => (
                      <Chip key={v.id} label={`${v.makeModel} · ${transportLabel(v.vehicleType)}`} selected={vehicle?.id === v.id} onPress={() => setVehicleId(v.id)} />
                    ))}
                  </View>
                  {maxSeats > 1 ? (
                    <Stepper label="Seats you can offer" value={openSeats} min={1} max={maxSeats} onChange={setSeats} />
                  ) : (
                    <Text className="text-[15px] text-foreground">1 seat — a {vehicle ? transportLabel(vehicle.vehicleType).toLowerCase() : "two-wheeler"} carries one passenger.</Text>
                  )}
                </View>
              </Glass>
            )
          ) : null}

          {kind === "group" ? (
            <Glass>
              <View className="gap-item p-inset">
                <SegmentedControl
                  options={[
                    { label: "Auto (up to 3)", value: "auto" },
                    { label: "Cab (up to 6)", value: "cab" },
                  ]}
                  value={groupTransport}
                  onChange={(v) => {
                    setGroupTransport(v);
                    setParty(1);
                  }}
                />
                <Stepper label="People already with you" detail="Including yourself" value={party} min={1} max={groupMax - 1} onChange={setParty} />
                <Stepper label="Places open to others" value={openSeats} min={1} max={maxSeats} onChange={setSeats} />
                <Notice>Rifi helps students form a group. It does not book the auto or cab — your group arranges the vehicle itself.</Notice>
              </View>
            </Glass>
          ) : null}

          {kind === "request" ? (
            <Glass>
              <View className="gap-item p-inset">
                <Text className="text-[13px] font-semibold text-muted-foreground">Vehicle you are fine with</Text>
                <View className="flex-row flex-wrap gap-stack">
                  {(["any", "bike", "scooty", "car", "auto", "cab"] as const).map((t) => (
                    <Chip key={t} label={transportLabel(t)} selected={wanted === t} onPress={() => setWanted(t)} />
                  ))}
                </View>
                <Stepper label="People travelling" value={party} min={1} max={6} onChange={setParty} />
                <Notice>An offer is only a suggestion. Nothing is confirmed until you accept one.</Notice>
              </View>
            </Glass>
          ) : null}
          </RiseIn>

          <RiseIn index={2}>
          <Glass>
            <View className="gap-item p-inset">
              <Field label="From" value={origin} onChangeText={setOrigin} placeholder="Starting point" />
              <Field label="To" value={destination} onChangeText={setDestination} placeholder="Where are you going?" />
              <View className="flex-row flex-wrap gap-stack">
                <Chip
                  label="Swap"
                  selected={false}
                  onPress={() => {
                    setOrigin(destination);
                    setDestination(origin);
                  }}
                />
                {places.map((p) => (
                  <Chip key={p} label={p} selected={destination === p} onPress={() => setDestination(p)} />
                ))}
              </View>
            </View>
          </Glass>
          </RiseIn>

          <RiseIn index={3}>
          <Glass>
            <View className="gap-item p-inset">
              <DateField label="Day" value={when} onChange={setWhen} mode="date" />
              <DateField label="Leaving at" value={when} onChange={setWhen} mode="time" />
              <Stepper label="Flexible by" value={flex} min={0} max={120} step={15} onChange={setFlex} format={(v) => (v === 0 ? "Exact time" : `±${v} min`)} />
              {when.getTime() <= Date.now() ? <Notice icon="exclamationmark.triangle">Choose a time in the future.</Notice> : null}
            </View>
          </Glass>
          </RiseIn>

          <RiseIn index={4}>
          <Glass>
            <View className="gap-item p-inset">
              {kind !== "request" ? (
                <>
                  <Field
                    label="Contribution per person (₹, optional)"
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="numeric"
                    placeholder="0"
                    hint={moneyBad ? "Enter an amount in rupees, numbers only." : "Shown for information only. Rifi never collects or handles money."}
                  />
                  <SegmentedControl
                    options={[
                      { label: "Estimate", value: "estimate" },
                      { label: "Agreed amount", value: "agreed" },
                    ]}
                    value={agreed}
                    onChange={setAgreed}
                  />
                  {kind === "group" ? <Field label="How the fare is split (optional)" value={split} onChangeText={setSplit} placeholder="Equal split at drop-off" maxLength={120} /> : null}
                </>
              ) : null}
              <Field label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Meeting point, helmet, luggage…" multiline maxLength={400} />
            </View>
          </Glass>
          </RiseIn>

          <RiseIn index={5}>
            <ActionButton label={kind === "ride" ? "Post ride" : kind === "group" ? "Start group" : "Post ride request"} onPress={() => void submit()} busy={busy} disabled={!ready} />
          </RiseIn>
        </View>
      </Gated>
    </Screen>
  );
}
