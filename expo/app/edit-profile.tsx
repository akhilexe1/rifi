import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import { Stepper } from "@/components/native";
import { ActionButton, Avatar, Field, Gated, Glass, Screen } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { updateProfile } from "@/lib/api.gen";
import { failureMessage } from "@/lib/format";
import { cn } from "@/lib/utils";

const TONES = ["burgundy", "rose", "sand", "clay", "plum", "olive"] as const;
type Tone = (typeof TONES)[number];

export default function EditProfile() {
  const { me, setMe } = useAccount();
  const toast = useToast();
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [year, setYear] = useState(0);
  const [tone, setTone] = useState<Tone>("burgundy");
  const [busy, setBusy] = useState(false);
  const meId = me?.id;

  useEffect(() => {
    if (!me) return;
    setName(me.displayName);
    setDepartment(me.department ?? "");
    setYear(me.yearOfStudy ?? 0);
    setTone(TONES.find((t) => t === me.avatarTone) ?? "burgundy");
    // Fill the form once per account, not on every refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meId]);

  const save = async () => {
    setBusy(true);
    try {
      setMe(await updateProfile({ displayName: name.trim(), department: department.trim() || null, yearOfStudy: year === 0 ? null : year, avatarTone: tone }));
      toast.show({ message: "Profile saved" });
      router.back();
    } catch (e) {
      toast.show({ message: failureMessage(e, "Your profile could not be saved. Try again.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen keyboard>
      <Gated reason="Sign in to edit your profile.">
        <View className="gap-item">
          <Glass>
            <View className="gap-item p-inset">
              <Field label="Name other students see" value={name} onChangeText={setName} maxLength={60} autoComplete="name" />
              <Field label="Department (optional)" value={department} onChangeText={setDepartment} placeholder="CSE, ECE, MBA…" maxLength={60} />
              <Stepper label="Year of study" value={year} min={0} max={6} onChange={setYear} format={(v) => (v === 0 ? "Not shown" : `Year ${v}`)} />
            </View>
          </Glass>
          <Glass>
            <View className="gap-item p-inset">
              <Text className="text-[13px] font-semibold text-muted-foreground">Profile colour</Text>
              <View className="flex-row flex-wrap gap-item">
                {TONES.map((t) => (
                  <Pressable
                    key={t}
                    accessibilityRole="button"
                    accessibilityLabel={`${t} colour`}
                    accessibilityState={{ selected: tone === t }}
                    onPress={() => setTone(t)}
                    className={cn("h-[56px] w-[56px] items-center justify-center rounded-full active:opacity-70", tone === t && "border-2 border-primary")}
                  >
                    <Avatar name={name || "S"} tone={t} size={44} />
                  </Pressable>
                ))}
              </View>
            </View>
          </Glass>
          <ActionButton label="Save profile" onPress={() => void save()} busy={busy} disabled={name.trim().length < 2} />
        </View>
      </Gated>
    </Screen>
  );
}
