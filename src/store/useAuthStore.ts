import { create } from 'zustand';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Profile, UserRole } from '../types';

interface AuthState {
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, name: string, role: UserRole) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const buildFallbackProfile = (user: User): Profile => ({
  id: user.id,
  name: user.user_metadata?.name || 'User',
  email: user.email || '',
  role: (user.user_metadata?.role as UserRole) || 'student',
  created_at: new Date().toISOString(),
});

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  isLoading: true,
  error: null,

  initialize: async () => {
    set({ isLoading: true, error: null });
    try {
      // 1. Get existing session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) throw sessionError;

      if (session?.user) {
        // 2. Fetch associated public profile
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profileError) {
          // If the profile does not exist yet (e.g., db trigger was slow or not set up), let's create a temporary fallback
          set({ user: session.user, profile: buildFallbackProfile(session.user), isLoading: false });
        } else {
          set({ user: session.user, profile: profile as Profile, isLoading: false });
        }
      } else {
        set({ user: null, profile: null, isLoading: false });
      }

      // 3. Listen to auth state changes
      supabase.auth.onAuthStateChange(async (event, newSession) => {
        if (newSession?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', newSession.user.id)
            .single();

          set({
            user: newSession.user,
            profile: profile || buildFallbackProfile(newSession.user),
            isLoading: false
          });
        } else {
          set({ user: null, profile: null, isLoading: false });
        }
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to initialize session';
      console.error('Auth initialization error:', err);
      set({ error: message, isLoading: false });
    }
  },

  signIn: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Fetch profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileError) {
        set({ user: data.user, profile: buildFallbackProfile(data.user), isLoading: false });
      } else {
        set({ user: data.user, profile: profile as Profile, isLoading: false });
      }

      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid credentials';
      console.error('Sign-in error:', err);
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  signUp: async (email, password, name, role) => {
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            role,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        // Create profile in case the trigger didn't fire (reliability fallback)
        const newProfile = {
          id: data.user.id,
          name,
          email,
          role,
          created_at: new Date().toISOString(),
        };

        const { error: insertError } = await supabase
          .from('profiles')
          .upsert(newProfile);

        if (insertError) {
          console.warn('Profile upsert warning:', insertError.message);
        }

        set({ user: data.user, profile: newProfile, isLoading: false });
      }

      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      console.error('Sign-up error:', err);
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    try {
      await supabase.auth.signOut();
      set({ user: null, profile: null, isLoading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-out failed';
      console.error('Sign-out error:', err);
      set({ error: message, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
