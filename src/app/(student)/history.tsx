import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator } from 'react-native';
import { useAuthStore } from '../../store/useAuthStore';
import { supabase } from '../../lib/supabase';
import { GradientView } from '../../components/ui/GradientView';
import { Card } from '../../components/ui/Card';
import { History, Calendar, User, BookOpen } from 'lucide-react-native';

export default function StudentHistory() {
  const profile = useAuthStore((state) => state.profile);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, [profile]);

  const fetchHistory = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      // Find all unique session IDs the student has voted in
      const { data: votesData, error: votesError } = await supabase
        .from('votes')
        .select('session_id')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });

      if (votesError) throw votesError;

      if (votesData && votesData.length > 0) {
        const uniqueSessionIds = Array.from(new Set(votesData.map((v: any) => v.session_id)));

        const { data: sessionsData, error: sessionsError } = await supabase
          .from('sessions')
          .select('*, profiles(name)')
          .in('id', uniqueSessionIds)
          .order('started_at', { ascending: false });

        if (sessionsError) throw sessionsError;
        setSessions(sessionsData || []);
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching student history:', err);
      setLoading(false);
    }
  };

  return (
    <GradientView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <History size={24} color="#8B5CF6" style={styles.headerIcon} />
          <Text style={styles.title}>Lecture History</Text>
        </View>
        <Text style={styles.subtitle}>List of all sessions you have participated in</Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8B5CF6" />
        </View>
      ) : sessions.length === 0 ? (
        <ScrollView contentContainerStyle={styles.emptyScroll}>
          <Card variant="glass" style={styles.emptyCard}>
            <BookOpen size={48} color="rgba(255,255,255,0.15)" style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>No Sessions Found</Text>
            <Text style={styles.emptyDesc}>
              Join an active lecture from your home screen and submit your first mood reaction.
            </Text>
          </Card>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.listContainer} showsVerticalScrollIndicator={false}>
          {sessions.map((session) => (
            <Card key={session.id} variant="glass" style={styles.sessionCard}>
              <Text style={styles.courseName}>{session.course_name}</Text>
              
              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <User size={14} color="rgba(255,255,255,0.4)" />
                  <Text style={styles.metaText}>{session.profiles?.name || 'Instructor'}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Calendar size={14} color="rgba(255,255,255,0.4)" />
                  <Text style={styles.metaText}>
                    {new Date(session.started_at).toLocaleDateString()}
                  </Text>
                </View>
              </View>

              <View style={styles.badgeRow}>
                <View style={styles.codeBadge}>
                  <Text style={styles.codeText}>CODE: {session.code}</Text>
                </View>
                <View style={[styles.statusBadge, session.is_active ? styles.activeBadge : styles.endedBadge]}>
                  <Text style={[styles.statusText, session.is_active ? styles.activeText : styles.endedText]}>
                    {session.is_active ? 'Active' : 'Ended'}
                  </Text>
                </View>
              </View>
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
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    marginRight: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 13,
    marginTop: 4,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 48,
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
    paddingHorizontal: 12,
  },
  listContainer: {
    padding: 24,
  },
  sessionCard: {
    marginBottom: 16,
  },
  courseName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  metaText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    marginLeft: 6,
    fontWeight: '500',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  codeBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginRight: 10,
  },
  codeText: {
    color: '#8B5CF6',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderWidth: 1,
  },
  activeBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  endedBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  activeText: {
    color: '#10B981',
  },
  endedText: {
    color: 'rgba(255, 255, 255, 0.4)',
  },
});
