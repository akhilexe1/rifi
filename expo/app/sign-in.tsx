import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { ActionButton, Field, Glass, Headline, Notice, RiseIn, Screen } from "@/components/rifi/ui";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/lib/account";
import { signIn } from "@/lib/supabase-auth";

function authMessage(error: unknown, fallback: string): string {
  const code = (error as { code?: string } | null)?.code ?? "";
  const msg = ((error as { message?: string } | null)?.message ?? "").toLowerCase();
  if (code === "invalid_credentials") return "That email and password do not match an account.";
  if (code === "email_not_confirmed") return "Your email is not confirmed yet. Enter the 6-digit code sent to your email.";
  if (code === "user_already_exists") return "An account with this email already exists. Sign in instead.";
  if (code === "weak_password") return "Choose a stronger password, at least 8 characters.";
  if (code === "over_email_send_rate_limit") return "Too many emails were sent just now. Wait a few minutes and try again.";
  if (code === "otp_expired" || msg.includes("expired")) return "That code has expired. Tap resend to get a new 6-digit code.";
  if (msg.includes("invalid") && (msg.includes("token") || msg.includes("otp"))) return "That 6-digit code is incorrect. Check your email and try again.";
  return fallback;
}

export default function SignIn() {
  const { signedIn, refresh } = useAccount();
  const toast = useToast();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const mail = email.trim().toLowerCase();
  const digits = otp.replace(/\D/g, "").slice(0, 6);
  const ready = /^\S+@\S+\.\S+$/.test(mail) && password.length >= 8 && (mode === "in" || name.trim().length >= 2);
  const otpReady = digits.length === 6;

  const enter = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await signIn(mail, password);
      router.back();
    } catch (e) {
      const code = (e as { code?: string } | null)?.code ?? "";
      if (code === "email_not_confirmed") {
        setAwaitingOtp(true);
        setOtp("");
        setProblem("Enter the 6-digit verification code sent to your email.");
        void supabase.auth.resend({ type: "signup", email: mail }).catch(() => undefined);
      } else {
        setProblem(authMessage(e, "Sign-in did not go through. Check your connection and try again."));
      }
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: mail,
        password,
        options: { data: { display_name: name.trim() } },
      });
      if (error) throw error;
      // An address that already has an account answers with no identities and sends no email.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setProblem("An account with this email already exists. Sign in instead.");
        setMode("in");
      } else if (data.session) {
        await refresh();
        router.back();
      } else {
        setOtp("");
        setAwaitingOtp(true);
      }
    } catch (e) {
      setProblem(authMessage(e, "The account could not be created. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    if (!otpReady) return;
    setBusy(true);
    setProblem(null);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: mail,
        token: digits,
        type: "signup",
      });
      if (error) throw error;
      if (data.session) {
        await refresh();
      } else if (password.length >= 8) {
        await signIn(mail, password);
      }
      toast.show({ message: "Email verified — welcome to Rifi!" });
      router.back();
    } catch (e) {
      setProblem(authMessage(e, "Could not verify that code. Check the 6 digits and try again."));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setResending(true);
    setProblem(null);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: mail });
      toast.show({
        message: error
          ? authMessage(error, "The code could not be sent again. Try in a minute.")
          : "A new 6-digit code was sent",
      });
    } finally {
      setResending(false);
    }
  };

  if (signedIn) {
    return (
      <Screen>
        <Headline detail="Your account is ready.">You are signed in</Headline>
        <ActionButton label="Continue" onPress={() => router.back()} />
      </Screen>
    );
  }

  if (awaitingOtp) {
    return (
      <Screen keyboard>
        <Headline detail={`Enter the 6-digit code we sent to ${mail}.`}>Verify your email</Headline>
        <RiseIn>
          <Glass>
            <View className="gap-item p-inset">
              <Text className="text-[15px] leading-[22px] text-foreground">
                Check your inbox (and spam folder) for a 6-digit code from Rifi. You stay right inside the app — no browser needed.
              </Text>
              <Field
                label="6-digit verification code"
                value={digits}
                onChangeText={(value) => setOtp(value.replace(/\D/g, "").slice(0, 6))}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                className="text-center text-[24px] font-bold tracking-[8px]"
              />
              {problem ? <Notice icon="exclamationmark.triangle">{problem}</Notice> : null}
              <ActionButton label="Verify & sign in" onPress={() => void verifyCode()} busy={busy} disabled={!otpReady} />
              <ActionButton label="Resend 6-digit code" variant="tinted" busy={resending} onPress={() => void resend()} />
              <ActionButton
                label="Use a different email"
                variant="tinted"
                onPress={() => {
                  setAwaitingOtp(false);
                  setOtp("");
                  setProblem(null);
                }}
              />
            </View>
          </Glass>
        </RiseIn>
      </Screen>
    );
  }

  return (
    <Screen keyboard>
      <Headline detail="For CMR College students. Verify right inside the app with a 6-digit email code.">
        {mode === "in" ? "Welcome back" : "Join Rifi"}
      </Headline>
      <RiseIn>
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
              {mode === "up" ? (
                <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={60} />
              ) : null}
              <Field
                label="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
              />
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
              <ActionButton
                label={mode === "in" ? "Sign in" : "Create account"}
                onPress={() => void (mode === "in" ? enter() : create())}
                busy={busy}
                disabled={!ready}
              />
            </View>
          </Glass>
        </View>
      </RiseIn>
    </Screen>
  );
}
