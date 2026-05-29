import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Pressable, Animated, ActivityIndicator, Alert, Modal } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuthStore } from '../../../store/useAuthStore';
import { useOfflineStore } from '../../../store/useOfflineStore';
import { supabase } from '../../../lib/supabase';
import { GradientView } from '../../../components/ui/GradientView';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { MoodDistributionBar } from '../../../components/charts/MoodDistributionBar';
import { WifiOff, ShieldAlert, ArrowLeft, Hourglass, CheckCircle2 } from 'lucide-react-native';
import { MoodType, Session, AnalyticsSnapshot } from '../../../types';

const COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes in milliseconds

export default function StudentSession() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const profile = useAuthStore((state) => state.profile);
  
  // Offline & sync stores
  const isOnline = useOfflineStore((state) => state.isOnline);
  const queue = useOfflineStore((state) => state.queue);
  const queueVote = useOfflineStore((state) => state.queueVote);
  const lastVoteTime = useOfflineStore((state) => state.lastVoteTime);
  const setLastVoteTime = useOfflineStore((state) => state.setLastVoteTime);

  const [session, setSession] = useState<Session | null>(null);
  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [optimisticVote, setOptimisticVote] = useState<MoodType | null>(null);
  const [isSessionEnded, setIsSessionEnded] = useState(false);

  // Animations for the four mood buttons
  const scaleEngaged = useRef(new Animated.Value(1)).current;
  const scaleNeutral = useRef(new Animated.Value(1)).current;
  const scaleBored = useRef(new Animated.Value(1)).current;
  const scaleConfused = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fetchSessionDetails();
  }, [code]);

  // Handle active countdown timer for voting cooldown
  useEffect(() => {
    if (lastVoteTime <= 0) return;

    const interval = setInterval(() => {
      const elapsed = Date.now() - lastVoteTime;
      const remaining = COOLDOWN_MS - elapsed;
      
      if (remaining <= 0) {
        setCooldownRemaining(0);
        setOptimisticVote(null);
        clearInterval(interval);
      } else {
        setCooldownRemaining(Math.ceil(remaining / 1000));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lastVoteTime]);

  const fetchSessionDetails = async () => {
    setLoading(true);
    try {
      // 1. Fetch Session from Supabase
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('code', code.toUpperCase())
        .eq('is_active', true)
        .single();

      if (error || !data) {
        Alert.alert('Session Inactive', 'This session has ended or does not exist.');
        router.replace('/(student)/home');
        return;
      }

      setSession(data as Session);
      setLoading(false);

      // 2. Fetch Latest Analytics Snapshot
      fetchLatestSnapshot(data.id);

      // 3. Subscribe to Real-time Session End and Snapshot Events
      if (isOnline) {
        subscribeToSessionEvents(data.id);
      }
    } catch (error) {
      console.error('Error fetching session:', error);
      setLoading(false);
    }
  };

  const fetchLatestSnapshot = async (sessionId: string) => {
    try {
      const { data, error } = await supabase
        .from('analytics_snapshots')
        .select('*')
        .eq('session_id', sessionId)
        .order('timestamp', { ascending: false })
        .limit(1);

      if (!error && data && data.length > 0) {
        setSnapshot(data[0] as AnalyticsSnapshot);
      }
    } catch (err) {
      console.warn('Could not load latest snapshot:', err);
    }
  };

  const subscribeToSessionEvents = (sessionId: string) => {
    // Listen to changes on the sessions table for this specific ID
    const sessionChannel = supabase
      .channel(`student-session-${sessionId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'sessions', filter: `id=eq.${sessionId}` },
        (payload: any) => {
          if (payload.new && payload.new.is_active === false) {
            setIsSessionEnded(true);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'analytics_snapshots', filter: `session_id=eq.${sessionId}` },
        (payload: any) => {
          setSnapshot(payload.new as AnalyticsSnapshot);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(sessionChannel);
    };
  };

  const handleMoodVote = async (mood: MoodType) => {
    if (!profile || !session) return;

    // Check Cooldown
    const now = Date.now();
    if (cooldownRemaining > 0) {
      Alert.alert('Voting Cooldown', `Please wait another ${cooldownRemaining}s before voting.`);
      return;
    }

    // Trigger Button Click Animation
    const animator = mood === 'engaged' ? scaleEngaged :
                    mood === 'neutral' ? scaleNeutral :
                    mood === 'bored' ? scaleBored : scaleConfused;

    Animated.sequence([
      Animated.timing(animator, { toValue: 0.9, duration: 80, useNativeDriver: true }),
      Animated.spring(animator, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();

    // Set Optimistic UI state
    setOptimisticVote(mood);
    await setLastVoteTime(now);
    setCooldownRemaining(120);

    if (isOnline) {
      try {
        // Insert Vote into Supabase
        const { error } = await supabase.from('votes').insert({
          session_id: session.id,
          user_id: profile.id,
          mood,
        });

        if (error) {
          console.error('Failed to submit live vote:', error.message);
          // Fallback to queue if query failed due to network glitch
          await queueVote(session.id, profile.id, mood);
        } else {
          // Re-fetch snapshot immediately to reflect updated vote on card
          fetchLatestSnapshot(session.id);
        }
      } catch (err) {
        console.warn('Network error voting. Queued offline.');
        await queueVote(session.id, profile.id, mood);
      }
    } else {
      // Device is offline: Queue the vote locally
      await queueVote(session.id, profile.id, mood);
    }
  };

  if (loading) {
    return (
      <GradientView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8B5CF6" />
        <Text style={styles.loadingText}>Connecting to Classroom...</Text>
      </GradientView>
    );
  }

  const formatCooldown = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <GradientView style={styles.container} useSafeArea={true}>
      {/* Offline Status Alert Banner */}
      {!isOnline && (
        <View style={styles.offlineBanner}>
          <WifiOff size={14} color="#FFFFFF" style={styles.offlineIcon} />
          <Text style={styles.offlineText}>Offline Mode: Submissions will be cached locally.</Text>
        </View>
      )}

      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={20} color="#FFFFFF" />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.courseTitle}>{session?.course_name}</Text>
          <Text style={styles.sessionCode}>Session: {code.toUpperCase()}</Text>
        </View>
        <View style={styles.liveIndicatorRow}>
          <View style={styles.pulseDot} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
      </View>

      <View style={styles.content}>
        <Card variant="glass" style={styles.statusCard}>
          <Text style={styles.statusTitle}>How is the lecture going right now?</Text>
          <Text style={styles.statusSubtitle}>
            {cooldownRemaining > 0
              ? `Next submission unlocks in ${formatCooldown(cooldownRemaining)}`
              : 'Tap a reaction below to submit your mood'}
          </Text>

          {cooldownRemaining > 0 && optimisticVote && (
            <View style={styles.cooldownIndicatorRow}>
              <Hourglass size={16} color="#8B5CF6" style={styles.hourglass} />
              <Text style={styles.submittedAlert}>
                Mood recorded: {optimisticVote === 'engaged' ? '😃 Engaged' :
                               optimisticVote === 'neutral' ? '😐 Neutral' :
                               optimisticVote === 'bored' ? '😴 Bored' : '😫 Confused'}
              </Text>
            </View>
          )}
        </Card>

        {/* Dynamic Animated Reaction Buttons */}
        <View style={styles.reactionGrid}>
          <Animated.View style={[styles.reactionWrapper, { transform: [{ scale: scaleEngaged }] }]}>
            <Pressable
              onPress={() => handleMoodVote('engaged')}
              disabled={cooldownRemaining > 0}
              style={[
                styles.reactionBtn,
                styles.engagedBtn,
                cooldownRemaining > 0 && styles.reactionBtnDisabled,
                optimisticVote === 'engaged' && styles.reactionBtnActive,
              ]}
            >
              <Text style={styles.reactionEmoji}>😃</Text>
              <Text style={styles.reactionLabel}>Engaged</Text>
            </Pressable>
          </Animated.View>

          <Animated.View style={[styles.reactionWrapper, { transform: [{ scale: scaleNeutral }] }]}>
            <Pressable
              onPress={() => handleMoodVote('neutral')}
              disabled={cooldownRemaining > 0}
              style={[
                styles.reactionBtn,
                styles.neutralBtn,
                cooldownRemaining > 0 && styles.reactionBtnDisabled,
                optimisticVote === 'neutral' && styles.reactionBtnActive,
              ]}
            >
              <Text style={styles.reactionEmoji}>😐</Text>
              <Text style={styles.reactionLabel}>Neutral</Text>
            </Pressable>
          </Animated.View>

          <Animated.View style={[styles.reactionWrapper, { transform: [{ scale: scaleBored }] }]}>
            <Pressable
              onPress={() => handleMoodVote('bored')}
              disabled={cooldownRemaining > 0}
              style={[
                styles.reactionBtn,
                styles.boredBtn,
                cooldownRemaining > 0 && styles.reactionBtnDisabled,
                optimisticVote === 'bored' && styles.reactionBtnActive,
              ]}
            >
              <Text style={styles.reactionEmoji}>😴</Text>
              <Text style={styles.reactionLabel}>Bored</Text>
            </Pressable>
          </Animated.View>

          <Animated.View style={[styles.reactionWrapper, { transform: [{ scale: scaleConfused }] }]}>
            <Pressable
              onPress={() => handleMoodVote('confused')}
              disabled={cooldownRemaining > 0}
              style={[
                styles.reactionBtn,
                styles.confusedBtn,
                cooldownRemaining > 0 && styles.reactionBtnDisabled,
                optimisticVote === 'confused' && styles.reactionBtnActive,
              ]}
            >
              <Text style={styles.reactionEmoji}>😫</Text>
              <Text style={styles.reactionLabel}>Confused</Text>
            </Pressable>
          </Animated.View>
        </View>

        {/* Live classroom analytics card for Student feedback */}
        <Card variant="solid" style={styles.analyticsCard}>
          <MoodDistributionBar
            engaged={snapshot?.engaged_count || 0}
            neutral={snapshot?.neutral_count || 0}
            bored={snapshot?.bored_count || 0}
            confused={snapshot?.confused_count || 0}
          />
        </Card>

        {/* Offline cache count tracker */}
        {queue.length > 0 && (
          <View style={styles.syncStatusAlert}>
            <CheckCircle2 size={16} color="#E2E8F0" style={styles.syncIcon} />
            <Text style={styles.syncText}>{queue.length} offline reactions queued. Syncing automatically.</Text>
          </View>
        )}
      </View>

      {/* Modal alert when session is ended by the instructor */}
      <Modal visible={isSessionEnded} transparent={true} animationType="slide">
        <View style={styles.modalBackdrop}>
          <Card variant="glow" style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <ShieldAlert size={40} color="#8B5CF6" />
              <Text style={styles.modalTitle}>Lecture Has Ended</Text>
            </View>
            <Text style={styles.modalDesc}>
              The instructor has ended the live analytics tracking session. Your final feedback has been recorded.
            </Text>
            <Button
              title="Return to Student Hub"
              onPress={async () => {
                await useOfflineStore.getState().setActiveSessionCode(null);
                setIsSessionEnded(false);
                router.replace('/(student)/home');
              }}
              style={styles.modalButton}
            />
          </Card>
        </View>
      </Modal>
    </GradientView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  offlineBanner: {
    backgroundColor: '#EF4444',
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  offlineIcon: {
    marginRight: 6,
  },
  offlineText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  backButton: {
    padding: 8,
    marginRight: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
  },
  headerInfo: {
    flex: 1,
  },
  courseTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  sessionCode: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  liveIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
    marginRight: 6,
  },
  liveText: {
    color: '#EF4444',
    fontSize: 10,
    fontWeight: '800',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  statusCard: {
    marginBottom: 24,
    alignItems: 'center',
    paddingVertical: 16,
  },
  statusTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  statusSubtitle: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
    textAlign: 'center',
  },
  cooldownIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  hourglass: {
    marginRight: 6,
  },
  submittedAlert: {
    color: '#8B5CF6',
    fontSize: 12,
    fontWeight: '700',
  },
  reactionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  reactionWrapper: {
    width: '48%',
    marginBottom: 16,
  },
  reactionBtn: {
    borderRadius: 20,
    paddingVertical: 20,
    alignItems: 'center',
    borderWidth: 1.5,
    elevation: 3,
  },
  reactionBtnDisabled: {
    opacity: 0.5,
  },
  reactionBtnActive: {
    borderColor: '#FFFFFF',
    borderWidth: 2,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  engagedBtn: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  neutralBtn: {
    backgroundColor: 'rgba(148, 163, 184, 0.08)',
    borderColor: 'rgba(148, 163, 184, 0.25)',
  },
  boredBtn: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  confusedBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  reactionEmoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  reactionLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  analyticsCard: {
    flex: 1,
    marginBottom: 16,
  },
  syncStatusAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  syncIcon: {
    marginRight: 8,
  },
  syncText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    alignItems: 'center',
    padding: 24,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 12,
  },
  modalDesc: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  modalButton: {
    width: '100%',
  },
});
