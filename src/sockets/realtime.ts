import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { AnalyticsSnapshot, Session } from '../types';

export const subscribeToStudentSession = (
  sessionId: string,
  handlers: {
    onEnded: () => void;
    onSnapshot: (snapshot: AnalyticsSnapshot) => void;
  }
): RealtimeChannel => {
  return supabase
    .channel(`student-session-${sessionId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'sessions', filter: `id=eq.${sessionId}` },
      (payload) => {
        const updatedSession = payload.new as Session;
        if (updatedSession.is_active === false) {
          handlers.onEnded();
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'analytics_snapshots', filter: `session_id=eq.${sessionId}` },
      (payload) => handlers.onSnapshot(payload.new as AnalyticsSnapshot)
    )
    .subscribe();
};

export const subscribeToLiveAnalytics = (
  sessionId: string,
  handlers: {
    onVote: () => void;
    onSnapshot: (snapshot: AnalyticsSnapshot) => void;
  }
): RealtimeChannel => {
  return supabase
    .channel(`live-votes-${sessionId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'votes', filter: `session_id=eq.${sessionId}` },
      handlers.onVote
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'analytics_snapshots', filter: `session_id=eq.${sessionId}` },
      (payload) => handlers.onSnapshot(payload.new as AnalyticsSnapshot)
    )
    .subscribe();
};

export const unsubscribeRealtime = (channel: RealtimeChannel | null) => {
  if (channel) {
    supabase.removeChannel(channel);
  }
};
