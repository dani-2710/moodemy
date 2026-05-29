import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../store/useAuthStore';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { GradientView } from '../components/ui/GradientView';

export default function Index() {
  const router = useRouter();
  const { user, profile, isLoading } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;

    if (user && profile) {
      if (profile.role === 'instructor') {
        router.replace('/(instructor)/dashboard');
      } else {
        router.replace('/(student)/home');
      }
    } else {
      router.replace('/(auth)/login');
    }
  }, [user, profile, isLoading, router]);

  return (
    <GradientView style={styles.container}>
      <ActivityIndicator size="large" color="#8B5CF6" />
    </GradientView>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
