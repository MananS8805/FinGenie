import { useEffect, useMemo, useState } from "react";
import { LayoutChangeEvent, StyleSheet, View, useColorScheme } from "react-native";
import {
  Canvas,
  RoundedRect,
  Text as SkiaText,
  matchFont,
} from "@shopify/react-native-skia";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import {
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { Colors, Radius, Spacing } from "../../core/theme";

interface TiltBarChartProps {
  data: Array<{
    label: string;
    value: number;
    color: string;
  }>;
  height?: number;
  showValues?: boolean;
}

function withOpacity(color: string, alphaHex: string): string {
  if (color.startsWith("#") && color.length === 7) {
    return `${color}${alphaHex}`;
  }
  return color;
}

export default function TiltBarChart({
  data,
  height = 120,
  showValues = false,
}: TiltBarChartProps) {
  const scheme = useColorScheme();
  const [width, setWidth] = useState(0);
  const [selectedBar, setSelectedBar] = useState<number | null>(null);
  const [animationTick, setAnimationTick] = useState(0);

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withSpring(1, {
      damping: 15,
      mass: 0.8,
      stiffness: 140,
    });
  }, [data, progress]);

  useAnimatedReaction(
    () => progress.value,
    (value) => {
      runOnJS(setAnimationTick)(value);
    },
    [progress]
  );

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  const font = useMemo(
    () =>
      matchFont({
        fontFamily: "Arial",
        fontSize: 11,
      }),
    []
  );

  const valueFont = useMemo(
    () =>
      matchFont({
        fontFamily: "Arial",
        fontSize: 12,
      }),
    []
  );

  const chart = useMemo(() => {
    const safeLen = Math.max(data.length, 1);
    const chartHeight = height;
    const bottomPad = 26;
    const topPad = 14;
    const drawableHeight = Math.max(chartHeight - topPad - bottomPad, 1);
    const maxValue = Math.max(...data.map((d) => d.value), 1);
    const barSlot = width > 0 ? width / safeLen : 0;
    const barWidth = barSlot * 0.62;

    const bars = data.map((item, index) => {
      const ratio = item.value / maxValue;
      const animatedRatio = ratio * animationTick;
      const barHeight = Math.max(drawableHeight * animatedRatio, 0);
      const x = index * barSlot + (barSlot - barWidth) / 2;
      const y = chartHeight - bottomPad - barHeight;
      const isSelected = selectedBar === index;

      return {
        ...item,
        barHeight,
        x,
        y,
        width: barWidth,
        isSelected,
      };
    });

    return {
      bars,
      bottomPad,
      chartHeight,
      drawableHeight,
      maxValue,
      barSlot,
      totalHeight: chartHeight + 20,
    };
  }, [animationTick, data, height, selectedBar, width]);

  const tapGesture = useMemo(
    () =>
      Gesture.Tap().onEnd((event) => {
        if (chart.barSlot <= 0 || data.length === 0) return;
        const barIndex = Math.floor(event.x / chart.barSlot);
        if (barIndex < 0 || barIndex >= data.length) return;
        runOnJS(setSelectedBar)(barIndex);
      }),
    [chart.barSlot, data.length]
  );

  const labelColor = scheme === "dark" ? Colors.t1 : Colors.t2;

  return (
    <View onLayout={onLayout} style={styles.container}>
      {width > 0 ? (
        <GestureDetector gesture={tapGesture}>
          <Canvas style={{ height: chart.totalHeight, width }}>
            {chart.bars.map((bar, index) => (
              <RoundedRect
                color={bar.isSelected ? bar.color : withOpacity(bar.color, "CC")}
                key={`bar-${bar.label}-${index}`}
                r={Radius.sm}
                x={bar.x}
                y={bar.y}
                width={bar.width}
                height={bar.barHeight}
              />
            ))}

            {chart.bars.map((bar, index) => (
              <RoundedRect
                color={bar.color}
                key={`bar-top-${bar.label}-${index}`}
                r={Radius.sm}
                x={bar.x}
                y={bar.y}
                width={bar.width}
                height={2}
              />
            ))}

            {chart.bars.map((bar, index) => (
              <SkiaText
                color={labelColor}
                font={font}
                key={`label-${bar.label}-${index}`}
                text={bar.label}
                x={bar.x + bar.width * 0.2}
                y={chart.chartHeight - 8}
              />
            ))}

            {showValues && selectedBar !== null && chart.bars[selectedBar] ? (
              <SkiaText
                color={Colors.t0}
                font={valueFont}
                text={chart.bars[selectedBar].value.toLocaleString("en-IN")}
                x={chart.bars[selectedBar].x}
                y={Math.max(chart.bars[selectedBar].y - Spacing.sm, 12)}
              />
            ) : null}
          </Canvas>
        </GestureDetector>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
});
