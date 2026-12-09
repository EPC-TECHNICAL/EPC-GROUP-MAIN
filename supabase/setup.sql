-- ============================================================================
-- EPC Group Contact Form Database Setup
-- ============================================================================
-- Run this script in Supabase SQL Editor to create the database schema
-- and Row Level Security (RLS) policies
-- ============================================================================

-- Create contact_submissions table
CREATE TABLE public.contact_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'read', 'responded', 'archived')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- Indexes for Performance
-- ============================================================================

-- Index for filtering by status (admin dashboard)
CREATE INDEX idx_contact_submissions_status ON public.contact_submissions(status);

-- Index for sorting by creation date (newest first)
CREATE INDEX idx_contact_submissions_created_at ON public.contact_submissions(created_at DESC);

-- ============================================================================
-- Row Level Security (RLS) - Security Policies
-- ============================================================================

-- Enable RLS on the table
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- Policy 1: Allow PUBLIC to INSERT (contact form submissions)
-- Anyone can submit a contact form without authentication
CREATE POLICY "Allow public inserts"
  ON public.contact_submissions
  FOR INSERT
  TO PUBLIC
  WITH CHECK (true);

-- Policy 2: Allow AUTHENTICATED users to SELECT (admin dashboard)
-- Only logged-in admins can view submissions
CREATE POLICY "Allow authenticated read"
  ON public.contact_submissions
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy 3: Allow AUTHENTICATED users to UPDATE (status changes)
-- Only logged-in admins can change submission status
CREATE POLICY "Allow authenticated update"
  ON public.contact_submissions
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- Comments for Documentation
-- ============================================================================

COMMENT ON TABLE public.contact_submissions IS 'Stores contact form submissions from website visitors';
COMMENT ON COLUMN public.contact_submissions.id IS 'Unique identifier for each submission';
COMMENT ON COLUMN public.contact_submissions.name IS 'Full name of the person submitting the form';
COMMENT ON COLUMN public.contact_submissions.email IS 'Email address for contact';
COMMENT ON COLUMN public.contact_submissions.company IS 'Company name (optional)';
COMMENT ON COLUMN public.contact_submissions.phone IS 'Phone number (optional)';
COMMENT ON COLUMN public.contact_submissions.message IS 'The main inquiry message';
COMMENT ON COLUMN public.contact_submissions.status IS 'Status of submission: new, read, responded, or archived';
COMMENT ON COLUMN public.contact_submissions.created_at IS 'Timestamp when submission was received';
COMMENT ON COLUMN public.contact_submissions.updated_at IS 'Timestamp when status was last updated';

-- ============================================================================
-- Setup Complete
-- ============================================================================
-- The database is now ready for:
-- 1. Contact form submissions (public, no auth required)
-- 2. Admin dashboard access (requires authentication)
-- 3. Email notifications (via triggers in triggers.sql)
-- ============================================================================
