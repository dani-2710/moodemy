import NetInfo from '@react-native-community/netinfo';
import { useOfflineStore } from '../store/useOfflineStore';
import { supabase } from '../lib/supabase';

let isSyncing = false;
let unsubscribeNetInfo: (() => void) | null = null;

export const initializeSyncService = () => {
  if (unsubscribeNetInfo) return;

  // Initialize from storage on start
  useOfflineStore.getState().initializeOfflineStore();

  // Subscribe to network connectivity changes
  unsubscribeNetInfo = NetInfo.addEventListener((state) => {
    const wasOffline = !useOfflineStore.getState().isOnline;
    const isOnline = !!state.isConnected && !!state.isInternetReachable;

    useOfflineStore.getState().setOnlineStatus(isOnline);

    if (isOnline && wasOffline) {
      console.log('🔄 Moodemy: Connection restored. Flushing offline vote queue...');
      flushOfflineQueue();
    }
  });
};

export const teardownSyncService = () => {
  unsubscribeNetInfo?.();
  unsubscribeNetInfo = null;
};

export const flushOfflineQueue = async () => {
  if (isSyncing) return;
  
  const { queue, isOnline } = useOfflineStore.getState();
  if (queue.length === 0 || !isOnline) return;

  isSyncing = true;
  console.log(`📡 Syncing ${queue.length} offline votes to Supabase...`);

  // Copy queue to process
  const votesToSync = [...queue];

  try {
    // Map offline votes to the schema format
    const votesPayload = votesToSync.map((v) => ({
      session_id: v.session_id,
      user_id: v.user_id,
      mood: v.mood,
      created_at: v.created_at,
    }));

    // Bulk-insert into Supabase
    const { error } = await supabase.from('votes').insert(votesPayload);

    if (error) {
      console.error('❌ Failed to sync offline votes:', error.message);
      // If insertion failed, keep them in queue to retry later
    } else {
      console.log('✅ Offline votes synchronized successfully!');
      // Clear queue
      await useOfflineStore.getState().clearQueue();
    }
  } catch (error) {
    console.error('❌ Error flushing offline queue:', error);
  } finally {
    isSyncing = false;
  }
};
