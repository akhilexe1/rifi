import { router } from "expo-router";
import { useState } from "react";
import { Linking, View } from "react-native";

import { ActionButton, Avatar, Divider, Glass, LoadFailed, Notice, Row, Screen, SectionTitle, SkeletonRows } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { deleteAccount, listBlocks, unblockStudent } from "@/lib/api.gen";
import { confirmAction } from "@/lib/confirm";
import { failureMessage } from "@/lib/format";
import { signOut } from "@/lib/supabase-auth";
import { useLoad } from "@/lib/use-load";

export default function Safety() {
  const { signedIn } = useAccount();
  const toast = useToast();
  const blocks = useLoad(listBlocks, signedIn);
  const [deleting, setDeleting] = useState(false);

  const unblock = async (id: string, name: string) => {
    try {
      await unblockStudent({ id });
      await blocks.reload();
      toast.show({ message: `${name} unblocked` });
    } catch (e) {
      toast.show({ message: failureMessage(e, "That did not go through. Try again.") });
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      await signOut();
      toast.show({ message: "Your account was deleted" });
      router.dismissAll();
    } catch (e) {
      toast.show({ message: failureMessage(e, "Your account could not be deleted. Try again.") });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Screen>
      <View className="gap-item">
        <SectionTitle>SOS help</SectionTitle>
        <Glass>
          <View className="gap-item p-inset">
            <Text className="text-[17px] leading-[24px] text-foreground">In an emergency, call 112, India's emergency number. This button opens your phone's dialler.</Text>
            <ActionButton label="Call 112" onPress={() => void Linking.openURL("tel:112").catch(() => toast.show({ message: "This device cannot place calls. Dial 112 from a phone." }))} />
            <Notice icon="exclamationmark.triangle">Rifi is not an emergency service. Nobody at Rifi is alerted and no help is sent by the app.</Notice>
          </View>
        </Glass>

        <SectionTitle>Travel safely</SectionTitle>
        <Glass>
          <View className="gap-item p-inset">
            {[
              "Meet at a public, well-lit point such as the campus gate.",
              "Check the student is verified and the vehicle matches the listing.",
              "Share the journey details with someone you trust from the journey screen.",
              "Wear a helmet on a bike or scooty.",
            ].map((tip) => (
              <Text key={tip} className="text-[15px] leading-[21px] text-foreground">
                • {tip}
              </Text>
            ))}
          </View>
        </Glass>
        <Glass>
          <Row icon="flag" title="Report a problem" detail="Unsafe behaviour, harassment, a no-show or a fake listing" onPress={() => router.push(signedIn ? "/report" : "/sign-in")} />
        </Glass>

        {signedIn ? (
          <>
            <SectionTitle>Blocked students</SectionTitle>
            {blocks.failed ? (
              <LoadFailed what="Blocked students" onRetry={() => void blocks.reload()} />
            ) : !blocks.data ? (
              <SkeletonRows count={1} />
            ) : blocks.data.blocked.length === 0 ? (
              <Text className="text-[15px] leading-[21px] text-muted-foreground">Nobody is blocked. You can block a student from any of their journeys.</Text>
            ) : (
              <Glass>
                {blocks.data.blocked.map((p, i) => (
                  <View key={p.id}>
                    {i > 0 ? <Divider /> : null}
                    <View className="min-h-[60px] flex-row items-center gap-item px-inset py-item">
                      <Avatar name={p.displayName} tone={p.avatarTone} size={36} />
                      <Text numberOfLines={1} className="flex-1 text-[17px] text-foreground">
                        {p.displayName}
                      </Text>
                      <ActionButton label="Unblock" variant="tinted" onPress={() => void unblock(p.id, p.displayName)} />
                    </View>
                  </View>
                ))}
              </Glass>
            )}
          </>
        ) : null}

        <SectionTitle>Your data</SectionTitle>
        <Glass>
          <View className="gap-item p-inset">
            <Text className="text-[15px] leading-[21px] text-foreground">
              Rifi keeps your name, department, year, the journeys you post or join, your messages, and your vehicles. Other verified students see your name, department and year. Your email and vehicle registration number are never shown to them.
            </Text>
            <Text className="text-[15px] leading-[21px] text-foreground">Rifi does not track your location and does not handle payments.</Text>
            {signedIn ? (
              <ActionButton
                label="Delete my account"
                variant="danger"
                busy={deleting}
                onPress={() => confirmAction("Delete your Rifi account?", "Your profile, vehicles, journeys and messages are removed for good. This cannot be undone.", "Delete account", () => void remove())}
              />
            ) : null}
          </View>
        </Glass>
      </View>
    </Screen>
  );
}
