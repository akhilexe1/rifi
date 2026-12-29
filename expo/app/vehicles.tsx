import { useState } from "react";
import { View } from "react-native";

import { SegmentedControl, Stepper } from "@/components/native";
import { ActionButton, Field, Gated, Glass, Icon, Notice, Pill, Screen, SectionTitle } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { addVehicle, removeVehicle } from "@/lib/api.gen";
import { confirmAction } from "@/lib/confirm";
import { failureMessage, transportLabel } from "@/lib/format";

export default function Vehicles() {
  const { me, refresh } = useAccount();
  const toast = useToast();
  const [type, setType] = useState<"bike" | "scooty" | "car">("scooty");
  const [model, setModel] = useState("");
  const [reg, setReg] = useState("");
  const [capacity, setCapacity] = useState(3);
  const [busy, setBusy] = useState(false);
  const ready = model.trim().length >= 2 && reg.trim().length >= 4;

  const add = async () => {
    setBusy(true);
    try {
      await addVehicle({ vehicleType: type, makeModel: model.trim(), registrationRef: reg.trim(), passengerCapacity: type === "car" ? capacity : 1 });
      setModel("");
      setReg("");
      await refresh();
      toast.show({ message: "Vehicle added and verified" });
    } catch (e) {
      toast.show({ message: failureMessage(e, "The vehicle could not be saved. Try again.") });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await removeVehicle({ id });
      await refresh();
      toast.show({ message: "Vehicle removed" });
    } catch (e) {
      toast.show({ message: failureMessage(e, "The vehicle could not be removed. Try again.") });
    }
  };

  return (
    <Screen keyboard>
      <Gated verified reason="Sign in to add the vehicle you offer rides with.">
        <View className="gap-item">
          {(me?.vehicles ?? []).map((v) => (
            <Glass key={v.id}>
              <View className="flex-row items-center gap-item p-inset">
                <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary/10">
                  <Icon name={v.vehicleType === "car" ? "car" : "bicycle"} size={22} />
                </View>
                <View className="flex-1 gap-inline">
                  <Text numberOfLines={1} className="text-[17px] font-semibold text-foreground">
                    {v.makeModel}
                  </Text>
                  <Text className="text-[13px] text-muted-foreground">
                    {transportLabel(v.vehicleType)} · {v.registrationRef} · carries {v.passengerCapacity}
                  </Text>
                  <Pill strong={v.reviewStatus !== "rejected"}>{v.reviewStatus === "rejected" ? "Not usable for rides" : "Verified with your account"}</Pill>
                </View>
                <ActionButton label="Remove" variant="danger" onPress={() => confirmAction(`Remove ${v.makeModel}?`, "Rides already posted with it keep their details.", "Remove", () => void remove(v.id))} />
              </View>
            </Glass>
          ))}

          <SectionTitle>Add a vehicle</SectionTitle>
          <Glass>
            <View className="gap-item p-inset">
              <SegmentedControl
                options={[
                  { label: "Scooty", value: "scooty" },
                  { label: "Bike", value: "bike" },
                  { label: "Car", value: "car" },
                ]}
                value={type}
                onChange={setType}
              />
              <Field label="Make and model" value={model} onChangeText={setModel} placeholder="Honda Activa" maxLength={60} />
              <Field label="Registration number" value={reg} onChangeText={setReg} placeholder="TS08AB1234" autoCapitalize="characters" autoCorrect={false} maxLength={20} hint="Only you can see this." />
              {type === "car" ? (
                <Stepper label="Passenger seats" value={capacity} min={1} max={6} onChange={setCapacity} />
              ) : (
                <Notice>A bike or scooty carries one passenger, so its rides offer one seat.</Notice>
              )}
              <ActionButton label="Add vehicle" onPress={() => void add()} busy={busy} disabled={!ready} />
            </View>
          </Glass>
        </View>
      </Gated>
    </Screen>
  );
}
