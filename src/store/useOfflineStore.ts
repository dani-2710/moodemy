import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OfflineVote, MoodType } from '../types';

const OFFLINE_QUEUE_KEY = '@moodemy_offline_votes_queue';
const SESSION_STATE_KEY = '@moodemy_active_session_state';

interface OfflineState {
  queue: OfflineVote[];
  isOnline: boolean;
  activeSessionCode: string | null;
  lastVoteTime: number; // Unix timestamp to enforce 2-minute limit
  initializeOfflineStore: () => Promise<void>;
  setOnlineStatus: (status: boolean) => void;
  queueVote: (sessionId: string, userId: string, mood: MoodType) => Promise<OfflineVote>;
  removeVoteFromQueue: (id: string) => Promise<void>;
  clearQueue: () => Promise<void>;
  setActiveSessionCode: (code: string | null) => Promise<void>;
  setLastVoteTime: (time: number) => Promise<void>;
}

export const useOfflineStore = create<OfflineState>((set, get) => ({
  queue: [],
  isOnline: true,
  activeSessionCode: null,
  lastVoteTime: 0,

  initializeOfflineStore: async () => {
    try {
      const storedQueue = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
      const storedSession = await AsyncStorage.getItem(SESSION_STATE_KEY);
      const storedVoteTime = await AsyncStorage.getItem('@moodemy_last_vote_time');

      set({
        queue: storedQueue ? JSON.parse(storedQueue) : [],
        activeSessionCode: storedSession || null,
        lastVoteTime: storedVoteTime ? parseInt(storedVoteTime, 10) : 0,
      });
    } catch (error) {
      console.error('Failed to initialize offline store:', error);
    }
  },

  setOnlineStatus: (status) => {
    set({ isOnline: status });
  },

  queueVote: async (sessionId, userId, mood) => {
    const newVote: OfflineVote = {
      id: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
      session_id: sessionId,
      user_id: userId,
      mood,
      created_at: new Date().toISOString(),
    };

    const updatedQueue = [...get().queue, newVote];
    set({ queue: updatedQueue });

    try {
      await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(updatedQueue));
    } catch (error) {
      console.error('Failed to cache vote to AsyncStorage:', error);
    }

    return newVote;
  },

  removeVoteFromQueue: async (id) => {
    const updatedQueue = get().queue.filter((vote) => vote.id !== id);
    set({ queue: updatedQueue });

    try {
      await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(updatedQueue));
    } catch (error) {
      console.error('Failed to update cache in AsyncStorage:', error);
    }
  },

  clearQueue: async () => {
    set({ queue: [] });
    try {
      await AsyncStorage.removeItem(OFFLINE_QUEUE_KEY);
    } catch (error) {
      console.error('Failed to clear AsyncStorage queue:', error);
    }
  },

  setActiveSessionCode: async (code) => {
    set({ activeSessionCode: code });
    try {
      if (code) {
        await AsyncStorage.setItem(SESSION_STATE_KEY, code);
      } else {
        await AsyncStorage.removeItem(SESSION_STATE_KEY);
      }
    } catch (error) {
      console.error('Failed to write active session to AsyncStorage:', error);
    }
  },

  setLastVoteTime: async (time) => {
    set({ lastVoteTime: time });
    try {
      await AsyncStorage.setItem('@moodemy_last_vote_time', time.toString());
    } catch (error) {
      console.error('Failed to write last vote time to AsyncStorage:', error);
    }
  },
}));
