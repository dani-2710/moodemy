import React from 'react';
import { StyleSheet, View, Text, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle, G, Line } from 'react-native-svg';
import { AnalyticsSnapshot } from '../../types';

interface LivePulseGraphProps {
  data: AnalyticsSnapshot[];
  height?: number;
}

const { width: screenWidth } = Dimensions.get('window');

export const LivePulseGraph: React.FC<LivePulseGraphProps> = ({
  data = [],
  height = 200,
}) => {
  const chartWidth = screenWidth - 72; // Accounting for screen padding and Y axis labels

  if (data.length < 2) {
    return (
      <View style={[styles.emptyContainer, { height }]}>
        <Text style={styles.emptyText}>Waiting for real-time reactions to pulse...</Text>
      </View>
    );
  }

  // Get max values for Y scaling
  const maxVal = Math.max(
    ...data.map((d) => Math.max(d.engaged_count, d.neutral_count, d.bored_count, d.confused_count)),
    5 // Enforce minimum Y grid height of 5 participants
  );

  // Generate SVG coordinates for a given mood key
  const getPoints = (key: 'engaged_count' | 'neutral_count' | 'bored_count' | 'confused_count') => {
    return data.map((d, index) => {
      const x = (index / (data.length - 1)) * chartWidth;
      // SVG Y starts at top, so invert coordinate
      const y = height - (d[key] / maxVal) * (height - 20) - 10;
      return { x, y };
    });
  };

  // Convert coordinate points to an SVG Bezier Curve path string
  const getCurvePath = (points: { x: number; y: number }[]) => {
    if (points.length === 0) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      // Control points for smooth bezier curve
      const cpX1 = p0.x + (p1.x - p0.x) / 2;
      const cpY1 = p0.y;
      const cpX2 = p0.x + (p1.x - p0.x) / 2;
      const cpY2 = p1.y;
      d += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const getGradientPath = (points: { x: number; y: number }[]) => {
    const curve = getCurvePath(points);
    if (!curve) return '';
    return `${curve} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;
  };

  const engagedPoints = getPoints('engaged_count');
  const neutralPoints = getPoints('neutral_count');
  const boredPoints = getPoints('bored_count');
  const confusedPoints = getPoints('confused_count');

  // Take the last item to render a glowing dot on the chart end
  const lastEngaged = engagedPoints[engagedPoints.length - 1];
  const lastConfused = confusedPoints[confusedPoints.length - 1];
  const lastBored = boredPoints[boredPoints.length - 1];
  const lastNeutral = neutralPoints[neutralPoints.length - 1];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Real-time Activity Timeline</Text>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.indicator, { backgroundColor: '#10B981' }]} />
            <Text style={styles.legendText}>Engaged</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.indicator, { backgroundColor: '#EF4444' }]} />
            <Text style={styles.legendText}>Confused</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.indicator, { backgroundColor: '#F59E0B' }]} />
            <Text style={styles.legendText}>Bored</Text>
          </View>
        </View>
      </View>

      <View style={[styles.chartWrapper, { height }]}>
        {/* Y Axis Grid Lines */}
        <View style={styles.yGrid}>
          <Text style={styles.gridLabel}>{Math.round(maxVal)}</Text>
          <Text style={styles.gridLabel}>{Math.round(maxVal * 0.5)}</Text>
          <Text style={styles.gridLabel}>0</Text>
        </View>

        <View style={styles.svgContainer}>
          <Svg width={chartWidth} height={height}>
            <Defs>
              <LinearGradient id="engagedGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#10B981" stopOpacity="0.25" />
                <Stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
              </LinearGradient>
              <LinearGradient id="confusedGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#EF4444" stopOpacity="0.25" />
                <Stop offset="100%" stopColor="#EF4444" stopOpacity="0.0" />
              </LinearGradient>
              <LinearGradient id="boredGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.25" />
                <Stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
              </LinearGradient>
            </Defs>

            {/* Horizontal Grid lines */}
            <Line x1="0" y1="10" x2={chartWidth} y2="10" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            <Line x1="0" y1={height / 2} x2={chartWidth} y2={height / 2} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            <Line x1="0" y1={height - 10} x2={chartWidth} y2={height - 10} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />

            {/* Area Fills */}
            <Path d={getGradientPath(engagedPoints)} fill="url(#engagedGrad)" />
            <Path d={getGradientPath(boredPoints)} fill="url(#boredGrad)" />
            <Path d={getGradientPath(confusedPoints)} fill="url(#confusedGrad)" />

            {/* Stroke Lines */}
            <Path d={getCurvePath(neutralPoints)} fill="none" stroke="#64748B" strokeWidth="2" strokeDasharray="4 4" />
            <Path d={getCurvePath(boredPoints)} fill="none" stroke="#F59E0B" strokeWidth="3" />
            <Path d={getCurvePath(confusedPoints)} fill="none" stroke="#EF4444" strokeWidth="3" />
            <Path d={getCurvePath(engagedPoints)} fill="none" stroke="#10B981" strokeWidth="3" />

            {/* Active endpoint nodes */}
            {lastNeutral && <Circle cx={lastNeutral.x} cy={lastNeutral.y} r="4" fill="#64748B" />}
            {lastBored && (
              <G>
                <Circle cx={lastBored.x} cy={lastBored.y} r="8" fill="#F59E0B" fillOpacity="0.3" />
                <Circle cx={lastBored.x} cy={lastBored.y} r="4" fill="#F59E0B" />
              </G>
            )}
            {lastConfused && (
              <G>
                <Circle cx={lastConfused.x} cy={lastConfused.y} r="8" fill="#EF4444" fillOpacity="0.3" />
                <Circle cx={lastConfused.x} cy={lastConfused.y} r="4" fill="#EF4444" />
              </G>
            )}
            {lastEngaged && (
              <G>
                <Circle cx={lastEngaged.x} cy={lastEngaged.y} r="8" fill="#10B981" fillOpacity="0.3" />
                <Circle cx={lastEngaged.x} cy={lastEngaged.y} r="4" fill="#10B981" />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  legend: {
    flexDirection: 'row',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  legendText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 10,
    fontWeight: '600',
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
    color: 'rgba(255, 255, 255, 0.3)',
    fontSize: 10,
    fontWeight: '600',
  },
  svgContainer: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 16,
    overflow: 'hidden',
  },
  emptyContainer: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  emptyText: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default LivePulseGraph;
