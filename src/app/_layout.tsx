import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '../store/useAuthStore';
import { initializeSyncService, teardownSyncService } from '../services/syncService';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { GradientView } from '../components/ui/GradientView';

// 1. Create a global Query Client for caching API requests
const queryClient = new QueryClient();

export default function RootLayout() {
  const initializeAuth = useAuthStore((state) => state.initialize);
  const isLoading = useAuthStore((state) => state.isLoading);

  useEffect(() => {
    // 2. Initialize Auth state and subscribe to session updates
    initializeAuth();

    // 3. Initialize background sync listener (NetInfo)
    initializeSyncService();

    return () => teardownSyncService();
  }, [initializeAuth]);

  if (isLoading) {
    return (
      <GradientView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8B5CF6" />
      </GradientView>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#090514' },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" options={{ gestureEnabled: false }} />
        <Stack.Screen name="(student)" options={{ gestureEnabled: false }} />
        <Stack.Screen name="(instructor)" options={{ gestureEnabled: false }} />
      </Stack>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
