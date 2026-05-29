import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import { GradientView } from '../../../components/ui/GradientView';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { MoodDistributionBar } from '../../../components/charts/MoodDistributionBar';
import { LivePulseGraph } from '../../../components/charts/LivePulseGraph';
import { ArrowLeft, Clock, Users, Lightbulb, Power, Share2 } from 'lucide-react-native';
import { Session, AnalyticsSnapshot, SessionInsight } from '../../../types';

export default function LiveAnalytics() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [session, setSession] = useState<Session | null>(null);
  const [snapshots, setSnapshots] = useState<AnalyticsSnapshot[]>([]);
  const [latestVoteCount, setLatestVoteCount] = useState(0);
  const [participantCount, setParticipantCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [durationSecs, setDurationSecs] = useState(0);
  const [insights, setInsights] = useState<SessionInsight[]>([]);

  // 1. Manage Active Session Duration Counter
  useEffect(() => {
    if (!session) return;
    const startTime = new Date(session.started_at).getTime();
    
    const interval = setInterval(() => {
      const diff = Math.floor((Date.now() - startTime) / 1000);
      setDurationSecs(diff);
    }, 1000);

    return () => clearInterval(interval);
  }, [session]);

  // 2. Fetch Session, Votes, Snapshots, and Subscribe Real-time
  useEffect(() => {
    fetchSessionData();
  }, [id]);

  // 3. Generate Rule-Based Insights whenever Snapshots list updates
  useEffect(() => {
    if (snapshots.length > 0) {
      generateRuleBasedInsights();
    }
  }, [snapshots]);

  const fetchSessionData = async () => {
    setLoading(true);
    try {
      // Fetch Session Details
      const { data: sessionData, error: sessionErr } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', id)
        .single();

      if (sessionErr || !sessionData) {
        Alert.alert('Session Not Found', 'This session does not exist.');
        router.replace('/(instructor)/dashboard');
        return;
      }

      setSession(sessionData as Session);

      // Fetch existing snapshots
      const { data: snapshotData, error: snapshotErr } = await supabase
        .from('analytics_snapshots')
        .select('*')
        .eq('session_id', id)
        .order('timestamp', { ascending: true });

      if (!snapshotErr && snapshotData) {
        setSnapshots(snapshotData as AnalyticsSnapshot[]);
      }

      // Fetch distinct participant count and vote count
      fetchVoteStatistics(id);

      // Connect Real-time Subscription
      subscribeToLiveVotes(id);

      setLoading(false);
    } catch (err) {
      console.error('Error fetching live session metrics:', err);
      setLoading(false);
    }
  };

  const fetchVoteStatistics = async (sessionId: string) => {
    try {
      // Total Votes
      const { count: voteCount, error: voteErr } = await supabase
        .from('votes')
        .select('*', { count: 'exact', head: true })
        .eq('session_id', sessionId);

      if (!voteErr) setLatestVoteCount(voteCount || 0);

      // Distinct Participants
      const { data: participants, error: partErr } = await supabase
        .from('votes')
        .select('user_id')
        .eq('session_id', sessionId);

      if (!partErr && participants) {
        const uniqueUsers = new Set(participants.map((p) => p.user_id));
        setParticipantCount(uniqueUsers.size);
      }
    } catch (err) {
      console.warn('Could not query stats:', err);
    }
  };

  const subscribeToLiveVotes = (sessionId: string) => {
    // 1. Subscribe to new votes
    const votesChannel = supabase
      .channel(`live-votes-${sessionId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'votes', filter: `session_id=eq.${sessionId}` },
        (payload) => {
          console.log('🔥 Live vote received in channel:', payload.new);
          // Increment vote statistics
          setLatestVoteCount((prev) => prev + 1);
          fetchVoteStatistics(sessionId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'analytics_snapshots', filter: `session_id=eq.${sessionId}` },
        (payload) => {
          console.log('📈 Live snapshot received in channel:', payload.new);
          setSnapshots((prev) => {
            // Avoid duplicate insertions
            const exists = prev.some((s) => s.timestamp === payload.new.timestamp);
            if (exists) return prev;
            return [...prev, payload.new as AnalyticsSnapshot].sort(
              (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
            );
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(votesChannel);
    };
  };

  // Rule-Based Insight Engine (No AI dependency)
  const generateRuleBasedInsights = () => {
    if (snapshots.length === 0) return;
    const latest = snapshots[snapshots.length - 1];
    const totalMoodCount = latest.engaged_count + latest.neutral_count + latest.bored_count + latest.confused_count;

    const list: SessionInsight[] = [];

    // Rule 1: High Confusion Alert
    if (totalMoodCount > 0) {
      const confusionRatio = latest.confused_count / totalMoodCount;
      if (confusionRatio >= 0.25) {
        list.push({
          type: 'warning',
          message: `Confusion spiked to ${Math.round(confusionRatio * 100)}%! Pause for a quick Q&A review.`,
        });
      }
    }

    // Rule 2: Rising Boredom Alert
    if (totalMoodCount > 0) {
      const boredomRatio = latest.bored_count / totalMoodCount;
      if (boredomRatio >= 0.3) {
        list.push({
          type: 'info',
          message: 'Boredom is rising. Consider transitioning topics or launching an interactive breakout.',
        });
      }
    }

    // Rule 3: High Focus/Engagement success
    if (totalMoodCount > 0) {
      const engagementRatio = latest.engaged_count / totalMoodCount;
      if (engagementRatio >= 0.55) {
        list.push({
          type: 'success',
          message: `Excellent engagement! ${Math.round(engagementRatio * 100)}% of the class is highly focused.`,
        });
      }
    }

    // Rule 4: Engagement Drop Trend Analysis (Requires history)
    if (snapshots.length >= 4) {
      // Compare the average engagement in the last 2 minutes vs previous 5 minutes
      const recentSlice = snapshots.slice(-3); // Last few snapshots
      const olderSlice = snapshots.slice(-8, -3); // Preceding snapshots

      const avgRecentEngaged = recentSlice.reduce((sum, s) => sum + s.engaged_count, 0) / recentSlice.length;
      const avgOlderEngaged = olderSlice.reduce((sum, s) => sum + s.engaged_count, 0) / olderSlice.length;

      if (avgOlderEngaged > 2 && avgRecentEngaged < avgOlderEngaged * 0.6) {
        list.push({
          type: 'warning',
          message: 'Student fatigue detected. Average engagement fell by over 30% recently.',
        });
      }
    }

    // Default insight if none are triggered
    if (list.length === 0) {
      list.push({
        type: 'info',
        message: 'Aggregating classroom responses... classroom mood is balanced and stable.',
      });
    }

    setInsights(list);
  };

  const handleEndSession = () => {
    Alert.alert(
      'End Lecture Session',
      'This will finalize the lecture. Students will be disconnected, and live analytics will lock.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Session',
          style: 'destructive',
          onPress: async () => {
            try {
              // Update Session to inactive
              const { error } = await supabase
                .from('sessions')
                .update({
                  is_active: false,
                  ended_at: new Date().toISOString(),
                })
                .eq('id', id);

              if (error) throw error;

              router.replace('/(instructor)/dashboard');
            } catch (err) {
              console.error('Failed to end session:', err);
              Alert.alert('Error', 'Failed to end session. Check network connection.');
            }
          },
        },
      ]
    );
  };

  const formatDuration = (secs: number) => {
    const hours = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${hours > 0 ? `${hours}:` : ''}${mins < 10 ? '0' : ''}${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  const latestSnapshot = snapshots[snapshots.length - 1] || {
    engaged_count: 0,
    neutral_count: 0,
    bored_count: 0,
    confused_count: 0,
  };

  return (
    <GradientView style={styles.container} useSafeArea={true}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={20} color="#FFFFFF" />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.courseTitle}>{session?.course_name}</Text>
          <Text style={styles.joinCode}>Join Code: {session?.code}</Text>
        </View>
        <Pressable onPress={handleEndSession} style={styles.endButton}>
          <Power size={18} color="#FF4D4D" />
          <Text style={styles.endText}>End</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8B5CF6" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {/* Live Indicators Card */}
          <View style={styles.metaCardsRow}>
            <Card variant="glass" style={styles.metaCard}>
              <Clock size={16} color="#8B5CF6" />
              <Text style={styles.metaValue}>{formatDuration(durationSecs)}</Text>
              <Text style={styles.metaLabel}>Elapsed Time</Text>
            </Card>

            <Card variant="glass" style={styles.metaCard}>
              <Users size={16} color="#10B981" />
              <Text style={styles.metaValue}>{participantCount}</Text>
              <Text style={styles.metaLabel}>Active Students</Text>
            </Card>

            <Card variant="glass" style={styles.metaCard}>
              <Share2 size={16} color="#F59E0B" />
              <Text style={styles.metaValue}>{latestVoteCount}</Text>
              <Text style={styles.metaLabel}>Total Reactions</Text>
            </Card>
          </View>

          {/* Real-time SVG Multi-Line Chart */}
          <Card variant="glass" style={styles.chartCard}>
            <LivePulseGraph data={snapshots} height={180} />
          </Card>

          {/* Current Aggregated Percentages */}
          <Card variant="solid" style={styles.distributionCard}>
            <MoodDistributionBar
              engaged={latestSnapshot.engaged_count}
              neutral={latestSnapshot.neutral_count}
              bored={latestSnapshot.bored_count}
              confused={latestSnapshot.confused_count}
            />
          </Card>

          {/* Insight Engine Section */}
          <View style={styles.insightsHeader}>
            <Lightbulb size={20} color="#F59E0B" style={styles.insightsIcon} />
            <Text style={styles.insightsTitle}>Classroom Insights</Text>
          </View>

          {insights.map((insight, idx) => (
            <Card
              key={idx}
              variant="glow"
              style={[
                styles.insightCard,
                insight.type === 'warning' ? styles.insightWarning : undefined,
                insight.type === 'success' ? styles.insightSuccess : undefined,
              ]}
            >
              <Text
                style={[
                  styles.insightText,
                  insight.type === 'warning' && styles.textWarning,
                  insight.type === 'success' && styles.textSuccess,
                ]}
              >
                {insight.message}
              </Text>
            </Card>
          ))}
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
  joinCode: {
    color: '#8B5CF6',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  endButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 77, 77, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 77, 77, 0.25)',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  endText: {
    color: '#FF4D4D',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 6,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContainer: {
    padding: 24,
    flexGrow: 1,
  },
  metaCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  metaCard: {
    flex: 0.31,
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
  },
  metaValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 8,
  },
  metaLabel: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 9,
    fontWeight: '600',
    marginTop: 2,
  },
  chartCard: {
    marginBottom: 24,
    padding: 16,
  },
  distributionCard: {
    marginBottom: 24,
  },
  insightsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  insightsIcon: {
    marginRight: 8,
  },
  insightsTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  insightCard: {
    marginBottom: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  insightWarning: {
    borderColor: 'rgba(239, 68, 68, 0.2)',
    backgroundColor: 'rgba(239, 68, 68, 0.04)',
  },
  insightSuccess: {
    borderColor: 'rgba(16, 185, 129, 0.2)',
    backgroundColor: 'rgba(16, 185, 129, 0.04)',
  },
  insightText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  textWarning: {
    color: '#FCA5A5',
  },
  textSuccess: {
    color: '#A7F3D0',
  },
});
