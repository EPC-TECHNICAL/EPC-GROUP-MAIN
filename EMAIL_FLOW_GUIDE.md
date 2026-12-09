# 📧 Email Notification Flow Guide

## ✅ Confirmed Flow

```
Customer submits contact form
         ↓
   Data validated
   Sent to Supabase
         ↓
   Database Trigger fires
         ↓
    ┌────────────────────────┐
    │  Edge Function Called   │
    └────────────────────────┘
         ↓
    ┌─────────────────────────────────────────┐
    │                                         │
    ↓                                         ↓
EMAIL TO CUSTOMER                      EMAIL TO ADMIN
(Acknowledgment)                        (Alert)
├─ Subject: ✅ We got your message    ├─ Subject: 📬 New Submission
├─ Message: Details they submitted    ├─ Message: Full details
├─ Tone: Professional & warm          ├─ Tone: Professional & urgent
├─ Call-to-action: What's next?       ├─ Call-to-action: View in dashboard
└─ Sent from: noreply@epc-group.dev   └─ Sent from: noreply@epc-group.dev
```

---

## 🎯 Complete Setup (Step-by-Step)

### Step 1: Database Setup ✅
Already done! Table created with RLS policies.

### Step 2: Supabase Configuration

#### Create Supabase Table:
```sql
CREATE TABLE public.contact_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'new',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public inserts
CREATE POLICY "Allow public inserts"
  ON public.contact_submissions
  FOR INSERT
  TO PUBLIC
  WITH CHECK (true);

-- Policy: Authenticated read
CREATE POLICY "Allow authenticated read"
  ON public.contact_submissions
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Authenticated update
CREATE POLICY "Allow authenticated update"
  ON public.contact_submissions
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
```

---

### Step 3: Email Service Setup

#### Option A: Resend (RECOMMENDED)

**1. Create Account:**
- Go to https://resend.com
- Sign up (free: 100 emails/day)
- Get API key from dashboard

**2. Set Supabase Secrets:**
```bash
supabase secrets set RESEND_API_KEY=your_api_key_here
supabase secrets set ADMIN_EMAIL=admin@epc-group.dev
```

**3. Create Edge Function:**
```bash
supabase functions new send-contact-email
```

**4. Add Function Code:**

File: `supabase/functions/send-contact-email/index.ts`

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")
const ADMIN_EMAIL = Deno.env.get("ADMIN_EMAIL")

serve(async (req) => {
  try {
    const { name, email, company, phone, message } = await req.json()

    if (!name || !email || !message) {
      return new Response("Missing required fields", { status: 400 })
    }

    // EMAIL 1: Send to Customer (Acknowledgment)
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "EPC Group <noreply@epc-group.dev>",
        to: email,
        subject: "✅ We received your message - EPC Group",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Thank you, ${name}!</h2>
            <p>We've received your message and will respond within 24 hours.</p>
            
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Your Message Summary:</h3>
              <p><strong>Name:</strong> ${name}</p>
              ${company ? `<p><strong>Company:</strong> ${company}</p>` : ""}
              ${phone ? `<p><strong>Phone:</strong> ${phone}</p>` : ""}
              <p><strong>Message:</strong></p>
              <p>${message.replace(/\n/g, "<br>")}</p>
            </div>

            <p style="color: #666;">We appreciate your inquiry and will be in touch soon!</p>
            <p style="color: #999; font-size: 12px;">© 2026 EPC Group</p>
          </div>
        `,
      }),
    })

    // EMAIL 2: Send to Admin (Alert)
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "EPC Group <noreply@epc-group.dev>",
        to: ADMIN_EMAIL,
        subject: `📬 New Contact: ${name}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #e5231b;">🎉 New Contact Form Submission</h2>
            
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px;">
              <p><strong>From:</strong> ${name}</p>
              <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
              ${company ? `<p><strong>Company:</strong> ${company}</p>` : ""}
              ${phone ? `<p><strong>Phone:</strong> ${phone}</p>` : ""}
              <p><strong>Message:</strong></p>
              <p>${message.replace(/\n/g, "<br>")}</p>
              <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            </div>

            <div style="margin: 20px 0;">
              <a href="https://site-2-mu-one.vercel.app/#/admin" 
                 style="background: #e5231b; color: white; padding: 12px 24px; border-radius: 4px; text-decoration: none; display: inline-block;">
                View in Admin Dashboard
              </a>
            </div>
          </div>
        `,
      }),
    })

    return new Response(
      JSON.stringify({ success: true, message: "Emails sent" }),
      { headers: { "Content-Type": "application/json" } }
    )
  } catch (error) {
    console.error("Error:", error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
})
```

**5. Deploy Function:**
```bash
supabase functions deploy send-contact-email
```

---

### Step 4: Create Database Trigger

In Supabase SQL Editor, create trigger:

```sql
-- Enable HTTP extension
CREATE EXTENSION IF NOT EXISTS http;

-- Create trigger function
CREATE OR REPLACE FUNCTION public.send_contact_emails()
RETURNS TRIGGER AS $$
BEGIN
  -- Call Edge Function with form data
  PERFORM http_post(
    (SELECT current_setting('app.supabase_url')) || '/functions/v1/send-contact-email',
    jsonb_build_object(
      'name', NEW.name,
      'email', NEW.email,
      'company', NEW.company,
      'phone', NEW.phone,
      'message', NEW.message
    ),
    'application/json'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS contact_email_trigger ON public.contact_submissions;

-- Create new trigger
CREATE TRIGGER contact_email_trigger
AFTER INSERT ON public.contact_submissions
FOR EACH ROW
EXECUTE FUNCTION public.send_contact_emails();
```

---

## 📱 Optional: SMS Alert to Admin

Add SMS for critical alerts:

```bash
supabase functions new send-contact-sms
```

File: `supabase/functions/send-contact-sms/index.ts`

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const TWILIO_ACCOUNT_SID = Deno.env.get("TWILIO_ACCOUNT_SID")
const TWILIO_AUTH_TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN")
const TWILIO_PHONE = Deno.env.get("TWILIO_PHONE")
const ADMIN_PHONE = Deno.env.get("ADMIN_PHONE")

serve(async (req) => {
  try {
    const { name, email } = await req.json()

    if (!ADMIN_PHONE) {
      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      })
    }

    const authString = `${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`
    const base64Auth = btoa(authString)

    await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${base64Auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          From: TWILIO_PHONE,
          To: ADMIN_PHONE,
          Body: `📬 New inquiry from ${name} (${email})`,
        }).toString(),
      }
    )

    return new Response(
      JSON.stringify({ success: true, message: "SMS sent" }),
      { headers: { "Content-Type": "application/json" } }
    )
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
})
```

Create SMS trigger:

```sql
-- SMS trigger
CREATE OR REPLACE FUNCTION public.send_contact_sms()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM http_post(
    (SELECT current_setting('app.supabase_url')) || '/functions/v1/send-contact-sms',
    jsonb_build_object(
      'name', NEW.name,
      'email', NEW.email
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
EXECUTE FUNCTION public.send_contact_sms();
```

---

## 🧪 Testing the Flow

### Test Locally:
1. Go to `http://localhost:5173/#/contact`
2. Submit form with **real email** you can check
3. Wait 10 seconds
4. Check both inboxes

### Test on Production:
1. Go to `https://site-2-mu-one.vercel.app/#/contact`
2. Submit form
3. Check both inboxes
4. View submission in admin dashboard

---

## 📊 Expected Emails

### Email 1: Customer Acknowledgment
```
FROM:    noreply@epc-group.dev
TO:      customer@example.com
SUBJECT: ✅ We received your message - EPC Group

CONTENT:
- Thank you message
- Summary of their submission
- Professional tone
- Expectation setting (24-hour response)
```

### Email 2: Admin Alert
```
FROM:    noreply@epc-group.dev
TO:      admin@epc-group.dev
SUBJECT: 📬 New Contact: [Customer Name]

CONTENT:
- Full submission details
- Customer contact info
- Complete message
- Link to admin dashboard
- Timestamp
```

### SMS 3 (Optional): Admin Alert
```
FROM:    Twilio Phone Number
TO:      Admin Phone
MESSAGE: 📬 New inquiry from [Name] ([email])
```

---

## ✅ Verification Checklist

After setup:

- [ ] Resend account created
- [ ] API key generated
- [ ] Supabase secrets configured
- [ ] Edge Function deployed
- [ ] Database trigger created
- [ ] Test submission sent
- [ ] Customer received acknowledgment
- [ ] Admin received alert
- [ ] Admin dashboard shows submission
- [ ] Status can be changed
- [ ] (Optional) SMS received by admin

---

## 🚀 Complete Setup Commands

```bash
# 1. Set Resend API key
supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxxx

# 2. Set admin email
supabase secrets set ADMIN_EMAIL=admin@epc-group.dev

# 3. Create email function
supabase functions new send-contact-email
# (Add code from above)

# 4. Deploy email function
supabase functions deploy send-contact-email

# 5. Create database trigger (via SQL editor)
# (Run SQL from above)

# 6. Test by submitting a form
# Go to http://localhost:5173/#/contact
# Submit form with real email
```

---

## 📈 Cost

| Service | Free Tier | Cost |
|---------|-----------|------|
| Resend | 100 emails/day | $1 per 100 extra |
| Supabase Edge | Included | Included |
| Twilio SMS | $15 credit | ~$0.01 per SMS |

**Monthly cost for 100 submissions:** ~$3-5

---

## 🎯 Flow Summary

```
Submission → Trigger → Email Function → 2 Emails Sent
  ↓           ↓            ↓               ↓
Data saved  Auto-call   Process data   Customer ACK
to DB       function    & templates     Admin Alert
```

---

## ❓ Common Questions

**Q: When are emails sent?**
A: Within 2-3 seconds of form submission (async)

**Q: Can I customize email templates?**
A: Yes! Edit HTML in Edge Function code

**Q: What if email fails?**
A: Check Supabase function logs for errors

**Q: Can I send SMS instead of email?**
A: Yes! Set up Twilio as shown above

**Q: How do I test without real emails?**
A: Use test email addresses in Resend dashboard

---

This is your complete email notification system! 🎉
