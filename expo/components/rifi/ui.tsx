import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type PressableProps,
  type TextInputProps,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { useAccount } from "@/lib/account";
import type { ListListingsOutput } from "@/lib/api.gen";
import { contributionLabel, departLabel, initials, kindLabel, myRequestLabel, seatsLabel, statusLabel } from "@/lib/format";
import { tempo, useReduceMotion } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { useTone } from "@/lib/tones";
import { cn } from "@/lib/utils";

export type Listing = ListListingsOutput["listings"][number];
export type SymbolName = Parameters<typeof symbolProps>[0];

/** Padding that keeps the last row clear of the tab bar (it floats over content on iPhone). */
export function useTabBottom(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === "ios" ? insets.bottom + 84 : 24;
}

/** Springy press wrapper that gives cards, chips, and buttons crisp tactile feedback. */
export function PressScale({
  children,
  scaleTo = 0.97,
  className,
  style,
  onPressIn,
  onPressOut,
  ...props
}: PressableProps & { children: ReactNode; scaleTo?: number; className?: string }) {
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animated, { maxWidth: "100%" }]}>
      <Pressable
        {...props}
        className={className}
        style={style}
        onPressIn={(e) => {
          if (!reduceMotion && !props.disabled) {
            scale.value = withSpring(scaleTo, { dampingRatio: 0.72, duration: tempo.press });
          }
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          if (!reduceMotion) {
            scale.value = withSpring(1, { dampingRatio: 0.65, duration: tempo.card });
          }
          onPressOut?.(e);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

/** Staggered entrance block respecting Reduce Motion. */
export function RiseIn({ children, index = 0, className }: { children: ReactNode; index?: number; className?: string }) {
  const reduceMotion = useReduceMotion();
  const delay = Math.min(index, 8) * 55;
  return (
    <Animated.View
      className={className}
      entering={
        reduceMotion
          ? undefined
          : FadeInDown.delay(delay).springify().damping(18).stiffness(160).mass(0.9)
      }
    >
      {children}
    </Animated.View>
  );
}

/** Warm wash behind every screen with gently drifting translucent blobs for depth. */
export function Backdrop() {
  const c = useThemeColors();
  const reduceMotion = useReduceMotion();
  const driftA = useSharedValue(0);
  const driftB = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      driftA.value = 0;
      driftB.value = 0;
      return;
    }
    driftA.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 7500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 7500, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
    );
    driftB.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 9200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 9200, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
    );
  }, [driftA, driftB, reduceMotion]);

  const orbA = useAnimatedStyle(() => ({
    transform: [{ translateY: driftA.value * 18 }, { translateX: driftA.value * -10 }],
  }));
  const orbB = useAnimatedStyle(() => ({
    transform: [{ translateY: driftB.value * -20 }, { translateX: driftB.value * 14 }],
  }));

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
      <LinearGradient colors={[c.background, c.secondary, c.background]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <Animated.View style={orbA} className="absolute -right-20 -top-16 h-[260px] w-[260px] rounded-full bg-primary/15" />
      <Animated.View style={orbB} className="absolute -left-24 top-[380px] h-[280px] w-[280px] rounded-full bg-card/70" />
    </View>
  );
}

type ScreenProps = {
  children: ReactNode;
  /** A tab screen pads for the status bar and tab bar itself; a pushed screen sits under its header. */
  tab?: boolean;
  keyboard?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
};

export function Screen({ children, tab = false, keyboard = false, refreshing, onRefresh }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const tabBottom = useTabBottom();
  const scroll = (
    <View className="flex-1 bg-background">
      <Backdrop />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: tab ? insets.top + 12 : 12,
          paddingBottom: tab ? tabBottom : insets.bottom + 24,
          ...(Platform.OS === "web" ? { width: "100%", maxWidth: 520, alignSelf: "center" } : null),
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={c.primary} /> : undefined}
      >
        {children}
      </ScrollView>
    </View>
  );
  if (!keyboard) return scroll;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {scroll}
    </KeyboardAvoidingView>
  );
}

export function Glass({ children, className }: { children: ReactNode; className?: string }) {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  return (
    <View
      className={cn("overflow-hidden rounded-card border-hairline border-primary/20", className)}
      style={{
        shadowColor: c.primary,
        shadowOpacity: dark ? 0.2 : 0.12,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
        elevation: 2,
      }}
    >
      {Platform.OS === "web" ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: dark ? "rgba(42, 23, 25, 0.78)" : "rgba(255, 244, 234, 0.86)" },
          ]}
        />
      ) : (
        <>
          <BlurView tint={dark ? "dark" : "light"} intensity={40} style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" className="absolute inset-0 bg-card/55" />
        </>
      )}
      <View>{children}</View>
    </View>
  );
}

export function Icon({ name, size = 20, tone = "primary" }: { name: SymbolName; size?: number; tone?: "primary" | "muted" | "onPrimary" | "danger" }) {
  const c = useThemeColors();
  const color = tone === "muted" ? c.mutedForeground : tone === "onPrimary" ? c.primaryForeground : tone === "danger" ? c.destructive : c.primary;
  return <SymbolView {...symbolProps(name)} size={size} tintColor={color} />;
}

export function Headline({ children, detail }: { children: string; detail?: string }) {
  const reduceMotion = useReduceMotion();
  return (
    <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(320)} className="mb-margin">
      <Text accessibilityRole="header" className="text-[34px] font-extrabold leading-[40px] tracking-[-0.8px] text-foreground">
        {children}
      </Text>
      {detail ? <Text className="mt-inline text-[15px] leading-[21px] text-muted-foreground">{detail}</Text> : null}
    </Animated.View>
  );
}

export function SectionTitle({ children, action }: { children: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="mb-item mt-group min-h-[44px] flex-row items-center justify-between">
      <Text accessibilityRole="header" className="flex-1 text-[22px] font-bold tracking-[-0.3px] text-foreground">
        {children}
      </Text>
      {action ? (
        <PressScale accessibilityRole="button" onPress={action.onPress} scaleTo={0.94} className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60">
          <Text className="text-[15px] font-semibold text-primary">{action.label}</Text>
        </PressScale>
      ) : null}
    </View>
  );
}

export function Avatar({ name, tone, size = 44 }: { name: string; tone: string; size?: number }) {
  const color = useTone(tone);
  const c = useThemeColors();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: "center", justifyContent: "center" }}
    >
      <Text style={{ color: c.card, fontSize: size * 0.36, fontWeight: "700" }}>{initials(name)}</Text>
    </View>
  );
}

export function Pill({ children, strong = false }: { children: string; strong?: boolean }) {
  return (
    <View className={cn("self-start rounded-full px-item py-inline", strong ? "bg-primary" : "bg-primary/10")}>
      <Text className={cn("text-[13px] font-semibold", strong ? "text-primary-foreground" : "text-primary")}>{children}</Text>
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      scaleTo={0.94}
      className={cn("min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-inset active:opacity-70", selected ? "bg-primary" : "bg-card/70")}
    >
      <Text className={cn("text-[15px] font-semibold", selected ? "text-primary-foreground" : "text-foreground")}>{label}</Text>
    </PressScale>
  );
}

export function Field({ label, hint, className, ...props }: TextInputProps & { label: string; hint?: string }) {
  const c = useThemeColors();
  return (
    <View>
      <Text className="mb-inline text-[13px] font-semibold text-muted-foreground">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.mutedForeground}
        className={cn("min-h-[48px] rounded-control bg-input px-inset py-item text-[17px] text-foreground", className)}
        {...props}
      />
      {hint ? <Text className="mt-inline text-[13px] leading-[18px] text-muted-foreground">{hint}</Text> : null}
    </View>
  );
}

export function Notice({ children, icon = "info.circle" }: { children: string; icon?: SymbolName }) {
  const reduceMotion = useReduceMotion();
  return (
    <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(260)} className="flex-row gap-item rounded-control bg-primary/10 p-item">
      <Icon name={icon} size={18} />
      <Text className="flex-1 text-[13px] leading-[19px] text-foreground">{children}</Text>
    </Animated.View>
  );
}

export function ActionButton({
  label,
  onPress,
  busy = false,
  disabled = false,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  variant?: "primary" | "tinted" | "danger";
}) {
  const c = useThemeColors();
  const off = disabled || busy;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      scaleTo={0.96}
      className={cn(
        "min-h-[50px] flex-row items-center justify-center gap-stack rounded-full px-margin active:opacity-85",
        variant === "primary" ? "bg-primary" : variant === "danger" ? "bg-destructive/15" : "bg-primary/15",
        off && "opacity-50",
      )}
    >
      {busy ? <ActivityIndicator color={variant === "primary" ? c.primaryForeground : c.primary} /> : null}
      <Text
        className={cn(
          "text-[17px] font-semibold",
          variant === "primary" ? "text-primary-foreground" : variant === "danger" ? "text-destructive" : "text-primary",
        )}
      >
        {label}
      </Text>
    </PressScale>
  );
}

export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <RiseIn>
      <Glass>
        <View className="gap-item p-inset">
          <Text className="text-[17px] font-semibold text-foreground">{what} could not be loaded</Text>
          <Text className="text-[15px] leading-[21px] text-muted-foreground">Check your connection and try again.</Text>
          <ActionButton label="Try again" variant="tinted" onPress={onRetry} />
        </View>
      </Glass>
    </RiseIn>
  );
}

export function SkeletonRows({ count = 3 }: { count?: number }) {
  const reduceMotion = useReduceMotion();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 750, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 750, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
  }, [pulse, reduceMotion]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View style={pulseStyle} accessibilityLabel="Loading" className="gap-item">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} className="flex-row items-center gap-item rounded-card bg-card/50 p-inset">
          <View className="h-[44px] w-[44px] rounded-full bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[14px] w-3/4 rounded-full bg-muted" />
            <View className="h-[12px] w-1/2 rounded-full bg-muted" />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

export function EmptyCard({ icon, title, detail, action }: { icon: SymbolName; title: string; detail: string; action?: { label: string; onPress: () => void } }) {
  return (
    <RiseIn>
      <Glass>
        <View className="gap-item p-inset">
          <View className="h-[48px] w-[48px] items-center justify-center rounded-full bg-primary/10">
            <Icon name={icon} size={24} />
          </View>
          <Text className="text-[17px] font-semibold text-foreground">{title}</Text>
          <Text className="text-[15px] leading-[21px] text-muted-foreground">{detail}</Text>
          {action ? <ActionButton label={action.label} variant="tinted" onPress={action.onPress} /> : null}
        </View>
      </Glass>
    </RiseIn>
  );
}

export function SignInCard({ reason }: { reason: string }) {
  return (
    <EmptyCard
      icon="person.circle"
      title="Sign in to Rifi"
      detail={reason}
      action={{ label: "Sign in or create account", onPress: () => router.push("/sign-in") }}
    />
  );
}

export function VerifyCard() {
  const { refresh } = useAccount();
  return (
    <EmptyCard
      icon="envelope"
      title="Confirm your email to get verified"
      detail="Journeys are shared only between verified students. Enter the 6-digit code sent to your email inside the app, then check again."
      action={{ label: "Check again", onPress: () => void refresh() }}
    />
  );
}

/** Shows its children only to a signed-in (and, when asked, verified) student. */
export function Gated({ children, reason, verified = false }: { children: ReactNode; reason: string; verified?: boolean }) {
  const a = useAccount();
  if (a.loading) return <SkeletonRows />;
  if (!a.signedIn) return <SignInCard reason={reason} />;
  if (a.meFailed && !a.me) return <LoadFailed what="Your profile" onRetry={() => void a.refresh()} />;
  if (!a.me) return <SkeletonRows />;
  if (verified && !a.verified) return <VerifyCard />;
  return <>{children}</>;
}

/** One journey as a row on glass: who, the route, when, seats and what it would cost. */
export function ListingCard({ listing, badge, index = 0 }: { listing: Listing; badge?: string; index?: number }) {
  const mine = myRequestLabel(listing.kind, listing.myRequestStatus);
  const closed = listing.status !== "open" && listing.status !== "forming";
  return (
    <RiseIn index={index}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={`${kindLabel(listing.kind, listing.transport)} from ${listing.origin} to ${listing.destination}, ${departLabel(listing.departAt)}`}
        onPress={() => router.push({ pathname: "/listing/[id]", params: { id: listing.id } })}
        scaleTo={0.975}
        className="active:opacity-90"
      >
        <Glass>
          <View className="gap-item p-inset">
            <View className="flex-row items-center gap-item">
              <Avatar name={listing.owner.displayName} tone={listing.owner.avatarTone} />
              <View className="flex-1">
                <Text numberOfLines={1} className="text-[17px] font-semibold text-foreground">
                  {listing.isMine ? "You" : listing.owner.displayName}
                </Text>
                <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
                  {kindLabel(listing.kind, listing.transport)} · {departLabel(listing.departAt)}
                </Text>
              </View>
              <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-primary">
                <Icon name="arrow.right" size={16} tone="onPrimary" />
              </View>
            </View>
            <View className="flex-row items-center gap-stack">
              <Text numberOfLines={1} className="shrink text-[17px] font-bold text-foreground">
                {listing.origin}
              </Text>
              <Icon name="arrow.right" size={14} tone="muted" />
              <Text numberOfLines={1} className="shrink text-[17px] font-bold text-foreground">
                {listing.destination}
              </Text>
            </View>
            <View className="flex-row flex-wrap items-center gap-stack">
              <Pill strong={closed}>{closed ? statusLabel(listing.status) : seatsLabel(listing)}</Pill>
              {listing.contributionAmount !== null ? <Pill>{contributionLabel(listing)}</Pill> : null}
              {badge ? <Pill strong>{badge}</Pill> : null}
            </View>
            {mine ? <Text className="text-[13px] font-semibold text-primary">{mine}</Text> : null}
          </View>
        </Glass>
      </PressScale>
    </RiseIn>
  );
}

export function Row({ icon, title, detail, onPress, danger = false }: { icon: SymbolName; title: string; detail?: string; onPress: () => void; danger?: boolean }) {
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={title} onPress={onPress} scaleTo={0.985} className="min-h-[60px] flex-row items-center gap-item px-inset py-item active:bg-primary/10">
      <Icon name={icon} size={20} tone={danger ? "danger" : "primary"} />
      <View className="flex-1">
        <Text className={cn("text-[17px] text-foreground", danger && "text-destructive")}>{title}</Text>
        {detail ? <Text className="text-[13px] leading-[18px] text-muted-foreground">{detail}</Text> : null}
      </View>
      <Icon name="chevron.right" size={16} tone="muted" />
    </PressScale>
  );
}

export function Divider() {
  return <View className="ml-[48px] mr-inset h-hairline bg-primary/20" />;
}
