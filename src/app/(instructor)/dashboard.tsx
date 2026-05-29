import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { supabase } from '../../lib/supabase';
import { GradientView } from '../../components/ui/GradientView';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { LayoutDashboard, Users, MessageSquare, Plus, MonitorPlay, BarChart3, User } from 'lucide-react-native';

export default function InstructorDashboard() {
  const router = useRouter();
  const profile = useAuthStore((state) => state.profile);
  
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [stats, setStats] = useState({ lecturesCount: 0, votesCount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [profile]);

  const fetchDashboardData = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      // 1. Fetch Active Sessions for this instructor
      const { data: activeData, error: activeErr } = await supabase
        .from('sessions')
        .select('*')
        .eq('instructor_id', profile.id)
        .eq('is_active', true)
        .order('started_at', { ascending: false });

      if (activeErr) throw activeErr;
      setActiveSessions(activeData || []);

      // 2. Fetch Stats: Total Sessions and total votes across all their sessions
      const { count: sessionCount, error: countErr } = await supabase
        .from('sessions')
        .select('*', { count: 'exact', head: true })
        .eq('instructor_id', profile.id);

      if (countErr) throw countErr;

      // Get all session IDs for this instructor to count total votes
      const { data: allSessions, error: allSessionsErr } = await supabase
        .from('sessions')
        .select('id')
        .eq('instructor_id', profile.id);

      if (allSessionsErr) throw allSessionsErr;

      let votesCount = 0;
      if (allSessions && allSessions.length > 0) {
        const sessionIds = allSessions.map((s) => s.id);
        const { count: voteCountResult, error: voteCountErr } = await supabase
          .from('votes')
          .select('*', { count: 'exact', head: true })
          .in('session_id', sessionIds);

        if (!voteCountErr) {
          votesCount = voteCountResult || 0;
        }
      }

      setStats({
        lecturesCount: sessionCount || 0,
        votesCount,
      });

      setLoading(false);
    } catch (err) {
      console.error('Error loading instructor dashboard data:', err);
      setLoading(false);
    }
  };

  return (
    <GradientView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        <View style={styles.welcomeRow}>
          <View>
            <Text style={styles.greet}>Welcome back,</Text>
            <Text style={styles.name}>Prof. {profile?.name || 'Instructor'}</Text>
          </View>
          <View style={styles.profileCircle}>
            <User size={24} color="#8B5CF6" />
          </View>
        </View>

        {/* Aggregate Stats Cards */}
        <View style={styles.statsRow}>
          <Card variant="glass" style={styles.statsCard}>
            <View style={[styles.statsIconBox, { backgroundColor: 'rgba(139, 92, 246, 0.1)' }]}>
              <BarChart3 size={20} color="#8B5CF6" />
            </View>
            <Text style={styles.statsValue}>{stats.lecturesCount}</Text>
            <Text style={styles.statsLabel}>Lectures Hosted</Text>
          </Card>

          <Card variant="glass" style={styles.statsCard}>
            <View style={[styles.statsIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
              <Users size={20} color="#10B981" />
            </View>
            <Text style={styles.statsValue}>{stats.votesCount}</Text>
            <Text style={styles.statsLabel}>Total Reactions</Text>
          </Card>
        </View>

        {/* CTA to start a new lecture session */}
        <Button
          title="Start New Lecture"
          onPress={() => router.push('/(instructor)/create')}
          style={styles.createButton}
          textStyle={{ fontWeight: '800' }}
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Active Classroom Streams</Text>
          {activeSessions.length > 0 && <View style={styles.liveIndicatorBadge} />}
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#8B5CF6" />
          </View>
        ) : activeSessions.length === 0 ? (
          <Card variant="glass" style={styles.emptyCard}>
            <MessageSquare size={40} color="rgba(255,255,255,0.15)" style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>No Active Lectures</Text>
            <Text style={styles.emptyDesc}>
              Students cannot submit votes until you start a lecture. Click the button above to begin.
            </Text>
          </Card>
        ) : (
          activeSessions.map((session) => (
            <Card key={session.id} variant="glow" style={styles.activeSessionCard}>
              <View style={styles.sessionHeaderRow}>
                <View>
                  <Text style={styles.courseName}>{session.course_name}</Text>
                  <Text style={styles.startedText}>
                    Started: {new Date(session.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
                <View style={styles.codeBadge}>
                  <Text style={styles.codeText}>{session.code}</Text>
                </View>
              </View>

              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/(instructor)/live/[id]',
                    params: { id: session.id }
                  })
                }
                style={styles.liveDashboardCta}
              >
                <MonitorPlay size={16} color="#FFFFFF" style={styles.ctaIcon} />
                <Text style={styles.ctaText}>Launch Live Analytics Feed</Text>
              </Pressable>
            </Card>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </GradientView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    padding: 24,
    flexGrow: 1,
  },
  welcomeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
    marginTop: 16,
  },
  greet: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 16,
    fontWeight: '500',
  },
  name: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 4,
  },
  profileCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statsCard: {
    flex: 0.48,
    alignItems: 'flex-start',
    padding: 16,
  },
  statsIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statsValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  statsLabel: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  createButton: {
    marginBottom: 32,
    height: 60,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  liveIndicatorBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    marginLeft: 8,
  },
  loadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyCard: {
    paddingVertical: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  emptyDesc: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
    paddingHorizontal: 16,
  },
  activeSessionCard: {
    marginBottom: 16,
  },
  sessionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  courseName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  startedText: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  codeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  codeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  liveDashboardCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    height: 48,
  },
  ctaIcon: {
    marginRight: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
