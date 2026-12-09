-- ============================================================================
-- Database Triggers for Email Notifications
-- ============================================================================
-- Run this script AFTER setup.sql to enable automatic email notifications
-- when contact form submissions are received
--
-- Prerequisites:
-- 1. Edge Functions must be deployed: `supabase functions deploy send-contact-email`
-- 2. Secrets must be set: RESEND_API_KEY and ADMIN_EMAIL
-- ============================================================================

-- ============================================================================
-- Enable HTTP Extension (required for calling Edge Functions)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS http;

-- ============================================================================
-- Function to Send Emails on New Submission
-- ============================================================================

CREATE OR REPLACE FUNCTION public.notify_contact_submission()
RETURNS TRIGGER AS $$
BEGIN
  -- Call the send-contact-email Edge Function
  -- This function will send:
  -- 1. Acknowledgment email to the customer
  -- 2. Alert email to the admin

  PERFORM http_post(
    -- Edge Function URL (use your Supabase project URL)
    (SELECT current_setting('app.supabase_url')) || '/functions/v1/send-contact-email',
    -- Submission data as JSON
    jsonb_build_object(
      'name', NEW.name,
      'email', NEW.email,
      'company', NEW.company,
      'phone', NEW.phone,
      'message', NEW.message
    ),
    -- Content type header
    'application/json'
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Trigger to Fire on New Submissions
-- ============================================================================

-- Drop trigger if it exists (for clean re-runs)
DROP TRIGGER IF EXISTS contact_submission_trigger ON public.contact_submissions;

-- Create trigger that fires AFTER a new submission is inserted
CREATE TRIGGER contact_submission_trigger
AFTER INSERT ON public.contact_submissions
FOR EACH ROW
EXECUTE FUNCTION public.notify_contact_submission();

-- ============================================================================
-- Optional: SMS Notification Trigger (for admin alerts)
-- ============================================================================
-- Uncomment this section if you want to add SMS alerts via Twilio
-- Prerequisites: SMS Edge Function deployed and Twilio secrets configured

/*

CREATE OR REPLACE FUNCTION public.notify_contact_sms()
RETURNS TRIGGER AS $$
BEGIN
  -- Call the send-contact-sms Edge Function
  PERFORM http_post(
    (SELECT current_setting('app.supabase_url')) || '/functions/v1/send-contact-sms',
    jsonb_build_object(
      'name', NEW.name,
      'email', NEW.email,
      'company', NEW.company
    ),
    'application/json'
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS contact_sms_trigger ON public.contact_submissions;

CREATE TRIGGER contact_sms_trigger
AFTER INSERT ON public.contact_submissions
FOR EACH ROW
EXECUTE FUNCTION public.notify_contact_sms();

*/

-- ============================================================================
-- Trigger Setup Complete
-- ============================================================================
-- When someone submits the contact form:
-- 1. Data is inserted into contact_submissions table
-- 2. Trigger fires automatically
-- 3. Edge Function is called with submission data
-- 4. Emails are sent:
--    - Acknowledgment to customer
--    - Alert to admin (ADMIN_EMAIL secret)
--    - SMS to admin (optional, requires Twilio setup)
--
-- To verify the trigger is working:
-- 1. Submit a form at /#/contact
-- 2. Check Supabase > Table Editor > contact_submissions (data should appear)
-- 3. Check your emails (you should receive both acknowledgment and alert)
-- ============================================================================
