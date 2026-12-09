# Email & SMS Notifications Setup Guide

## 🎯 Overview

Add automated notifications when someone submits a contact form:
- ✅ **Email to Client** - Confirmation that we received their message
- ✅ **Email to Admin** - New submission alert with full details
- ✅ **SMS to Admin** - Instant SMS alert for urgent attention

---

## 📧 Email Notifications Setup

### Option 1: Supabase Built-in Email (Recommended for Dev/Test)

**Free tier:** 50 emails/month. Good for testing.

1. Go to **Supabase Dashboard** → **Email Templates**
2. Configure sender email
3. Create custom email templates

### Option 2: Resend (Recommended for Production)

**Free tier:** 100 emails/day. Perfect for production.

#### Step 1: Create Resend Account
- Go to https://resend.com
- Sign up for free
- Create API key in dashboard
- Verify your domain (or use Resend domain initially)

#### Step 2: Create Supabase Edge Function

```bash
# Initialize Supabase Edge Functions (if not already done)
supabase init

# Create email notification function
supabase functions new send-contact-email
```

#### Step 3: Edit the Function

Create/edit `supabase/functions/send-contact-email/index.ts`:

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
const ADMIN_EMAIL = Deno.env.get("ADMIN_EMAIL") || "admin@epc-group.dev"

serve(async (req) => {
  try {
    const { name, email, company, phone, message } = await req.json()

    // Validate required fields
    if (!name || !email || !message) {
      return new Response("Missing required fields", { status: 400 })
    }

    // Email to client (confirmation)
    const clientEmailResponse = await fetch("https://api.resend.com/emails", {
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
            <p>We've received your message and will get back to you within 24 hours.</p>
            
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3>Your Message</h3>
              <p><strong>Name:</strong> ${name}</p>
              ${company ? `<p><strong>Company:</strong> ${company}</p>` : ""}
              ${phone ? `<p><strong>Phone:</strong> ${phone}</p>` : ""}
              <p><strong>Message:</strong></p>
              <p>${message.replace(/\n/g, "<br>")}</p>
            </div>

            <p style="color: #666; font-size: 12px;">
              © 2026 EPC Group. All rights reserved.
            </p>
          </div>
        `,
      }),
    })

    if (!clientEmailResponse.ok) {
      console.error("Failed to send client email:", await clientEmailResponse.text())
    }

    // Email to admin (notification with details)
    const adminEmailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "EPC Group <noreply@epc-group.dev>",
        to: ADMIN_EMAIL,
        subject: `📬 New Contact Form Submission from ${name}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>New Contact Form Submission 🎉</h2>
            
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Name:</strong> ${name}</p>
              <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
              ${company ? `<p><strong>Company:</strong> ${company}</p>` : ""}
              ${phone ? `<p><strong>Phone:</strong> ${phone}</p>` : ""}
              <p><strong>Message:</strong></p>
              <p>${message.replace(/\n/g, "<br>")}</p>
              <p><strong>Submitted at:</strong> ${new Date().toLocaleString()}</p>
            </div>

            <div style="margin: 20px 0;">
              <a href="${SUPABASE_URL.replace("https://", "https://app.")}/#/admin" 
                 style="background: #e5231b; color: white; padding: 10px 20px; border-radius: 4px; text-decoration: none; display: inline-block;">
                View in Admin Dashboard
              </a>
            </div>
          </div>
        `,
      }),
    })

    if (!adminEmailResponse.ok) {
      console.error("Failed to send admin email:", await adminEmailResponse.text())
    }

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

#### Step 4: Set Environment Variables

```bash
# In Supabase Project Settings → Edge Functions → Secrets
supabase secrets set RESEND_API_KEY=your_resend_api_key
supabase secrets set ADMIN_EMAIL=admin@epc-group.dev
```

#### Step 5: Deploy Function

```bash
supabase functions deploy send-contact-email
```

#### Step 6: Create Database Trigger

In Supabase SQL Editor:

```sql
-- Enable HTTP extension
CREATE EXTENSION IF NOT EXISTS http;

-- Create function to call Edge Function
CREATE OR REPLACE FUNCTION public.notify_contact_submission()
RETURNS TRIGGER AS $$
BEGIN
  -- Call Edge Function
  SELECT
    http_post(
      (SELECT value FROM secrets WHERE name = 'SUPABASE_URL') || '/functions/v1/send-contact-email',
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

-- Create trigger
CREATE TRIGGER contact_submission_trigger
AFTER INSERT ON public.contact_submissions
FOR EACH ROW
EXECUTE FUNCTION public.notify_contact_submission();
```

---

## 📱 SMS Notifications Setup

### Using Twilio (Recommended)

#### Step 1: Create Twilio Account
- Go to https://www.twilio.com
- Sign up for free (includes $15 credit)
- Create a project and get API key
- Get a Twilio phone number
- Verify your personal number for SMS

#### Step 2: Create SMS Function

Create `supabase/functions/send-contact-sms/index.ts`:

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const TWILIO_ACCOUNT_SID = Deno.env.get("TWILIO_ACCOUNT_SID")
const TWILIO_AUTH_TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN")
const TWILIO_PHONE = Deno.env.get("TWILIO_PHONE")
const ADMIN_PHONE = Deno.env.get("ADMIN_PHONE")

serve(async (req) => {
  try {
    const { name, email, company } = await req.json()

    if (!ADMIN_PHONE) {
      console.log("SMS notifications disabled (no ADMIN_PHONE)")
      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      })
    }

    // Create authorization header
    const authString = `${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`
    const base64Auth = btoa(authString)

    const smsResponse = await fetch(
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
          Body: `🎉 New contact from ${name} (${email})${
            company ? ` at ${company}` : ""
          }. Check admin dashboard: ${Deno.env.get("SUPABASE_URL")}/admin`,
        }).toString(),
      }
    )

    if (!smsResponse.ok) {
      console.error("Failed to send SMS:", await smsResponse.text())
    }

    return new Response(JSON.stringify({ success: true, message: "SMS sent" }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error("Error:", error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
})
```

#### Step 3: Set Environment Variables

```bash
supabase secrets set TWILIO_ACCOUNT_SID=your_account_sid
supabase secrets set TWILIO_AUTH_TOKEN=your_auth_token
supabase secrets set TWILIO_PHONE=your_twilio_phone
supabase secrets set ADMIN_PHONE=+1234567890
```

#### Step 4: Deploy

```bash
supabase functions deploy send-contact-sms
```

#### Step 5: Add SMS Trigger

```sql
-- Create function to call SMS Edge Function
CREATE OR REPLACE FUNCTION public.notify_contact_sms()
RETURNS TRIGGER AS $$
BEGIN
  SELECT http_post(
    (SELECT value FROM secrets WHERE name = 'SUPABASE_URL') || '/functions/v1/send-contact-sms',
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

-- Create SMS trigger
CREATE TRIGGER contact_sms_trigger
AFTER INSERT ON public.contact_submissions
FOR EACH ROW
EXECUTE FUNCTION public.notify_contact_sms();
```

---

## 🧪 Testing

### Test Email Notifications:

1. Submit a contact form
2. Check inbox for confirmation email
3. Check admin email for notification
4. Verify links work correctly

### Test SMS Notifications:

1. Submit a contact form
2. Check phone for SMS alert
3. Verify message is readable and links are correct

---

## 💰 Cost Breakdown

| Service | Free Tier | Pricing |
|---------|-----------|---------|
| **Resend** | 100/day | $1 per 100 extra |
| **Twilio SMS** | $15 credit | ~$0.01 per SMS |
| **Supabase Edge** | Included | Included |

For small business use, monthly cost: **~$5-10**

---

## 🔄 Complete Flow

```
User submits form
    ↓
1. Data saved to Supabase DB
    ↓
2. Trigger fires
    ↓
3. Email to client (confirmation)
4. Email to admin (notification)
5. SMS to admin (alert)
    ↓
Admin sees notification in dashboard
```

---

## 🚀 Deployment Commands

```bash
# Test locally
supabase functions serve

# Deploy all functions
supabase functions deploy

# Deploy specific function
supabase functions deploy send-contact-email

# View function logs
supabase functions list
```

---

## 🆘 Troubleshooting

**"Function not invoked"**
- Check trigger is created in SQL Editor
- Verify secrets are set correctly
- Check Supabase logs for errors

**"Emails not received"**
- Check spam folder
- Verify Resend domain is verified
- Check email addresses are correct

**"SMS not received"**
- Verify admin phone is in correct format (+1234567890)
- Check Twilio account has balance
- Verify phone is in supported countries

---

## ✅ Checklist

- [ ] Create Supabase table (contact_submissions)
- [ ] Set up Resend account
- [ ] Get Resend API key
- [ ] Create email Edge Function
- [ ] Deploy email function
- [ ] Create email database trigger
- [ ] Test email notifications
- [ ] (Optional) Set up Twilio account
- [ ] (Optional) Create SMS function
- [ ] (Optional) Create SMS trigger
- [ ] (Optional) Test SMS notifications
- [ ] Update admin email in function
- [ ] Update admin phone in function

---

## 📚 Resources

- **Supabase Edge Functions:** https://supabase.com/docs/guides/functions
- **Resend Email:** https://resend.com/docs
- **Twilio SMS:** https://www.twilio.com/docs
- **Database Triggers:** https://supabase.com/docs/guides/database/postgresql/triggers

---

## 🎉 You're All Set!

Once configured, your site will automatically:
- ✅ Send confirmation emails to clients
- ✅ Alert admins to new submissions
- ✅ Send SMS alerts for urgent attention
- ✅ Track all submissions in dashboard

Enjoy hands-free contact management! 🚀
