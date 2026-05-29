import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { supabase } from '../../lib/supabase';
import { GradientView } from '../../components/ui/GradientView';
import { Card } from '../../components/ui/Card';
import { History, Calendar, PlayCircle, BarChart3, AlertCircle } from 'lucide-react-native';

export default function InstructorHistory() {
  const router = useRouter();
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
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('instructor_id', profile.id)
        .order('started_at', { ascending: false });

      if (error) throw error;
      setSessions(data || []);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching instructor history:', err);
      setLoading(false);
    }
  };

  return (
    <GradientView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <History size={24} color="#8B5CF6" style={styles.headerIcon} />
          <Text style={styles.title}>Lecture Archives</Text>
        </View>
        <Text style={styles.subtitle}>Review metrics and replay past classroom timelines</Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8B5CF6" />
        </View>
      ) : sessions.length === 0 ? (
        <ScrollView contentContainerStyle={styles.emptyScroll}>
          <Card variant="glass" style={styles.emptyCard}>
            <AlertCircle size={48} color="rgba(255,255,255,0.15)" style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>No Archives Found</Text>
            <Text style={styles.emptyDesc}>
              You have not created any lecture sessions yet. Go to your Dashboard to create a classroom.
            </Text>
          </Card>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.listContainer} showsVerticalScrollIndicator={false}>
          {sessions.map((session) => (
            <Card key={session.id} variant="glass" style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <Text style={styles.courseName}>{session.course_name}</Text>
                <View style={[styles.statusBadge, session.is_active ? styles.activeBadge : styles.endedBadge]}>
                  <Text style={[styles.statusText, session.is_active ? styles.activeText : styles.endedText]}>
                    {session.is_active ? 'Active' : 'Ended'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Calendar size={14} color="rgba(255,255,255,0.4)" />
                  <Text style={styles.metaText}>
                    {new Date(session.started_at).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.codeText}>CODE: {session.code}</Text>
              </View>

              <View style={styles.actionsDivider} />

              <View style={styles.actionsRow}>
                {session.is_active ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/(instructor)/live/[id]',
                        params: { id: session.id }
                      })
                    }
                    style={styles.actionBtnLive}
                  >
                    <BarChart3 size={16} color="#FFFFFF" style={styles.actionIcon} />
                    <Text style={styles.actionText}>View Live stream</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/(instructor)/replay/[id]',
                        params: { id: session.id }
                      })
                    }
                    style={styles.actionBtnReplay}
                  >
                    <PlayCircle size={16} color="#FFFFFF" style={styles.actionIcon} />
                    <Text style={styles.actionText}>Launch Timeline Replay</Text>
                  </Pressable>
                )}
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
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  courseName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
    marginRight: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    marginLeft: 6,
    fontWeight: '500',
  },
  codeText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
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
    fontSize: 10,
    fontWeight: '700',
  },
  activeText: {
    color: '#10B981',
  },
  endedText: {
    color: 'rgba(255, 255, 255, 0.4)',
  },
  actionsDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginBottom: 16,
  },
  actionsRow: {
    width: '100%',
  },
  actionBtnLive: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    borderRadius: 12,
    height: 44,
  },
  actionBtnReplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    height: 44,
  },
  actionIcon: {
    marginRight: 8,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
