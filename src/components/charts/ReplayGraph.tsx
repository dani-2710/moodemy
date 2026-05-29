import React from 'react';
import { StyleSheet, View, Text, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle, G, Line } from 'react-native-svg';
import { AnalyticsSnapshot } from '../../types';

interface ReplayGraphProps {
  data: AnalyticsSnapshot[];
  activeIndex: number;
  height?: number;
}

const { width: screenWidth } = Dimensions.get('window');

export const ReplayGraph: React.FC<ReplayGraphProps> = ({
  data = [],
  activeIndex,
  height = 180,
}) => {
  const chartWidth = screenWidth - 72;

  if (data.length < 2) {
    return (
      <View style={[styles.emptyContainer, { height }]}>
        <Text style={styles.emptyText}>No historical data available for this session</Text>
      </View>
    );
  }

  const maxVal = Math.max(
    ...data.map((d) => Math.max(d.engaged_count, d.neutral_count, d.bored_count, d.confused_count)),
    5
  );

  const getPoints = (key: 'engaged_count' | 'neutral_count' | 'bored_count' | 'confused_count') => {
    return data.map((d, index) => {
      const x = (index / (data.length - 1)) * chartWidth;
      const y = height - (d[key] / maxVal) * (height - 20) - 10;
      return { x, y };
    });
  };

  const getCurvePath = (points: { x: number; y: number }[]) => {
    if (points.length === 0) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX1 = p0.x + (p1.x - p0.x) / 2;
      const cpY1 = p0.y;
      const cpX2 = p0.x + (p1.x - p0.x) / 2;
      const cpY2 = p1.y;
      d += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const engagedPoints = getPoints('engaged_count');
  const neutralPoints = getPoints('neutral_count');
  const boredPoints = getPoints('bored_count');
  const confusedPoints = getPoints('confused_count');

  // Active highlighted index coordinates
  const currentIndex = Math.min(Math.max(0, activeIndex), data.length - 1);
  const activeX = (currentIndex / (data.length - 1)) * chartWidth;

  const activeEngaged = engagedPoints[currentIndex];
  const activeConfused = confusedPoints[currentIndex];
  const activeBored = boredPoints[currentIndex];
  const activeNeutral = neutralPoints[currentIndex];

  return (
    <View style={styles.container}>
      <View style={[styles.chartWrapper, { height }]}>
        <View style={styles.yGrid}>
          <Text style={styles.gridLabel}>{Math.round(maxVal)}</Text>
          <Text style={styles.gridLabel}>{Math.round(maxVal * 0.5)}</Text>
          <Text style={styles.gridLabel}>0</Text>
        </View>

        <View style={styles.svgContainer}>
          <Svg width={chartWidth} height={height}>
            {/* Horizontal Grid lines */}
            <Line x1="0" y1="10" x2={chartWidth} y2="10" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            <Line x1="0" y1={height / 2} x2={chartWidth} y2={height / 2} stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            <Line x1="0" y1={height - 10} x2={chartWidth} y2={height - 10} stroke="rgba(255,255,255,0.04)" strokeWidth="1" />

            {/* Path Curves */}
            <Path d={getCurvePath(neutralPoints)} fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6" />
            <Path d={getCurvePath(boredPoints)} fill="none" stroke="#F59E0B" strokeWidth="2.5" opacity="0.8" />
            <Path d={getCurvePath(confusedPoints)} fill="none" stroke="#EF4444" strokeWidth="2.5" opacity="0.8" />
            <Path d={getCurvePath(engagedPoints)} fill="none" stroke="#10B981" strokeWidth="2.5" opacity="0.8" />

            {/* Replay Scrubbing Dotted Tracking Indicator Line */}
            <Line
              x1={activeX}
              y1="0"
              x2={activeX}
              y2={height}
              stroke="#8B5CF6"
              strokeWidth="2"
              strokeDasharray="4 4"
            />

            {/* Glowing active node circles on path crossing point */}
            {activeNeutral && <Circle cx={activeX} cy={activeNeutral.y} r="4" fill="#64748B" />}
            {activeBored && (
              <G>
                <Circle cx={activeX} cy={activeBored.y} r="7" fill="#F59E0B" fillOpacity="0.25" />
                <Circle cx={activeX} cy={activeBored.y} r="4.5" fill="#F59E0B" stroke="#090514" strokeWidth="1.5" />
              </G>
            )}
            {activeConfused && (
              <G>
                <Circle cx={activeX} cy={activeConfused.y} r="7" fill="#EF4444" fillOpacity="0.25" />
                <Circle cx={activeX} cy={activeConfused.y} r="4.5" fill="#EF4444" stroke="#090514" strokeWidth="1.5" />
              </G>
            )}
            {activeEngaged && (
              <G>
                <Circle cx={activeX} cy={activeEngaged.y} r="7" fill="#10B981" fillOpacity="0.25" />
                <Circle cx={activeX} cy={activeEngaged.y} r="4.5" fill="#10B981" stroke="#090514" strokeWidth="1.5" />
              </G>
            )}
          </Svg>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  chartWrapper: {
    flexDirection: 'row',
    width: '100%',
  },
  yGrid: {
    justifyContent: 'space-between',
    height: '100%',
    paddingVertical: 10,
    width: 24,
    alignItems: 'center',
  },
  gridLabel: {
    color: 'rgba(255, 255, 255, 0.25)',
    fontSize: 10,
    fontWeight: '600',
  },
  svgContainer: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.015)',
    borderRadius: 16,
    overflow: 'hidden',
  },
  emptyContainer: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 16,
  },
  emptyText: {
    color: 'rgba(255, 255, 255, 0.3)',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default ReplayGraph;
