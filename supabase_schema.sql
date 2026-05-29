-- ============================================================================
-- Moodemy — Supabase PostgreSQL Database Schema
-- ============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create Profiles Table (Stores user roles, extending Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('student', 'instructor')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS for Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. Create Sessions Table (Lectures or classrooms started by instructors)
CREATE TABLE IF NOT EXISTS public.sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(6) UNIQUE NOT NULL, -- 6-character alphanumeric session code (uppercase)
    course_name TEXT NOT NULL,
    instructor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    ended_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS for Sessions
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

-- 4. Create Votes Table (Live classroom feedback)
CREATE TABLE IF NOT EXISTS public.votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES public.sessions(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    mood TEXT NOT NULL CHECK (mood IN ('engaged', 'neutral', 'bored', 'confused')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS for Votes
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- 5. Create Analytics Snapshots Table (Caches interval-based classroom state for replays)
CREATE TABLE IF NOT EXISTS public.analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES public.sessions(id) ON DELETE CASCADE NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    engaged_count INTEGER DEFAULT 0 NOT NULL,
    neutral_count INTEGER DEFAULT 0 NOT NULL,
    bored_count INTEGER DEFAULT 0 NOT NULL,
    confused_count INTEGER DEFAULT 0 NOT NULL,
    total_participants INTEGER DEFAULT 0 NOT NULL
);

-- Enable RLS for Snapshots
ALTER TABLE public.analytics_snapshots ENABLE ROW LEVEL SECURITY;

-- Unique constraint on session_id and rounded timestamp to allow clean upserting
ALTER TABLE public.analytics_snapshots ADD CONSTRAINT unique_session_timestamp UNIQUE (session_id, timestamp);

-- ============================================================================
-- INDEXES FOR MAXIMUM QUERY PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_sessions_code ON public.sessions(code) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_sessions_instructor ON public.sessions(instructor_id);
CREATE INDEX IF NOT EXISTS idx_votes_session_mood ON public.votes(session_id, mood);
CREATE INDEX IF NOT EXISTS idx_votes_user_session ON public.votes(user_id, session_id);
CREATE INDEX IF NOT EXISTS idx_snapshots_session_time ON public.analytics_snapshots(session_id, timestamp ASC);

-- Enable Supabase Realtime streaming for the tables consumed by the mobile app.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'sessions'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'votes'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.votes;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'analytics_snapshots'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.analytics_snapshots;
    END IF;
END $$;

-- ============================================================================
-- AUTOMATED TRIGGERS & PL/pgSQL FUNCTIONS
-- ============================================================================

-- Function to handle new signups on Supabase Auth and link them automatically to public.profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'role', 'student')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for auth signup
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger Function: Aggregates active votes into snapshots automatically on new vote casts
-- It rounds the vote's timestamp to the nearest 15-second interval and updates/creates the snapshot
CREATE OR REPLACE FUNCTION public.record_vote_snapshot()
RETURNS TRIGGER AS $$
DECLARE
    v_snapshot_time TIMESTAMP WITH TIME ZONE;
    v_session_id UUID;
    v_engaged INTEGER;
    v_neutral INTEGER;
    v_bored INTEGER;
    v_confused INTEGER;
    v_total INTEGER;
BEGIN
    v_session_id := NEW.session_id;
    
    -- Round current timestamp to 15-second intervals for detailed timeline and replays
    v_snapshot_time := date_trunc('minute', NEW.created_at) + 
                       (EXTRACT(second FROM NEW.created_at)::integer / 15 * 15) * INTERVAL '1 second';
    
    -- Get count of mood cast in the last 5 minutes of active votes (presence window)
    SELECT 
        COUNT(*) FILTER (WHERE mood = 'engaged'),
        COUNT(*) FILTER (WHERE mood = 'neutral'),
        COUNT(*) FILTER (WHERE mood = 'bored'),
        COUNT(*) FILTER (WHERE mood = 'confused'),
        COUNT(DISTINCT user_id)
    INTO v_engaged, v_neutral, v_bored, v_confused, v_total
    FROM public.votes
    WHERE session_id = v_session_id
      AND created_at >= (NEW.created_at - INTERVAL '5 minutes')
      AND created_at <= NEW.created_at;

    -- Upsert the computed counts for this 15-second bucket
    INSERT INTO public.analytics_snapshots (
        session_id, 
        timestamp, 
        engaged_count, 
        neutral_count, 
        bored_count, 
        confused_count, 
        total_participants
    )
    VALUES (
        v_session_id, 
        v_snapshot_time, 
        v_engaged, 
        v_neutral, 
        v_bored, 
        v_confused, 
        v_total
    )
    ON CONFLICT (session_id, timestamp) 
    DO UPDATE SET
        engaged_count = EXCLUDED.engaged_count,
        neutral_count = EXCLUDED.neutral_count,
        bored_count = EXCLUDED.bored_count,
        confused_count = EXCLUDED.confused_count,
        total_participants = EXCLUDED.total_participants;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for vote insertion
CREATE OR REPLACE TRIGGER on_vote_cast
    AFTER INSERT ON public.votes
    FOR EACH ROW EXECUTE FUNCTION public.record_vote_snapshot();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- PROFILES POLICIES
DROP POLICY IF EXISTS "Allow public read of profiles" ON public.profiles;
CREATE POLICY "Allow public read of profiles"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow users to insert own profile fallback" ON public.profiles;
CREATE POLICY "Allow users to insert own profile fallback"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Allow users to update own profile" ON public.profiles;
CREATE POLICY "Allow users to update own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id);

-- SESSIONS POLICIES
DROP POLICY IF EXISTS "Allow all authenticated users to read sessions" ON public.sessions;
CREATE POLICY "Allow all authenticated users to read sessions"
    ON public.sessions FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow instructors to insert sessions" ON public.sessions;
CREATE POLICY "Allow instructors to insert sessions"
    ON public.sessions FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'instructor'
        )
    );

DROP POLICY IF EXISTS "Allow instructors to update their own sessions" ON public.sessions;
CREATE POLICY "Allow instructors to update their own sessions"
    ON public.sessions FOR UPDATE
    TO authenticated
    USING (instructor_id = auth.uid())
    WITH CHECK (instructor_id = auth.uid());

-- VOTES POLICIES
DROP POLICY IF EXISTS "Allow students to view their own votes" ON public.votes;
CREATE POLICY "Allow students to view their own votes"
    ON public.votes FOR SELECT
    TO authenticated
    USING (
        auth.uid() = user_id OR 
        EXISTS (
            SELECT 1 FROM public.sessions s
            WHERE s.id = session_id AND s.instructor_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Allow students to cast votes in active sessions" ON public.votes;
CREATE POLICY "Allow students to cast votes in active sessions"
    ON public.votes FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = user_id AND
        EXISTS (
            SELECT 1 FROM public.sessions s
            WHERE s.id = session_id AND s.is_active = TRUE
        )
    );

-- ANALYTICS SNAPSHOTS POLICIES
DROP POLICY IF EXISTS "Allow all authenticated users to view analytics snapshots" ON public.analytics_snapshots;
CREATE POLICY "Allow all authenticated users to view analytics snapshots"
    ON public.analytics_snapshots FOR SELECT
    TO authenticated
    USING (true);
