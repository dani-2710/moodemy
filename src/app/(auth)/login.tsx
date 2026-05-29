import React, { useState } from 'react';
import { StyleSheet, Text, View, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { GradientView } from '../../components/ui/GradientView';
import { Card } from '../../components/ui/Card';
import { TextInput } from '../../components/ui/TextInput';
import { Button } from '../../components/ui/Button';
import { Mail, Lock } from 'lucide-react-native';

export default function Login() {
  const router = useRouter();
  const signIn = useAuthStore((state) => state.signIn);
  const authError = useAuthStore((state) => state.error);
  const clearAuthError = useAuthStore((state) => state.clearError);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    clearAuthError();

    const result = await signIn(email.trim(), password);

    if (result.success) {
      // Index.tsx will handle the role redirection automatically!
      router.replace('/');
    } else {
      setErrorMsg(result.error || 'Invalid email or password.');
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
            <View style={styles.logoCircle}>
              <Text style={styles.logoEmoji}>⚡</Text>
            </View>
            <Text style={styles.title}>Moodemy</Text>
            <Text style={styles.subtitle}>Real-time Classroom Engagement Intelligence</Text>
          </View>

          <Card variant="glass" style={styles.card}>
            <Text style={styles.cardTitle}>Welcome Back</Text>
            <Text style={styles.cardSubtitle}>Sign in to access your dashboard</Text>

            {(errorMsg || authError) && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMsg || authError}</Text>
              </View>
            )}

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
              placeholder="Enter your password"
              label="Password"
              secureTextEntry
              autoCapitalize="none"
              icon={<Lock size={20} color="rgba(255, 255, 255, 0.4)" />}
            />

            <Button
              title="Sign In"
              onPress={handleLogin}
              isLoading={isLoading}
              style={styles.signInButton}
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>Do not have an account? </Text>
              <Pressable onPress={() => { clearAuthError(); router.push('/(auth)/register'); }}>
                <Text style={styles.registerLink}>Sign Up</Text>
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
    marginBottom: 32,
  },
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  logoEmoji: {
    fontSize: 32,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 1,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    fontWeight: '500',
  },
  card: {
    width: '100%',
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 14,
    marginTop: 4,
    marginBottom: 24,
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
  signInButton: {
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
  registerLink: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '700',
  },
});
