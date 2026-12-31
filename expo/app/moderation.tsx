import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { ActionButton, Avatar, EmptyCard, Gated, Glass, LoadFailed, Notice, Pill, Screen, SectionTitle, SkeletonRows } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { getModerationQueue, moderate } from "@/lib/api.gen";
import { departLabel, failureMessage, transportLabel } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

export default function Moderation() {
  const { me } = useAccount();
  const toast = useToast();
  const isMod = Boolean(me?.isModerator);
  const load = useLoad(getModerationQueue, isMod);
  const [busy, setBusy] = useState<string | null>(null);

  const act = async (key: string, target: "verification" | "vehicle" | "report", id: string, approve: boolean, done: string) => {
    setBusy(key);
    try {
      await moderate({ target, id, approve });
      toast.show({ message: done });
      await load.reload();
    } catch (e) {
      toast.show({ message: failureMessage(e, "That action did not go through. Try again.") });
    } finally {
      setBusy(null);
    }
  };

  if (!isMod) {
    return (
      <Screen>
        <Gated reason="Sign in with a moderator account to review campus safety items.">
          <EmptyCard
            icon="shield"
            title="Moderators only"
            detail="Only accounts with the moderator role can review verifications, vehicles, and reports."
            action={{ label: "Back to profile", onPress: () => router.back() }}
          />
        </Gated>
      </Screen>
    );
  }

  const data = load.data;
  const totalOpen = data ? data.verifications.length + data.vehicles.length + data.reports.length : 0;

  return (
    <Screen refreshing={false} onRefresh={() => void load.reload()}>
      <View className="gap-item">
        <Notice icon="shield">Review student verifications, vehicle entries, and open reports carefully. Decisions update immediately.</Notice>

        {load.failed ? (
          <LoadFailed what="Moderation queue" onRetry={() => void load.reload()} />
        ) : !data ? (
          <SkeletonRows count={4} />
        ) : totalOpen === 0 ? (
          <EmptyCard icon="checkmark.circle" title="All caught up" detail="There are no pending verifications, vehicles, or open reports right now." />
        ) : (
          <>
            {data.reports.length > 0 ? (
              <>
                <SectionTitle>{`Open reports (${data.reports.length})`}</SectionTitle>
                {data.reports.map((r) => (
                  <Glass key={r.id}>
                    <View className="gap-item p-inset">
                      <View className="flex-row items-center gap-item">
                        <Avatar name={r.reporter.displayName} tone={r.reporter.avatarTone} size={40} />
                        <View className="flex-1">
                          <Text numberOfLines={1} className="text-[16px] font-semibold text-foreground">
                            {r.reporter.displayName}
                            {r.reported ? ` reported ${r.reported.displayName}` : ""}
                          </Text>
                          <Text className="text-[13px] text-muted-foreground">{departLabel(r.createdAt)}</Text>
                        </View>
                        <Pill strong>{r.category.replace("_", " ")}</Pill>
                      </View>
                      <Text className="text-[15px] leading-[21px] text-foreground">{r.description}</Text>
                      <View className="flex-row gap-item">
                        <View className="flex-1">
                          <ActionButton label="Dismiss" variant="tinted" busy={busy === `rd-${r.id}`} onPress={() => void act(`rd-${r.id}`, "report", r.id, false, "Report dismissed")} />
                        </View>
                        <View className="flex-1">
                          <ActionButton label="Resolve" busy={busy === `ra-${r.id}`} onPress={() => void act(`ra-${r.id}`, "report", r.id, true, "Report resolved")} />
                        </View>
                      </View>
                    </View>
                  </Glass>
                ))}
              </>
            ) : null}

            {data.verifications.length > 0 ? (
              <>
                <SectionTitle>{`Pending verifications (${data.verifications.length})`}</SectionTitle>
                {data.verifications.map((v) => (
                  <Glass key={v.id}>
                    <View className="gap-item p-inset">
                      <View className="flex-row items-center gap-item">
                        <Avatar name={v.person.displayName} tone={v.person.avatarTone} size={40} />
                        <View className="flex-1">
                          <Text numberOfLines={1} className="text-[16px] font-semibold text-foreground">
                            {v.person.displayName}
                          </Text>
                          <Text className="text-[13px] text-muted-foreground">
                            Roll: {v.rollNumber}
                            {v.collegeEmail ? ` · ${v.collegeEmail}` : ""}
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row gap-item">
                        <View className="flex-1">
                          <ActionButton label="Reject" variant="danger" busy={busy === `vr-${v.id}`} onPress={() => void act(`vr-${v.id}`, "verification", v.id, false, "Verification rejected")} />
                        </View>
                        <View className="flex-1">
                          <ActionButton label="Approve" busy={busy === `va-${v.id}`} onPress={() => void act(`va-${v.id}`, "verification", v.id, true, "Student verified")} />
                        </View>
                      </View>
                    </View>
                  </Glass>
                ))}
              </>
            ) : null}

            {data.vehicles.length > 0 ? (
              <>
                <SectionTitle>{`Pending vehicles (${data.vehicles.length})`}</SectionTitle>
                {data.vehicles.map((v) => (
                  <Glass key={v.id}>
                    <View className="gap-item p-inset">
                      <View className="flex-row items-center gap-item">
                        <Avatar name={v.person.displayName} tone={v.person.avatarTone} size={40} />
                        <View className="flex-1">
                          <Text numberOfLines={1} className="text-[16px] font-semibold text-foreground">
                            {v.makeModel} · {transportLabel(v.vehicleType as "bike" | "scooty" | "car")}
                          </Text>
                          <Text className="text-[13px] text-muted-foreground">
                            {v.person.displayName} · {v.registrationRef} · carries {v.passengerCapacity}
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row gap-item">
                        <View className="flex-1">
                          <ActionButton label="Reject" variant="danger" busy={busy === `vh-${v.id}-r`} onPress={() => void act(`vh-${v.id}-r`, "vehicle", v.id, false, "Vehicle rejected")} />
                        </View>
                        <View className="flex-1">
                          <ActionButton label="Approve" busy={busy === `vh-${v.id}-a`} onPress={() => void act(`vh-${v.id}-a`, "vehicle", v.id, true, "Vehicle approved")} />
                        </View>
                      </View>
                    </View>
                  </Glass>
                ))}
              </>
            ) : null}
          </>
        )}
      </View>
    </Screen>
  );
}
