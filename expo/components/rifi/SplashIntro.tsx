import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { Text } from "@/components/ui/Text";
import { useReduceMotion } from "@/lib/motion";

const BG = "#f5dabf";
const FG = "#6c151e";

/** Crisp four-point sparkle star used as the dot of each lowercase "i" in Rifi. */
function SparkleDot({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        d="M12 1C12.8 7.5 16.5 11.2 23 12C16.5 12.8 12.8 16.5 12 23C11.2 16.5 7.5 12.8 1 12C7.5 11.2 11.2 7.5 12 1Z"
        fill={FG}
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

  return (
    <Animated.View style={[styles.letterWrap, letterStyle]}>
      {sparkle ? (
        <Animated.View style={[styles.sparklePos, starStyle]}>
          <SparkleDot size={19} />
        </Animated.View>
      ) : null}
      <Text allowFontScaling={false} style={styles.glyph}>
        {sparkle ? "ı" : char}
      </Text>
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
    if (reduceMotion) {
      overlayOpacity.value = withDelay(
        500,
        withTiming(0, { duration: 250 }, (done) => {
          if (done) scheduleOnRN(finish);
        }),
      );
      return;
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
    <Animated.View pointerEvents="none" style={[styles.overlay, containerStyle]} accessibilityLabel="Rifi">
      <View style={styles.wordmark}>
        <Letter char="R" delay={140} />
        <Letter sparkle delay={260} />
        <Letter char="f" delay={380} />
        <Letter sparkle delay={490} />
        <Letter isDot delay={620} />
      </View>
      <Animated.View style={taglineStyle}>
        <Text allowFontScaling={false} style={styles.tagline}>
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
    zIndex: 999,
    elevation: 999,
  },
  wordmark: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  letterWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  glyph: {
    fontSize: 82,
    lineHeight: 88,
    fontWeight: "900",
    color: FG,
    letterSpacing: -2,
  },
  sparklePos: {
    position: "absolute",
    top: 4,
    zIndex: 2,
  },
  dotWrap: {
    marginLeft: 3,
    marginBottom: 15,
  },
  period: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: FG,
  },
  tagline: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: "600",
    color: FG,
    letterSpacing: 0.1,
  },
});
