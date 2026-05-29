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
