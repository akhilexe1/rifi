import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Share, View } from "react-native";

import { Stepper } from "@/components/native";
import { ActionButton, Avatar, Divider, Field, Gated, Glass, Icon, ListingCard, LoadFailed, Notice, Pill, Row, Screen, SectionTitle, SkeletonRows } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { blockStudent, getListing, requestToJoin, respondToJoinRequest, updateListing } from "@/lib/api.gen";
import { confirmAction } from "@/lib/confirm";
import { contributionLabel, departLabel, failureMessage, joinState, kindLabel, myRequestLabel, seatsLabel, seatsLeft, statusLabel } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

const RULE = {
  ride: "A seat is confirmed only when the ride provider accepts your request.",
  group: "Rifi helps students form a group. It does not book the auto or cab — the group arranges the vehicle itself.",
  request: "An offer is only a suggestion until the student who posted this request accepts it.",
  __unknown__: "Nothing is confirmed until the organiser accepts.",
} as const;

function Inner({ id }: { id: string }) {
  const { verified } = useAccount();
  const toast = useToast();
  const load = useLoad(() => getListing({ id }), true, id);
  const [busy, setBusy] = useState<string | null>(null);
  const [count, setCount] = useState(1);
  const [note, setNote] = useState("");

  const run = async (key: string, work: () => Promise<unknown>, done: string, after?: () => void) => {
    setBusy(key);
    try {
      await work();
      toast.show({ message: done });
      if (after) after();
      else await load.reload();
    } catch (e) {
      toast.show({ message: failureMessage(e, "That did not go through. Try again.") });
      await load.reload();
    } finally {
      setBusy(null);
    }
  };

  if (load.failed) return <LoadFailed what="This journey" onRetry={() => void load.reload()} />;
  if (!load.data) return <SkeletonRows count={4} />;
  const { listing: l, members, suggestions, canMessage } = load.data;
  const open = l.status !== "cancelled" && l.status !== "completed";
  const join = joinState(l, Date.now(), verified);
  const left = seatsLeft(l);
  const pending = members.filter((m) => m.status === "pending");
  const accepted = members.filter((m) => m.status === "accepted");
  const mine = myRequestLabel(l.kind, l.myRequestStatus);
  const requestId = l.myRequestId;
  const summary = `${kindLabel(l.kind, l.transport)}: ${l.origin} to ${l.destination}, ${departLabel(l.departAt)}, organised by ${l.owner.displayName} on Rifi.`;

  return (
    <View className="gap-item">
      <Glass>
        <View className="gap-item p-inset">
          <View className="flex-row flex-wrap gap-stack">
            <Pill strong>{kindLabel(l.kind, l.transport)}</Pill>
            <Pill>{statusLabel(l.status)}</Pill>
          </View>
          <View className="gap-inline">
            <Text className="text-[13px] font-semibold text-muted-foreground">From</Text>
            <Text className="text-[22px] font-bold leading-[27px] text-foreground">{l.origin}</Text>
            <Text className="mt-inline text-[13px] font-semibold text-muted-foreground">To</Text>
            <Text className="text-[22px] font-bold leading-[27px] text-foreground">{l.destination}</Text>
          </View>
          <View className="flex-row items-center gap-stack">
            <Icon name="clock" size={18} />
            <Text className="flex-1 text-[17px] text-foreground">
              {departLabel(l.departAt)}
              {l.windowMinutes > 0 ? ` · flexible by ${l.windowMinutes} min` : ""}
            </Text>
          </View>
          <View className="flex-row items-center gap-stack">
            <Icon name="person.2" size={18} />
            <Text className="flex-1 text-[17px] text-foreground">
              {seatsLabel(l)}
              {l.kind !== "ride" && l.partySize > 1 ? ` · ${l.partySize} travelling with the organiser` : ""}
            </Text>
          </View>
          {l.vehicleLabel ? (
            <View className="flex-row items-center gap-stack">
              <Icon name="car" size={18} />
              <Text className="flex-1 text-[17px] text-foreground">{l.vehicleLabel}</Text>
            </View>
          ) : null}
          {l.kind !== "request" ? (
            <View className="flex-row items-center gap-stack">
              <Icon name="banknote" size={18} />
              <Text className="flex-1 text-[17px] text-foreground">
                {contributionLabel(l)}
                {l.splitMethod ? ` · ${l.splitMethod}` : ""}
              </Text>
            </View>
          ) : null}
          {l.notes ? <Text className="text-[15px] leading-[21px] text-muted-foreground">{l.notes}</Text> : null}
        </View>
      </Glass>

      <Glass>
        <View className="flex-row items-center gap-item p-inset">
          <Avatar name={l.owner.displayName} tone={l.owner.avatarTone} size={52} />
          <View className="flex-1">
            <Text numberOfLines={1} className="text-[17px] font-semibold text-foreground">
              {l.isMine ? "You are the organiser" : l.owner.displayName}
            </Text>
            <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
              {[l.owner.verified ? "Verified student" : "Not verified", l.owner.department, l.owner.yearOfStudy ? `Year ${l.owner.yearOfStudy}` : null].filter(Boolean).join(" · ")}
            </Text>
          </View>
        </View>
      </Glass>

      <Notice>{RULE[l.kind]}</Notice>
      {l.contributionAmount !== null ? <Notice icon="banknote">Rifi never collects or handles money. Any contribution is settled between students.</Notice> : null}
      {l.status === "arranged" ? <Notice icon="checkmark.circle">The organiser says a vehicle was arranged outside Rifi. Rifi has not booked anything.</Notice> : null}

      {!l.isMine ? (
        <Glass>
          <View className="gap-item p-inset">
            {mine ? <Text className="text-[17px] font-semibold text-foreground">{mine}</Text> : null}
            {join.canAsk ? (
              <>
                {l.kind !== "request" && left > 1 ? <Stepper label="People travelling" value={Math.min(count, left)} min={1} max={left} onChange={setCount} /> : null}
                <Field label="Message to the organiser (optional)" value={note} onChangeText={setNote} placeholder="Where you will wait, luggage…" maxLength={200} />
                <ActionButton
                  label={join.label}
                  busy={busy === "join"}
                  onPress={() =>
                    void run(
                      "join",
                      () => requestToJoin({ id, passengerCount: l.kind === "request" ? 1 : Math.min(count, left), ...(note.trim() ? { note: note.trim() } : {}) }),
                      "Request sent — waiting for the organiser",
                    )
                  }
                />
              </>
            ) : !mine ? (
              <Text className="text-[17px] text-foreground">{join.label}</Text>
            ) : null}
            {requestId && (l.myRequestStatus === "pending" || l.myRequestStatus === "accepted") ? (
              <ActionButton
                label={l.myRequestStatus === "accepted" ? "Give up my place" : "Withdraw my request"}
                variant="danger"
                busy={busy === "withdraw"}
                onPress={() =>
                  confirmAction("Withdraw from this journey?", "The organiser is told and your place opens for someone else.", "Withdraw", () =>
                    void run("withdraw", () => respondToJoinRequest({ id: requestId, action: "withdraw" }), "You withdrew from this journey"),
                  )
                }
              />
            ) : null}
          </View>
        </Glass>
      ) : null}

      {l.isMine ? (
        <>
          <SectionTitle>{pending.length > 0 ? `Waiting for your answer (${pending.length})` : "Requests"}</SectionTitle>
          {pending.length === 0 ? (
            <Text className="text-[15px] text-muted-foreground">No one is waiting. New requests appear here and never join on their own.</Text>
          ) : (
            pending.map((m) => (
              <Glass key={m.id}>
                <View className="gap-item p-inset">
                  <View className="flex-row items-center gap-item">
                    <Avatar name={m.person.displayName} tone={m.person.avatarTone} />
                    <View className="flex-1">
                      <Text numberOfLines={1} className="text-[17px] font-semibold text-foreground">
                        {m.person.displayName}
                      </Text>
                      <Text className="text-[13px] text-muted-foreground">
                        {m.passengerCount} {m.passengerCount === 1 ? "person" : "people"} · {m.person.verified ? "Verified student" : "Not verified"}
                      </Text>
                    </View>
                  </View>
                  {m.note ? <Text className="text-[15px] leading-[21px] text-foreground">“{m.note}”</Text> : null}
                  <View className="flex-row gap-item">
                    <View className="flex-1">
                      <ActionButton label="Decline" variant="tinted" busy={busy === `d${m.id}`} onPress={() => void run(`d${m.id}`, () => respondToJoinRequest({ id: m.id, action: "decline" }), "Request declined")} />
                    </View>
                    <View className="flex-1">
                      <ActionButton label="Accept" busy={busy === `a${m.id}`} onPress={() => void run(`a${m.id}`, () => respondToJoinRequest({ id: m.id, action: "accept" }), `${m.person.displayName} is confirmed`)} />
                    </View>
                  </View>
                </View>
              </Glass>
            ))
          )}
        </>
      ) : null}

      {accepted.length > 0 ? (
        <>
          <SectionTitle>{l.kind === "group" ? "In this group" : "Confirmed"}</SectionTitle>
          <Glass>
            {accepted.map((m, i) => (
              <View key={m.id}>
                {i > 0 ? <Divider /> : null}
                <View className="min-h-[60px] flex-row items-center gap-item px-inset py-item">
                  <Avatar name={m.person.displayName} tone={m.person.avatarTone} size={36} />
                  <Text numberOfLines={1} className="flex-1 text-[17px] text-foreground">
                    {m.person.displayName}
                  </Text>
                  <Text className="text-[13px] text-muted-foreground">
                    {m.passengerCount} {m.passengerCount === 1 ? "seat" : "seats"}
                  </Text>
                </View>
              </View>
            ))}
          </Glass>
        </>
      ) : null}

      {l.isMine && open ? (
        <View className="mt-item gap-item">
          {l.kind === "group" && l.status !== "arranged" ? (
            <ActionButton label="We arranged the vehicle ourselves" variant="tinted" busy={busy === "arranged"} onPress={() => void run("arranged", () => updateListing({ id, status: "arranged" }), "Marked as arranged by you")} />
          ) : null}
          <ActionButton label="Mark as completed" variant="tinted" busy={busy === "completed"} onPress={() => void run("completed", () => updateListing({ id, status: "completed" }), "Journey completed")} />
          <ActionButton
            label="Cancel this journey"
            variant="danger"
            busy={busy === "cancelled"}
            onPress={() => confirmAction("Cancel this journey?", "Everyone who asked to join is told. This cannot be undone.", "Cancel journey", () => void run("cancelled", () => updateListing({ id, status: "cancelled" }), "Journey cancelled"))}
          />
        </View>
      ) : null}

      <Glass>
        {canMessage ? (
          <>
            <Row icon="message" title="Messages" detail="Chat with the organiser and confirmed students" onPress={() => router.push({ pathname: "/chat/[id]", params: { id } })} />
            <Divider />
          </>
        ) : null}
        <Row icon="square.and.arrow.up" title="Share journey details" detail="Send them to someone you trust" onPress={() => void Share.share({ message: summary }).catch(() => undefined)} />
        <Divider />
        <Row icon="shield" title="Safety and SOS help" onPress={() => router.push("/safety")} />
        {!l.isMine ? (
          <>
            <Divider />
            <Row icon="flag" title="Report this journey" onPress={() => router.push({ pathname: "/report", params: { listingId: id, userId: l.owner.id, name: l.owner.displayName } })} />
            <Divider />
            <Row
              icon="xmark.circle"
              title={`Block ${l.owner.displayName}`}
              danger
              onPress={() =>
                confirmAction(`Block ${l.owner.displayName}?`, "You will not see each other's journeys or be able to join them. You can unblock in Safety and privacy.", "Block", () =>
                  void run("block", () => blockStudent({ userId: l.owner.id }), `${l.owner.displayName} blocked`, () => router.back()),
                )
              }
            />
          </>
        ) : null}
      </Glass>

      {suggestions.length > 0 ? (
        <>
          <SectionTitle>Possible matches</SectionTitle>
          <Notice>These are suggestions only. Nothing is joined or confirmed until a student asks and the organiser accepts.</Notice>
          {suggestions.map((s) => (
            <ListingCard key={s.listing.id} listing={s.listing} badge={s.approximate ? "Approximate match" : s.minutesApart === 0 ? "Same time" : `${s.minutesApart} min apart`} />
          ))}
        </>
      ) : null}
    </View>
  );
}

export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Screen keyboard>
      <Gated verified reason="Sign in to see this journey.">
        <Inner id={String(id)} />
      </Gated>
    </Screen>
  );
}
