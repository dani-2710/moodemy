import React, { useState } from 'react';
import { StyleSheet, Text, View, Pressable, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { supabase } from '../../lib/supabase';
import { GradientView } from '../../components/ui/GradientView';
import { Card } from '../../components/ui/Card';
import { TextInput } from '../../components/ui/TextInput';
import { Button } from '../../components/ui/Button';
import { BookOpen, ArrowLeft, RefreshCw } from 'lucide-react-native';

export default function CreateSession() {
  const router = useRouter();
  const profile = useAuthStore((state) => state.profile);

  const [courseName, setCourseName] = useState('');
  
  // Pre-generate a code on mount
  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const [sessionCode, setSessionCode] = useState(generateCode());
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!courseName.trim()) {
      setErrorMsg('Please enter a course or lecture title.');
      return;
    }

    if (!profile) return;

    setIsLoading(true);
    setErrorMsg(null);

    try {
      // Insert new session into Supabase
      const { data, error } = await supabase
        .from('sessions')
        .insert({
          code: sessionCode,
          course_name: courseName.trim(),
          instructor_id: profile.id,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;

      setIsLoading(false);
      
      // Redirect to the live analytics dashboard for this session!
      router.replace({
        pathname: '/(instructor)/live/[id]',
        params: { id: data.id }
      });
    } catch (error: any) {
      console.error('Error creating lecture session:', error);
      setErrorMsg(error.message || 'Failed to start lecture session. Try again.');
      setIsLoading(false);
    }
  };

  return (
    <GradientView style={styles.container} useSafeArea={true}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={20} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Configure Lecture</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardContainer}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <Card variant="glass" style={styles.formCard}>
            <Text style={styles.cardTitle}>New Session Details</Text>
            <Text style={styles.cardSubtitle}>Configure your course parameters below</Text>

            {errorMsg && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            <TextInput
              value={courseName}
              onChangeText={(t) => { setCourseName(t); setErrorMsg(null); }}
              placeholder="e.g. Organic Chemistry — Session 4"
              label="Course / Lecture Title"
              icon={<BookOpen size={20} color="rgba(255, 255, 255, 0.4)" />}
            />

            <Text style={styles.codeLabel}>Generated Classroom Join Code</Text>
            <View style={styles.codeGeneratorRow}>
              <View style={styles.codeDisplayBox}>
                <Text style={styles.codeText}>{sessionCode}</Text>
              </View>
              <Pressable
                onPress={() => setSessionCode(generateCode())}
                style={styles.refreshButton}
              >
                <RefreshCw size={20} color="#FFFFFF" />
              </Pressable>
            </View>
            <Text style={styles.codeDesc}>
              Students will enter this 6-character code on their devices to connect.
            </Text>

            <Button
              title="Launch Live Classroom"
              onPress={handleCreate}
              isLoading={isLoading}
              style={styles.launchButton}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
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
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    padding: 24,
    flexGrow: 1,
    justifyContent: 'center',
  },
  formCard: {
    width: '100%',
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
    marginBottom: 28,
    fontWeight: '500',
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
  codeLabel: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    paddingLeft: 4,
  },
  codeGeneratorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  codeDisplayBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  codeText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 4,
  },
  refreshButton: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  codeDesc: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 28,
    paddingLeft: 4,
    fontWeight: '500',
  },
  launchButton: {
    marginTop: 8,
  },
});
