import { useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path, Rect } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { Text } from "@/components/ui/Text";
import { useReduceMotion } from "@/lib/motion";

const BG = "#f5dabf";
const FG = "#6c151e";

const WORDMARK_FONT = Platform.select({
  web: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  default: undefined,
});

/** Crisp four-point sparkle star used as the dot of each lowercase "i" in Rifi. */
function SparkleDot({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        d="M12 1C12.8 7.5 16.5 11.2 23 12C16.5 12.8 12.8 16.5 12 23C11.2 16.5 7.5 12.8 1 12C7.5 11.2 11.2 7.5 12 1Z"
        fill={FG}
      />
    </Svg>
  );
}

/** Font-independent rounded lowercase "i" stem so sparkle alignment matches on every OS & browser. */
function IStem() {
  return (
    <Svg width={15} height={44} viewBox="0 0 15 44" accessibilityElementsHidden importantForAccessibility="no">
      <Rect x={0.5} y={0.5} width={14} height={43} rx={5.5} ry={5.5} fill={FG} />
    </Svg>
  );
}

/** Font-independent rounded bold uppercase "R" matching the IStem weight and baseline. */
function RGlyph() {
  return (
    <Svg width={50} height={64} viewBox="0 0 50 64" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        d="M9 9V55.5M9 9H25C36 9 41 15 41 22.5C41 30 36 35.5 25 35.5H9M25 35.5L40.5 55.5"
        fill="none"
        stroke={FG}
        strokeWidth={13.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Font-independent rounded bold lowercase "f" matching the IStem weight and baseline. */
function FGlyph() {
  return (
    <Svg width={36} height={64} viewBox="0 0 36 64" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        d="M29 9C21 9 18 13.5 18 22V55.5M7.5 26.5H28.5"
        fill="none"
        stroke={FG}
        strokeWidth={13.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Letter({
  char,
  delay,
  sparkle = false,
  isDot = false,
}: {
  char?: string;
  delay: number;
  sparkle?: boolean;
  isDot?: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const y = useSharedValue(reduceMotion ? 0 : 22);
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const scale = useSharedValue(reduceMotion ? 1 : isDot ? 0.2 : 0.85);
  const starScale = useSharedValue(reduceMotion ? 1 : 0);
  const starRot = useSharedValue(reduceMotion ? 0 : -45);

  useEffect(() => {
    if (reduceMotion) return;
    opacity.value = withDelay(delay, withTiming(1, { duration: 190, easing: Easing.out(Easing.cubic) }));
    y.value = withDelay(delay, withSpring(0, { damping: 14, stiffness: 210, mass: 0.75 }));
    scale.value = withDelay(delay, withSpring(1, { damping: 12, stiffness: 200 }));
    if (sparkle) {
      starScale.value = withDelay(
        delay + 110,
        withSequence(
          withSpring(1.22, { damping: 9, stiffness: 240 }),
          withSpring(1, { damping: 12, stiffness: 180 }),
        ),
      );
      starRot.value = withDelay(delay + 110, withSpring(0, { damping: 11, stiffness: 150 }));
    }
  }, [delay, opacity, reduceMotion, scale, sparkle, starRot, starScale, y]);

  const letterStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: y.value }, { scale: scale.value }],
  }));

  const starStyle = useAnimatedStyle(() => ({
    transform: [{ scale: starScale.value }, { rotate: `${starRot.value}deg` }],
  }));

  if (isDot) {
    return (
      <Animated.View style={[styles.dotWrap, letterStyle]}>
        <View style={styles.period} />
      </Animated.View>
    );
  }

  if (sparkle) {
    return (
      <Animated.View style={[styles.sparkleLetterWrap, letterStyle]}>
        <Animated.View style={[styles.sparkleBox, starStyle]}>
          <SparkleDot size={21} />
        </Animated.View>
        <IStem />
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.letterWrap, letterStyle]}>
      {char === "R" ? <RGlyph /> : <FGlyph />}
    </Animated.View>
  );
}

/** Animated full-screen Rifi. logo intro matching the brand reveal video. */
export function SplashIntro() {
  const reduceMotion = useReduceMotion();
  const [visible, setVisible] = useState(true);
  const overlayOpacity = useSharedValue(1);
  const overlayScale = useSharedValue(1);
  const taglineOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const taglineY = useSharedValue(reduceMotion ? 0 : 12);

  useEffect(() => {
    const finish = () => setVisible(false);
    // Safety timer guarantees dismissal on web browsers even if a worklet callback is skipped.
    const safety = setTimeout(finish, reduceMotion ? 900 : 2550);

    if (reduceMotion) {
      overlayOpacity.value = withDelay(
        500,
        withTiming(0, { duration: 250 }, (done) => {
          if (done) scheduleOnRN(finish);
        }),
      );
      return () => clearTimeout(safety);
    }

    taglineOpacity.value = withDelay(760, withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) }));
    taglineY.value = withDelay(760, withSpring(0, { damping: 16, stiffness: 170 }));

    overlayScale.value = withDelay(1950, withTiming(1.06, { duration: 420, easing: Easing.inOut(Easing.cubic) }));
    overlayOpacity.value = withDelay(
      1950,
      withTiming(0, { duration: 400, easing: Easing.inOut(Easing.cubic) }, (done) => {
        if (done) scheduleOnRN(finish);
      }),
    );

    return () => clearTimeout(safety);
  }, [overlayOpacity, overlayScale, reduceMotion, taglineOpacity, taglineY]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    transform: [{ scale: overlayScale.value }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineY.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.overlay,
        Platform.OS === "web" ? ({ position: "fixed" } as object) : null,
        containerStyle,
      ]}
      accessibilityLabel="Rifi"
    >
      <View style={styles.wordmark}>
        <Letter char="R" delay={140} />
        <Letter sparkle delay={260} />
        <Letter char="f" delay={380} />
        <Letter sparkle delay={490} />
        <Letter isDot delay={620} />
      </View>
      <Animated.View style={taglineStyle}>
        <Text allowFontScaling={false} style={[styles.tagline, WORDMARK_FONT ? { fontFamily: WORDMARK_FONT } : null]}>
          Your Ride. Your Route. Our Journey.
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: BG,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
    elevation: 999,
  },
  wordmark: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  letterWrap: {
    alignItems: "center",
    justifyContent: "flex-end",
  },
  sparkleLetterWrap: {
    alignItems: "center",
    justifyContent: "flex-end",
    marginHorizontal: 3,
    paddingBottom: 2,
  },
  sparkleBox: {
    marginBottom: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  glyph: {
    fontSize: 82,
    lineHeight: 88,
    fontWeight: "900",
    color: FG,
    letterSpacing: -2,
  },
  dotWrap: {
    marginLeft: 3,
    marginBottom: 2,
  },
  period: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: FG,
  },
  tagline: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: "600",
    color: FG,
    letterSpacing: 0.1,
    textAlign: "center",
    paddingHorizontal: 20,
  },
});