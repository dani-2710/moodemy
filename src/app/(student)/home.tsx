import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { useOfflineStore } from '../../store/useOfflineStore';
import { supabase } from '../../lib/supabase';
import { GradientView } from '../../components/ui/GradientView';
import { Card } from '../../components/ui/Card';
import { TextInput } from '../../components/ui/TextInput';
import { Button } from '../../components/ui/Button';
import { Hash, WifiOff, Calendar, ArrowRight, User } from 'lucide-react-native';
import { Session } from '../../types';

export default function StudentHome() {
  const router = useRouter();
  const profile = useAuthStore((state) => state.profile);
  const isOnline = useOfflineStore((state) => state.isOnline);
  const activeSessionCode = useOfflineStore((state) => state.activeSessionCode);

  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recentSessions, setRecentSessions] = useState<any[]>([]);

  useEffect(() => {
    fetchRecentSessions();
  }, [profile]);

  const fetchRecentSessions = async () => {
    if (!profile) return;
    try {
      // Fetch sessions the student has previously cast votes in
      const { data: votesData, error: votesError } = await supabase
        .from('votes')
        .select('session_id')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });

      if (votesError) throw votesError;

      if (votesData && votesData.length > 0) {
        // Unique session IDs
        const sessionIds = Array.from(new Set(votesData.map((v: any) => v.session_id)));
        
        const { data: sessionsData, error: sessionsError } = await supabase
          .from('sessions')
          .select('*, profiles(name)')
          .in('id', sessionIds)
          .limit(5);

        if (sessionsError) throw sessionsError;
        setRecentSessions(sessionsData || []);
      }
    } catch (error) {
      console.warn('Error fetching student sessions history:', error);
    }
  };

  const handleJoinSession = async () => {
    const formattedCode = code.trim().toUpperCase();
    if (!formattedCode) {
      setErrorMsg('Please enter a classroom session code.');
      return;
    }

    if (formattedCode.length !== 6) {
      setErrorMsg('Session codes must be exactly 6 characters.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    // If offline, check if they are trying to reconnect to their cached active session
    if (!isOnline) {
      if (activeSessionCode && formattedCode === activeSessionCode) {
        // Student is offline but reconnecting to the cached session. Allow join.
        setIsLoading(false);
        router.push({
          pathname: '/(student)/session/[code]',
          params: { code: formattedCode }
        });
        return;
      } else {
        setErrorMsg('Internet disconnected. You can only rejoin your active session.');
        setIsLoading(false);
        return;
      }
    }

    try {
      // Query active session matching code
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('code', formattedCode)
        .eq('is_active', true)
        .single();

      if (error || !data) {
        setErrorMsg('Active session not found. Check code or ask your instructor.');
        setIsLoading(false);
        return;
      }

      // Found active session!
      // Cache this code in Zustand/AsyncStorage to allow offline rejoin if needed
      await useOfflineStore.getState().setActiveSessionCode(formattedCode);
      
      setIsLoading(false);
      router.push({
        pathname: '/(student)/session/[code]',
        params: { code: formattedCode }
      });
    } catch (error) {
      console.error('Error joining session:', error);
      setErrorMsg('Connection failed. Please check your connection.');
      setIsLoading(false);
    }
  };

  return (
    <GradientView style={styles.container}>
      {/* Offline Status Alert Banner */}
      {!isOnline && (
        <View style={styles.offlineBanner}>
          <WifiOff size={16} color="#FFFFFF" style={styles.offlineIcon} />
          <Text style={styles.offlineText}>Offline Mode: Submissions will be cached locally.</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        <View style={styles.welcomeRow}>
          <View>
            <Text style={styles.greet}>Welcome back,</Text>
            <Text style={styles.name}>{profile?.name || 'Student'}</Text>
          </View>
          <View style={styles.profileCircle}>
            <User size={24} color="#8B5CF6" />
          </View>
        </View>

        <Card variant="glow" style={styles.joinCard}>
          <Text style={styles.cardTitle}>Join Lecture</Text>
          <Text style={styles.cardSubtitle}>Enter the 6-digit code shown by your instructor</Text>

          {errorMsg && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          <TextInput
            value={code}
            onChangeText={(t) => { setCode(t); setErrorMsg(null); }}
            placeholder="e.g. CHEM40"
            autoCapitalize="characters"
            keyboardType="default"
            icon={<Hash size={20} color="rgba(255, 255, 255, 0.4)" />}
            inputStyle={styles.codeInput}
          />

          <Button
            title="Join Live Session"
            onPress={handleJoinSession}
            isLoading={isLoading}
            style={styles.joinButton}
          />
        </Card>

        <View style={styles.recentHeader}>
          <Text style={styles.sectionTitle}>Recent Lectures</Text>
        </View>

        {recentSessions.length === 0 ? (
          <Card variant="glass" style={styles.emptyCard}>
            <Text style={styles.emptyText}>You haven't participated in any lectures yet.</Text>
          </Card>
        ) : (
          recentSessions.map((session) => (
            <Card key={session.id} variant="glass" style={styles.sessionCard}>
              <View style={styles.sessionInfo}>
                <Text style={styles.courseName}>{session.course_name}</Text>
                <View style={styles.instructorRow}>
                  <User size={12} color="rgba(255,255,255,0.4)" />
                  <Text style={styles.instructorName}>
                    {session.profiles?.name || 'Instructor'}
                  </Text>
                </View>
                <View style={styles.dateRow}>
                  <Calendar size={12} color="rgba(255,255,255,0.4)" />
                  <Text style={styles.dateText}>
                    {new Date(session.started_at).toLocaleDateString()}
                  </Text>
                </View>
              </View>
              {session.is_active ? (
                <Pressable
                  onPress={() => {
                    setCode(session.code);
                    handleJoinSession();
                  }}
                  style={styles.activePill}
                >
                  <Text style={styles.activeText}>Active</Text>
                  <ArrowRight size={14} color="#10B981" />
                </Pressable>
              ) : (
                <View style={styles.endedPill}>
                  <Text style={styles.endedText}>Ended</Text>
                </View>
              )}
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
  offlineBanner: {
    backgroundColor: '#EF4444',
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  offlineIcon: {
    marginRight: 8,
  },
  offlineText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContainer: {
    padding: 24,
    flexGrow: 1,
  },
  welcomeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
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
  joinCard: {
    marginBottom: 32,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 24,
    fontWeight: '500',
  },
  codeInput: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
  },
  joinButton: {
    marginTop: 8,
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  recentHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  emptyCard: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '500',
  },
  sessionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sessionInfo: {
    flex: 1,
  },
  courseName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  instructorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  instructorName: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    marginLeft: 6,
    fontWeight: '500',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    marginLeft: 6,
    fontWeight: '500',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  activeText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '700',
    marginRight: 6,
  },
  endedPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  endedText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    fontWeight: '700',
  },
});
