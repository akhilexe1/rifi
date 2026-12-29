import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { ActionButton, Chip, Field, Gated, Glass, Notice, Screen } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createReport, type CreateReportInput } from "@/lib/api.gen";
import { failureMessage } from "@/lib/format";

const CATEGORIES: { label: string; value: CreateReportInput["category"] }[] = [
  { label: "Safety", value: "safety" },
  { label: "Harassment", value: "harassment" },
  { label: "No-show", value: "no_show" },
  { label: "Fake listing", value: "fake_listing" },
  { label: "Something else", value: "other" },
];

export default function Report() {
  const params = useLocalSearchParams<{ listingId?: string; userId?: string; name?: string }>();
  const toast = useToast();
  const [category, setCategory] = useState<CreateReportInput["category"]>("safety");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      await createReport({
        category,
        description: text.trim(),
        ...(params.listingId ? { listingId: params.listingId } : {}),
        ...(params.userId ? { reportedUserId: params.userId } : {}),
      });
      toast.show({ message: "Report saved" });
      router.back();
    } catch (e) {
      toast.show({ message: failureMessage(e, "The report could not be saved. Try again.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen keyboard>
      <Gated reason="Sign in to report a problem.">
        <View className="gap-item">
          {params.name ? <Text className="text-[17px] text-foreground">About {params.name} and this journey.</Text> : null}
          <Glass>
            <View className="gap-item p-inset">
              <Text className="text-[13px] font-semibold text-muted-foreground">What happened?</Text>
              <View className="flex-row flex-wrap gap-stack">
                {CATEGORIES.map((c) => (
                  <Chip key={c.value} label={c.label} selected={category === c.value} onPress={() => setCategory(c.value)} />
                ))}
              </View>
              <Field label="Describe it" value={text} onChangeText={setText} multiline maxLength={1000} placeholder="What happened, when and where" className="min-h-[120px]" textAlignVertical="top" />
              <ActionButton label="Save report" onPress={() => void send()} busy={busy} disabled={text.trim().length < 10} />
            </View>
          </Glass>
          <Notice icon="exclamationmark.triangle">A report is recorded with Rifi. It is not sent to the police or the college, and it is not an emergency response. If you are in danger, call 112.</Notice>
        </View>
      </Gated>
    </Screen>
  );
}
