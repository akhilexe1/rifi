import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, TextInput, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Backdrop, Gated, Icon, LoadFailed, PressScale, SkeletonRows } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listMessages, sendMessage } from "@/lib/api.gen";
import { departLabel, failureMessage } from "@/lib/format";
import { useReduceMotion } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

function Thread({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const reduceMotion = useReduceMotion();
  const toast = useToast();
  const load = useLoad(() => listMessages({ id }), true, id);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const { reload } = load;

  useEffect(() => {
    const t = setInterval(() => void reload(), 6000);
    return () => clearInterval(t);
  }, [reload]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const made = await sendMessage({ id, body });
      setText("");
      load.setData({ messages: [...(load.data?.messages ?? []), made] });
    } catch (e) {
      toast.show({ message: failureMessage(e, "The message was not sent. Try again.") });
    } finally {
      setSending(false);
    }
  };

  const messages = [...(load.data?.messages ?? [])].reverse();
  return (
    <>
      <FlatList
        inverted
        data={messages}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 8 }}
        renderItem={({ item }) => (
          <Animated.View
            entering={reduceMotion ? undefined : FadeIn.duration(220)}
            className={cn("max-w-[82%] rounded-card px-inset py-item", item.isMine ? "self-end bg-primary" : "self-start bg-card")}
          >
            {!item.isMine ? <Text className="text-[13px] font-semibold text-primary">{item.senderName}</Text> : null}
            <Text className={cn("text-[17px] leading-[23px]", item.isMine ? "text-primary-foreground" : "text-foreground")}>{item.body}</Text>
            <Text className={cn("mt-inline text-[13px]", item.isMine ? "text-primary-foreground/70" : "text-muted-foreground")}>{departLabel(item.createdAt)}</Text>
          </Animated.View>
        )}
        ListEmptyComponent={
          // An inverted list draws its empty state upside down, so turn it back.
          <View style={{ transform: [{ scaleY: -1 }] }}>
            {load.failed ? (
              <LoadFailed what="Messages" onRetry={() => void load.reload()} />
            ) : !load.data ? (
              <SkeletonRows />
            ) : (
              <Text className="text-center text-[15px] leading-[21px] text-muted-foreground">No messages yet. Agree on the meeting point and time here.</Text>
            )}
          </View>
        }
      />
      <View className="flex-row items-end gap-stack border-t-hairline border-primary/20 bg-card/80 px-inset pt-item" style={{ paddingBottom: insets.bottom + 10 }}>
        <TextInput
          accessibilityLabel="Message"
          value={text}
          onChangeText={setText}
          placeholder="Message"
          placeholderTextColor={c.mutedForeground}
          multiline
          maxLength={1000}
          className="max-h-[120px] min-h-[48px] flex-1 rounded-control bg-input px-inset py-item text-[17px] text-foreground"
        />
        <PressScale
          accessibilityRole="button"
          accessibilityLabel="Send message"
          accessibilityState={{ disabled: !text.trim() || sending }}
          disabled={!text.trim() || sending}
          onPress={() => void send()}
          scaleTo={0.88}
          className={cn("h-[48px] w-[48px] items-center justify-center rounded-full bg-primary active:opacity-80", (!text.trim() || sending) && "opacity-50")}
        >
          <Icon name="paperplane" size={20} tone="onPrimary" />
        </PressScale>
      </View>
    </>
  );
}

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 96 : 0}>
      <View className="flex-1 bg-background">
        <Backdrop />
        <Gated verified reason="Sign in to read messages.">
          <Thread id={String(id)} />
        </Gated>
      </View>
    </KeyboardAvoidingView>
  );
}
