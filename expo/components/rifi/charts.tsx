import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { Text } from "@/components/ui/Text";
import { useThemeColors } from "@/lib/theme";

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  let d = `M ${points[0]!.x} ${points[0]!.y}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const mid = (a.x + b.x) / 2;
    d += ` C ${mid} ${a.y}, ${mid} ${b.y}, ${b.x} ${b.y}`;
  }
  return d;
}

/** A smooth line over a soft fill, with one label under each point. */
export function LineChart({ values, labels, height = 120, summary }: { values: number[]; labels: string[]; height?: number; summary: string }) {
  const c = useThemeColors();
  const [width, setWidth] = useState(0);
  const pad = 10;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  const points = values.map((v, i) => ({ x: pad + i * step, y: pad + (height - pad * 2) * (1 - v / max) }));
  const line = smoothPath(points);
  const last = points[points.length - 1];
  const first = points[0];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && first && last ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="rifiFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.primary} stopOpacity={0.28} />
              <Stop offset="1" stopColor={c.primary} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={`${line} L ${last.x} ${height} L ${first.x} ${height} Z`} fill="url(#rifiFill)" />
          <Path d={line} stroke={c.primary} strokeWidth={3} strokeLinecap="round" fill="none" />
          {points.map((p, i) => (
            <Circle key={i} cx={p.x} cy={p.y} r={i === 0 ? 5 : 3} fill={i === 0 ? c.primary : c.card} stroke={c.primary} strokeWidth={2} />
          ))}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
      <View className="mt-inline flex-row justify-between">
        {labels.map((label, i) => (
          <Text key={i} className="w-[36px] text-center text-[13px] text-muted-foreground">
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** A small trend line with no axes, for a card that already states its number. */
export function Sparkline({ values, width = 84, height = 32 }: { values: number[]; width?: number; height?: number }) {
  const c = useThemeColors();
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? (width - 6) / (values.length - 1) : 0;
  const points = values.map((v, i) => ({ x: 3 + i * step, y: 3 + (height - 6) * (1 - v / max) }));
  return (
    <View accessibilityElementsHidden importantForAccessibility="no">
      <Svg width={width} height={height}>
        <Path d={smoothPath(points)} stroke={c.primary} strokeWidth={2.5} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}
