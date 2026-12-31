import { router } from "expo-router";
import { View } from "react-native";

import { Avatar, Divider, Gated, Glass, Headline, Pill, RiseIn, Row, Screen } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useAccount } from "@/lib/account";
import { confirmAction } from "@/lib/confirm";
import { signOut } from "@/lib/supabase-auth";

export default function Profile() {
  const { me, email, verified } = useAccount();
  return (
    <Screen tab>
      <Headline>Profile</Headline>
      <Gated reason="Sign in to set up your student profile, vehicles and safety settings.">
        {me ? (
          <View className="gap-item">
            <RiseIn index={0}>
              <Glass>
                <View className="flex-row items-center gap-item p-inset">
                  <Avatar name={me.displayName} tone={me.avatarTone} size={64} />
                  <View className="flex-1 gap-inline">
                    <Text numberOfLines={1} className="text-[22px] font-bold text-foreground">
                      {me.displayName}
                    </Text>
                    <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
                      {[me.department, me.yearOfStudy ? `Year ${me.yearOfStudy}` : null, me.campusName].filter(Boolean).join(" · ") || email || ""}
                    </Text>
                    <Pill strong={verified}>{verified ? "Verified student" : me.accountStatus === "suspended" ? "Account suspended" : "Email not confirmed"}</Pill>
                  </View>
                </View>
              </Glass>
            </RiseIn>
            <RiseIn index={1}>
              <Glass>
                <Row icon="pencil" title="Edit profile" detail="Name, department, year and colour" onPress={() => router.push("/edit-profile")} />
                <Divider />
                <Row icon="car" title="My vehicles" detail={me.vehicles.length === 0 ? "Add a bike, scooty or car to offer rides" : `${me.vehicles.length} saved`} onPress={() => router.push("/vehicles")} />
                <Divider />
                <Row icon="bell" title="Notifications" onPress={() => router.push("/notifications")} />
                <Divider />
                <Row icon="tram" title="Transit connections" onPress={() => router.push("/transit")} />
              </Glass>
            </RiseIn>
            <RiseIn index={2}>
              <Glass>
                <Row icon="shield" title="Safety and privacy" detail="SOS help, blocked students, your data" onPress={() => router.push("/safety")} />
                <Divider />
                <Row icon="flag" title="Report a problem" onPress={() => router.push("/report")} />
                {me.isModerator ? (
                  <>
                    <Divider />
                    <Row icon="checkmark.circle" title="Moderation queue" detail="Review verifications, vehicles and reports" onPress={() => router.push("/moderation")} />
                  </>
                ) : null}
              </Glass>
            </RiseIn>
            <RiseIn index={3}>
              <Glass>
                <Row
                  icon="rectangle.portrait.and.arrow.right"
                  title="Sign out"
                  detail={email ?? undefined}
                  danger
                  onPress={() => confirmAction("Sign out of Rifi?", "You can sign in again at any time.", "Sign out", () => void signOut())}
                />
              </Glass>
            </RiseIn>
          </View>
        ) : null}
      </Gated>
    </Screen>
  );
}
