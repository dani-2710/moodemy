import { MoodType } from '../types';

export const moodMeta: Record<MoodType, { label: string; emoji: string; color: string; background: string; border: string }> = {
  engaged: {
    label: 'Engaged',
    emoji: '😃',
    color: '#10B981',
    background: 'rgba(16, 185, 129, 0.1)',
    border: 'rgba(16, 185, 129, 0.25)',
  },
  neutral: {
    label: 'Neutral',
    emoji: '😐',
    color: '#94A3B8',
    background: 'rgba(148, 163, 184, 0.1)',
    border: 'rgba(148, 163, 184, 0.25)',
  },
  bored: {
    label: 'Bored',
    emoji: '😴',
    color: '#F59E0B',
    background: 'rgba(245, 158, 11, 0.1)',
    border: 'rgba(245, 158, 11, 0.25)',
  },
  confused: {
    label: 'Confused',
    emoji: '😫',
    color: '#EF4444',
    background: 'rgba(239, 68, 68, 0.1)',
    border: 'rgba(239, 68, 68, 0.25)',
  },
};

export const moodOrder: MoodType[] = ['engaged', 'neutral', 'bored', 'confused'];

export const formatMood = (mood: MoodType) => `${moodMeta[mood].emoji} ${moodMeta[mood].label}`;

