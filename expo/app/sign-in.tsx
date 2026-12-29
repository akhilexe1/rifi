import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { ActionButton, Field, Glass, Headline, Notice, Screen } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/lib/account";
import { signIn } from "@/lib/supabase-auth";

function authMessage(error: unknown, fallback: string): string {
  const code = (error as { code?: string } | null)?.code ?? "";
  if (code === "invalid_credentials") return "That email and password do not match an account.";
  if (code === "email_not_confirmed") return "Your email is not confirmed yet. Open the link in the email Rifi sent you.";
  if (code === "user_already_exists") return "An account with this email already exists. Sign in instead.";
  if (code === "weak_password") return "Choose a stronger password, at least 8 characters.";
  if (code === "over_email_send_rate_limit") return "Too many emails were sent just now. Wait a few minutes and try again.";
  return fallback;
}

export default function SignIn() {
  const { signedIn } = useAccount();
  const toast = useToast();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const mail = email.trim().toLowerCase();
  const ready = /^\S+@\S+\.\S+$/.test(mail) && password.length >= 8 && (mode === "in" || name.trim().length >= 2);

  const enter = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await signIn(mail, password);
      router.back();
    } catch (e) {
      setProblem(authMessage(e, "Sign-in did not go through. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const { data, error } = await supabase.auth.signUp({ email: mail, password, options: { data: { display_name: name.trim() } } });
      if (error) throw error;
      // An address that already has an account answers with no identities and sends no email.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setProblem("An account with this email already exists. Sign in instead.");
        setMode("in");
      } else if (data.session) router.back();
      else setSent(true);
    } catch (e) {
      setProblem(authMessage(e, "The account could not be created. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    const { error } = await supabase.auth.resend({ type: "signup", email: mail });
    toast.show({ message: error ? authMessage(error, "The email could not be sent again. Try in a minute.") : "Confirmation email sent again" });
  };

  if (signedIn) {
    return (
      <Screen>
        <Headline detail="Your account is ready.">You are signed in</Headline>
        <ActionButton label="Continue" onPress={() => router.back()} />
      </Screen>
    );
  }

  if (sent) {
    return (
      <Screen>
        <Headline detail={`We sent a confirmation email to ${mail}.`}>Confirm your email</Headline>
        <Glass>
          <View className="gap-item p-inset">
            <Text className="text-[17px] leading-[24px] text-foreground">
              Open the link in that email. Your account, and any vehicle you add, is verified as soon as the email is confirmed. Then come back here and sign in.
            </Text>
            {problem ? <Notice icon="exclamationmark.triangle">{problem}</Notice> : null}
            <ActionButton label="I confirmed — sign me in" onPress={() => void enter()} busy={busy} />
            <ActionButton label="Send the email again" variant="tinted" onPress={() => void resend()} />
            <ActionButton label="Use a different email" variant="tinted" onPress={() => setSent(false)} />
          </View>
        </Glass>
      </Screen>
    );
  }

  return (
    <Screen keyboard>
      <Headline detail="For CMR College students. Your account is verified once your email is confirmed.">{mode === "in" ? "Welcome back" : "Join Rifi"}</Headline>
      <View className="gap-item">
        <SegmentedControl
          options={[
            { label: "Sign in", value: "in" },
            { label: "Create account", value: "up" },
          ]}
          value={mode}
          onChange={(m) => {
            setMode(m);
            setProblem(null);
          }}
        />
        <Glass>
          <View className="gap-item p-inset">
            {mode === "up" ? <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={60} /> : null}
            <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              textContentType={mode === "in" ? "password" : "newPassword"}
              {...(mode === "up" ? { hint: "At least 8 characters." } : {})}
            />
            {problem ? <Notice icon="exclamationmark.triangle">{problem}</Notice> : null}
            <ActionButton label={mode === "in" ? "Sign in" : "Create account"} onPress={() => void (mode === "in" ? enter() : create())} busy={busy} disabled={!ready} />
          </View>
        </Glass>
      </View>
    </Screen>
  );
}
