import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { GradientView } from '../../../components/ui/GradientView';
import { Card } from '../../../components/ui/Card';
import { ReplayGraph } from '../../../components/charts/ReplayGraph';
import { MoodDistributionBar } from '../../../components/charts/MoodDistributionBar';
import { ArrowLeft, Play, Pause, RotateCcw, FastForward, Info } from 'lucide-react-native';
import { Session, AnalyticsSnapshot } from '../../../types';

export default function SessionReplay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [session, setSession] = useState<Session | null>(null);
  const [snapshots, setSnapshots] = useState<AnalyticsSnapshot[]>([]);
  const [loading, setLoading] = useState(true);

  // Playback Control States
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 2 | 5>(1); // 1x, 2x, 5x speed

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchReplayData();
    return () => clearPlaybackTimer();
  }, [id]);

  // Handle playback ticks
  useEffect(() => {
    if (isPlaying) {
      const intervalMs = 1000 / playbackSpeed;
      timerRef.current = setInterval(() => {
        setCurrentIndex((prev) => {
          if (prev >= snapshots.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, intervalMs);
    } else {
      clearPlaybackTimer();
    }

    return () => clearPlaybackTimer();
  }, [isPlaying, playbackSpeed, snapshots]);

  const clearPlaybackTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const fetchReplayData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Session
      const { data: sessionData, error: sessionErr } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', id)
        .single();

      if (sessionErr || !sessionData) {
        router.back();
        return;
      }
      setSession(sessionData as Session);

      // 2. Fetch Snapshots chronologically
      const { data: snapshotData, error: snapshotErr } = await supabase
        .from('analytics_snapshots')
        .select('*')
        .eq('session_id', id)
        .order('timestamp', { ascending: true });

      if (!snapshotErr && snapshotData) {
        setSnapshots(snapshotData as AnalyticsSnapshot[]);
      }

      setLoading(false);
    } catch (err) {
      console.error('Error fetching replay data:', err);
      setLoading(false);
    }
  };

  const activeSnapshot = snapshots[currentIndex] || {
    engaged_count: 0,
    neutral_count: 0,
    bored_count: 0,
    confused_count: 0,
    total_participants: 0,
    timestamp: new Date().toISOString(),
  };

  const formatTimeOffset = (startTimeStr: string, activeTimeStr: string) => {
    const start = new Date(startTimeStr).getTime();
    const active = new Date(activeTimeStr).getTime();
    const diffSecs = Math.max(0, Math.floor((active - start) / 1000));
    
    const mins = Math.floor(diffSecs / 60);
    const secs = diffSecs % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <GradientView style={styles.container} useSafeArea={true}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={20} color="#FFFFFF" />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.courseTitle}>{session?.course_name} (Replay)</Text>
          <Text style={styles.dateText}>
            {session ? new Date(session.started_at).toLocaleDateString() : ''}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8B5CF6" />
        </View>
      ) : snapshots.length < 2 ? (
        <View style={styles.emptyContainer}>
          <Info size={40} color="rgba(255,255,255,0.25)" />
          <Text style={styles.emptyTitle}>Ineligible for Replay</Text>
          <Text style={styles.emptyDesc}>
            This session did not collect enough real-time student reaction snapshots to construct a timeline replay.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          
          {/* Animated Replay Graph */}
          <Card variant="glass" style={styles.chartCard}>
            <ReplayGraph data={snapshots} activeIndex={currentIndex} height={180} />
          </Card>

          {/* Timeline Controller Panel */}
          <Card variant="glow" style={styles.playbackPanel}>
            <View style={styles.timeInfoRow}>
              <Text style={styles.timeText}>
                Timeline: {session ? formatTimeOffset(session.started_at, activeSnapshot.timestamp) : '0:00'}
              </Text>
              <Text style={styles.participantsText}>
                Participants: {activeSnapshot.total_participants}
              </Text>
            </View>

            {/* Simulated Custom Timeline Slider Track */}
            <View style={styles.sliderContainer}>
              <View style={styles.sliderTrack}>
                <View
                  style={[
                    styles.sliderFill,
                    {
                      width: `${(currentIndex / (snapshots.length - 1)) * 100}%`,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.sliderThumb,
                    {
                      left: `${(currentIndex / (snapshots.length - 1)) * 100}%`,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Control Triggers */}
            <View style={styles.controlsRow}>
              <Pressable
                onPress={() => {
                  setIsPlaying(false);
                  setCurrentIndex(0);
                }}
                style={styles.controlIcon}
              >
                <RotateCcw size={20} color="#FFFFFF" />
              </Pressable>

              <Pressable
                onPress={() => setIsPlaying(!isPlaying)}
                style={styles.playButton}
              >
                {isPlaying ? (
                  <Pause size={24} color="#FFFFFF" fill="#FFFFFF" />
                ) : (
                  <Play size={24} color="#FFFFFF" fill="#FFFFFF" />
                )}
              </Pressable>

              {/* Speed toggle buttons */}
              <View style={styles.speedRow}>
                <Pressable
                  onPress={() => setPlaybackSpeed(1)}
                  style={[styles.speedBtn, playbackSpeed === 1 && styles.speedBtnActive]}
                >
                  <Text style={[styles.speedText, playbackSpeed === 1 && styles.speedTextActive]}>1x</Text>
                </Pressable>
                <Pressable
                  onPress={() => setPlaybackSpeed(2)}
                  style={[styles.speedBtn, playbackSpeed === 2 && styles.speedBtnActive]}
                >
                  <Text style={[styles.speedText, playbackSpeed === 2 && styles.speedTextActive]}>2x</Text>
                </Pressable>
                <Pressable
                  onPress={() => setPlaybackSpeed(5)}
                  style={[styles.speedBtn, playbackSpeed === 5 && styles.speedBtnActive]}
                >
                  <Text style={[styles.speedText, playbackSpeed === 5 && styles.speedTextActive]}>5x</Text>
                </Pressable>
              </View>
            </View>
          </Card>

          {/* Aggregated distribution visualizer at current slider frame */}
          <Card variant="solid" style={styles.distributionCard}>
            <MoodDistributionBar
              engaged={activeSnapshot.engaged_count}
              neutral={activeSnapshot.neutral_count}
              bored={activeSnapshot.bored_count}
              confused={activeSnapshot.confused_count}
            />
          </Card>

          <View style={{ height: 100 }} />
        </ScrollView>
      )}
    </GradientView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    marginRight: 16,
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
  dateText: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
  },
  emptyDesc: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
    paddingHorizontal: 16,
  },
  scrollContainer: {
    padding: 24,
    flexGrow: 1,
  },
  chartCard: {
    marginBottom: 24,
    padding: 16,
  },
  playbackPanel: {
    marginBottom: 24,
  },
  timeInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  timeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  participantsText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    fontWeight: '600',
  },
  sliderContainer: {
    height: 24,
    justifyContent: 'center',
    marginBottom: 24,
  },
  sliderTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    position: 'relative',
    width: '100%',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: '#8B5CF6',
    borderRadius: 3,
  },
  sliderThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
    top: -5,
    marginLeft: -8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
    elevation: 3,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controlIcon: {
    padding: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
  },
  playButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  speedRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 3,
  },
  speedBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  speedBtnActive: {
    backgroundColor: '#8B5CF6',
  },
  speedText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '700',
  },
  speedTextActive: {
    color: '#FFFFFF',
  },
  distributionCard: {
    marginBottom: 24,
  },
});
