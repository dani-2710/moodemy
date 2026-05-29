import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { moodMeta, moodOrder } from '../../utils/mood';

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

  const moodStats = {
    engaged: { value: engaged, percent: pEngaged },
    neutral: { value: neutral, percent: pNeutral },
    bored: { value: bored, percent: pBored },
    confused: { value: confused, percent: pConfused },
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Current Mood Breakdown</Text>
      
      {moodOrder.map((mood) => {
        const meta = moodMeta[mood];
        const stats = moodStats[mood];

        return (
        <View key={mood} style={styles.row}>
          <View style={styles.labelCol}>
            <Text style={styles.emoji}>{meta.emoji}</Text>
            <Text style={styles.label}>{meta.label}</Text>
          </View>
          
          <View style={styles.barContainer}>
            <View style={[styles.barBg, { backgroundColor: meta.background }]}>
              <View
                style={[
                  styles.barFill,
                  {
                    backgroundColor: meta.color,
                    width: `${stats.percent}%`,
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.valueCol}>
            <Text style={[styles.percent, { color: meta.color }]}>{stats.percent}%</Text>
            <Text style={styles.count}>{stats.value} votes</Text>
          </View>
        </View>
      )})}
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
