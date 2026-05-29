import React from 'react';
import { StyleSheet, View, Text } from 'react-native';

interface MoodDistributionBarProps {
  engaged: number;
  neutral: number;
  bored: number;
  confused: number;
}

export const MoodDistributionBar: React.FC<MoodDistributionBarProps> = ({
  engaged = 0,
  neutral = 0,
  bored = 0,
  confused = 0,
}) => {
  const total = (engaged + neutral + bored + confused) || 1;
  const pEngaged = Math.round((engaged / total) * 100);
  const pNeutral = Math.round((neutral / total) * 100);
  const pBored = Math.round((bored / total) * 100);
  const pConfused = Math.round((confused / total) * 100);

  const moods = [
    { label: 'Engaged', emoji: '😃', value: engaged, percent: pEngaged, color: '#10B981', bg: 'rgba(16, 185, 129, 0.1)' },
    { label: 'Neutral', emoji: '😐', value: neutral, percent: pNeutral, color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.1)' },
    { label: 'Bored', emoji: '😴', value: bored, percent: pBored, color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)' },
    { label: 'Confused', emoji: '😫', value: confused, percent: pConfused, color: '#EF4444', bg: 'rgba(239, 68, 68, 0.1)' },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Current Mood Breakdown</Text>
      
      {moods.map((m) => (
        <View key={m.label} style={styles.row}>
          <View style={styles.labelCol}>
            <Text style={styles.emoji}>{m.emoji}</Text>
            <Text style={styles.label}>{m.label}</Text>
          </View>
          
          <View style={styles.barContainer}>
            <View style={[styles.barBg, { backgroundColor: m.bg }]}>
              <View
                style={[
                  styles.barFill,
                  {
                    backgroundColor: m.color,
                    width: `${m.percent}%`,
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.valueCol}>
            <Text style={[styles.percent, { color: m.color }]}>{m.percent}%</Text>
            <Text style={styles.count}>{m.value} votes</Text>
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  labelCol: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 100,
  },
  emoji: {
    fontSize: 20,
    marginRight: 8,
  },
  label: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
  },
  barContainer: {
    flex: 1,
    height: 12,
    marginHorizontal: 12,
  },
  barBg: {
    flex: 1,
    borderRadius: 6,
    overflow: 'hidden',
    height: '100%',
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
  },
  valueCol: {
    width: 65,
    alignItems: 'flex-end',
  },
  percent: {
    fontSize: 14,
    fontWeight: '700',
  },
  count: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 10,
    marginTop: 2,
    fontWeight: '500',
  },
});

export default MoodDistributionBar;
