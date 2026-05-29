import React, { useState } from 'react';
import { StyleSheet, Text, View, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { GradientView } from '../../components/ui/GradientView';
import { Card } from '../../components/ui/Card';
import { TextInput } from '../../components/ui/TextInput';
import { Button } from '../../components/ui/Button';
import { User, Mail, Lock, CheckCircle2 } from 'lucide-react-native';
import { UserRole } from '../../types';

export default function Register() {
  const router = useRouter();
  const signUp = useAuthStore((state) => state.signUp);
  const authError = useAuthStore((state) => state.error);
  const clearAuthError = useAuthStore((state) => state.clearError);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setErrorMsg('Please fill in all input fields.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    clearAuthError();

    const result = await signUp(
      email.trim(),
      password,
      name.trim(),
      role
    );

    if (result.success) {
      // Direct replace to boot index which will steer them based on role
      router.replace('/');
    } else {
      setErrorMsg(result.error || 'Failed to register account.');
      setIsLoading(false);
    }
  };

  return (
    <GradientView>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.title}>Join Moodemy</Text>
            <Text style={styles.subtitle}>Unlock real-time educational analytics intelligence</Text>
          </View>

          <Card variant="glass" style={styles.card}>
            <Text style={styles.cardTitle}>Create Account</Text>
            <Text style={styles.cardSubtitle}>Get started in seconds</Text>

            {(errorMsg || authError) && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMsg || authError}</Text>
              </View>
            )}

            {/* Custom Role Selector Toggle Cards */}
            <Text style={styles.roleLabel}>Choose Your Account Role</Text>
            <View style={styles.roleSelectorRow}>
              <Pressable
                onPress={() => setRole('student')}
                style={[
                  styles.roleCard,
                  role === 'student' && styles.roleCardActive,
                ]}
              >
                <View style={styles.roleCircle}>
                  <Text style={styles.roleEmoji}>😃</Text>
                </View>
                <Text style={[styles.roleTitle, role === 'student' && styles.roleTextActive]}>Student</Text>
                <Text style={styles.roleDesc}>Join lectures and submit live reactions</Text>
                {role === 'student' && <CheckCircle2 size={16} color="#8B5CF6" style={styles.checkIcon} />}
              </Pressable>

              <Pressable
                onPress={() => setRole('instructor')}
                style={[
                  styles.roleCard,
                  role === 'instructor' && styles.roleCardActive,
                ]}
              >
                <View style={styles.roleCircle}>
                  <Text style={styles.roleEmoji}>📊</Text>
                </View>
                <Text style={[styles.roleTitle, role === 'instructor' && styles.roleTextActive]}>Instructor</Text>
                <Text style={styles.roleDesc}>Start sessions and view live analytics</Text>
                {role === 'instructor' && <CheckCircle2 size={16} color="#8B5CF6" style={styles.checkIcon} />}
              </Pressable>
            </View>

            <TextInput
              value={name}
              onChangeText={(t) => { setName(t); setErrorMsg(null); }}
              placeholder="Enter your full name"
              label="Full Name"
              icon={<User size={20} color="rgba(255, 255, 255, 0.4)" />}
            />

            <TextInput
              value={email}
              onChangeText={(t) => { setEmail(t); setErrorMsg(null); }}
              placeholder="Enter your university email"
              label="University Email"
              keyboardType="email-address"
              autoCapitalize="none"
              icon={<Mail size={20} color="rgba(255, 255, 255, 0.4)" />}
            />

            <TextInput
              value={password}
              onChangeText={(t) => { setPassword(t); setErrorMsg(null); }}
              placeholder="Min 6 characters"
              label="Password"
              secureTextEntry
              autoCapitalize="none"
              icon={<Lock size={20} color="rgba(255, 255, 255, 0.4)" />}
            />

            <Button
              title="Sign Up"
              onPress={handleRegister}
              isLoading={isLoading}
              style={styles.signUpButton}
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <Pressable onPress={() => { clearAuthError(); router.back(); }}>
                <Text style={styles.loginLink}>Sign In</Text>
              </Pressable>
            </View>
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
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    fontWeight: '500',
    paddingHorizontal: 8,
  },
  card: {
    width: '100%',
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 20,
    fontWeight: '500',
  },
  roleLabel: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    paddingLeft: 4,
  },
  roleSelectorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  roleCard: {
    flex: 0.48,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    padding: 12,
    alignItems: 'center',
    position: 'relative',
  },
  roleCardActive: {
    borderColor: '#8B5CF6',
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
  },
  roleCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  roleEmoji: {
    fontSize: 20,
  },
  roleTitle: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 14,
    fontWeight: '700',
  },
  roleTextActive: {
    color: '#FFFFFF',
  },
  roleDesc: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '500',
    lineHeight: 11,
  },
  checkIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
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
  signUpButton: {
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 14,
    fontWeight: '500',
  },
  loginLink: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '700',
  },
});
