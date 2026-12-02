import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { formatGrams } from '@/lib/nutrition';
import * as tokens from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const CHART_HEIGHT = 176;
/** Room under the bars for the weekday initials. */
const LABEL_BAND = 28;
/** Headroom above the tallest bar, so nothing clips. */
const TOP_PAD = 12;
/** Right margin that holds the "Goal 140 g" label beside the dashed line. */
const GOAL_LABEL_WIDTH = 88;
const BAR_RADIUS = 6;
/** Share of each day's slot that the bar fills. */
const BAR_FILL = 0.56;
const MAX_BAR_WIDTH = 28;
/** Bars and the goal line share this headroom, so the tallest value sits just under the top. */
const HEADROOM = 1.15;

export type ProteinBar = {
  key: string;
  /** One letter under the bar. */
  initial: string;
  /** Short weekday name, for the accessible summary. */
  label: string;
  grams: number;
  isToday: boolean;
};

export type ProteinChartProps = {
  /** Oldest first. */
  bars: ProteinBar[];
  goal: number;
};

/** Seven protein bars with a dashed goal line. The chart measures its width on layout. */
export function ProteinChart({ bars, goal }: ProteinChartProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(Math.round(event.nativeEvent.layout.width));
  };

  const plotWidth = Math.max(0, width - GOAL_LABEL_WIDTH);
  const plotHeight = CHART_HEIGHT - LABEL_BAND - TOP_PAD;
  const slot = bars.length > 0 ? plotWidth / bars.length : 0;
  const barWidth = Math.min(MAX_BAR_WIDTH, slot * BAR_FILL);
  const scaleMax = Math.max(goal, ...bars.map((bar) => bar.grams), 1) * HEADROOM;
  const heightOf = (grams: number) => (grams / scaleMax) * plotHeight;
  const goalY = TOP_PAD + plotHeight - heightOf(goal);
  const labelSize = tokens.type.footnote.fontSize;

  const summary = `Protein by day: ${bars.map((bar) => `${bar.label} ${formatGrams(bar.grams)} g`).join(', ')}. Goal ${goal} g.`;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary} onLayout={onLayout} style={styles.wrap}>
      {width > 0 ? (
        <Svg width={width} height={CHART_HEIGHT}>
          {bars.map((bar, index) => {
            if (bar.grams <= 0) return null;
            const height = heightOf(bar.grams);
            return (
              <Rect
                key={bar.key}
                x={index * slot + (slot - barWidth) / 2}
                y={TOP_PAD + plotHeight - height}
                width={barWidth}
                height={height}
                rx={BAR_RADIUS}
                ry={BAR_RADIUS}
                fill={colors.protein}
              />
            );
          })}
          <Line
            x1={0}
            x2={plotWidth}
            y1={goalY}
            y2={goalY}
            stroke={colors.inkSecondary}
            strokeWidth={1}
            strokeDasharray={[4, 4]}
          />
          <SvgText x={plotWidth + 8} y={goalY + 4} fill={colors.inkSecondary} fontSize={labelSize}>
            {`Goal ${goal} g`}
          </SvgText>
          {bars.map((bar, index) => (
            <SvgText
              key={`${bar.key}-initial`}
              x={index * slot + slot / 2}
              y={CHART_HEIGHT - 6}
              textAnchor="middle"
              fill={bar.isToday ? colors.ink : colors.inkSecondary}
              fontSize={labelSize}
              fontWeight={bar.isToday ? tokens.type.label.fontWeight : undefined}
            >
              {bar.initial}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: CHART_HEIGHT,
    width: '100%',
  },
});
