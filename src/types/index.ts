// ============================================================================
// Moodemy TypeScript Types
// ============================================================================

export type UserRole = 'student' | 'instructor';

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Session {
  id: string;
  code: string;
  course_name: string;
  instructor_id: string;
  is_active: boolean;
  started_at: string;
  ended_at: string | null;
}

export type MoodType = 'engaged' | 'neutral' | 'bored' | 'confused';

export type MoodCountKey = 'engaged_count' | 'neutral_count' | 'bored_count' | 'confused_count';

export interface Vote {
  id: string;
  session_id: string;
  user_id: string;
  mood: MoodType;
  created_at: string;
}

export interface AnalyticsSnapshot {
  id: string;
  session_id: string;
  timestamp: string;
  engaged_count: number;
  neutral_count: number;
  bored_count: number;
  confused_count: number;
  total_participants: number;
}

export interface OfflineVote {
  id: string;
  session_id: string;
  user_id: string;
  mood: MoodType;
  created_at: string;
}

export interface SessionInsight {
  type: 'info' | 'warning' | 'success';
  message: string;
  timestamp?: string;
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile & Record<string, unknown>;
        Insert: Omit<Profile, 'created_at'> & { created_at?: string } & Record<string, unknown>;
        Update: Partial<Omit<Profile, 'id'>> & Record<string, unknown>;
        Relationships: [];
      };
      sessions: {
        Row: Session & Record<string, unknown>;
        Insert: {
          id?: string;
          code: string;
          course_name: string;
          instructor_id: string;
          is_active?: boolean;
          started_at?: string;
          ended_at?: string | null;
        } & Record<string, unknown>;
        Update: Partial<Omit<Session, 'id'>> & Record<string, unknown>;
        Relationships: [];
      };
      votes: {
        Row: Vote & Record<string, unknown>;
        Insert: {
          id?: string;
          session_id: string;
          user_id: string;
          mood: MoodType;
          created_at?: string;
        } & Record<string, unknown>;
        Update: Partial<Omit<Vote, 'id'>> & Record<string, unknown>;
        Relationships: [];
      };
      analytics_snapshots: {
        Row: AnalyticsSnapshot & Record<string, unknown>;
        Insert: {
          id?: string;
          session_id: string;
          timestamp?: string;
          engaged_count?: number;
          neutral_count?: number;
          bored_count?: number;
          confused_count?: number;
          total_participants?: number;
        } & Record<string, unknown>;
        Update: Partial<Omit<AnalyticsSnapshot, 'id'>> & Record<string, unknown>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
  };
};
