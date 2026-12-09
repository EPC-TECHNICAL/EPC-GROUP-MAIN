# ⚡ Quick Email Flow Reference

## 🎯 The Complete Flow (Visual)

```
┌─────────────────────────────────────────────────────────────────┐
│ CUSTOMER SUBMITS CONTACT FORM AT /#/contact                     │
└────────────────────────────┬────────────────────────────────────┘
                             ↓
                    ✅ Form Validated
                    - Real name ✓
                    - Valid email ✓
                    - Message 20+ chars ✓
                    - No spam keywords ✓
                             ↓
                    📤 Sent to Supabase
                    - Inserted to DB
                    - Status: "new"
                    - Timestamp: now
                             ↓
                    🔔 Database Trigger
                    - Automatically fires
                    - No manual action
                             ↓
         ┌───────────────────┴───────────────────┐
         ↓                                       ↓
    📧 EMAIL #1                          📧 EMAIL #2
    TO CUSTOMER                          TO ADMIN
    
    ✅ ACKNOWLEDGMENT                   📬 ALERT
    
    ├─ Subject:                         ├─ Subject:
    │  "✅ We received your           │  "📬 New Contact: [Name]"
    │   message - EPC Group"            │
    │                                    │
    ├─ From: noreply@...               ├─ From: noreply@...
    │                                    │
    ├─ To: customer@example.com        ├─ To: admin@epc-group.dev
    │                                    │
    ├─ Tone: Warm & Professional      ├─ Tone: Professional & Urgent
    │                                    │
    ├─ Contents:                        ├─ Contents:
    │  - Thank you message              │  - Full submission details
    │  - Echo back their info           │  - Customer contact info
    │  - What to expect next            │  - Complete message
    │  - EPC branding                   │  - Link to Admin Dashboard
    │                                    │  - Received timestamp
    │
    └─ Sent in <2 seconds ───────────── Sent in <2 seconds
```

---

## 📋 Setup Checklist (In Order)

### ✅ Already Done:
- [x] Contact form created
- [x] Admin dashboard created
- [x] Database schema ready
- [x] RLS policies configured

### 🚀 To Do (Email Setup):

```
1. CREATE RESEND ACCOUNT
   ├─ Go to https://resend.com
   ├─ Sign up (free)
   └─ Get API key

2. CONFIGURE SUPABASE
   ├─ Set RESEND_API_KEY secret
   └─ Set ADMIN_EMAIL secret

3. CREATE EDGE FUNCTION
   ├─ supabase functions new send-contact-email
   ├─ Add email code (provided)
   └─ supabase functions deploy send-contact-email

4. CREATE DATABASE TRIGGER
   ├─ Go to Supabase SQL Editor
   └─ Run SQL trigger code (provided)

5. TEST
   ├─ Submit form
   ├─ Check customer inbox
   └─ Check admin inbox
```

---

## 🔄 Data Flow Timeline

```
TIME    EVENT
─────────────────────────────────────────────────────
0s      Customer submits form
├─      Form validated (client-side)
├─      Data sent to Supabase
        
1s      ✅ Data inserted to DB
├─      Trigger fires automatically
        
2s      📧 Email Function called
├─      Process customer data
├─      Build customer email HTML
├─      Build admin email HTML
        
3s      📤 Send to Resend
├─      Customer email queued
├─      Admin email queued
        
5-30s   📬 Emails delivered
├─      Customer inbox: Acknowledgment
├─      Admin inbox: Alert
        
*       Customer sees success message
*       Admin sees in dashboard (after login)
```

---

## 📧 Email Content Comparison

### CUSTOMER EMAIL
```
┌────────────────────────────────────┐
│ FROM: noreply@epc-group.dev        │
│ TO: customer@example.com           │
├────────────────────────────────────┤
│ ✅ We received your message        │
│ - EPC Group                        │
│                                    │
│ Hi John,                           │
│ Thank you for reaching out!        │
│ We got your message and will      │
│ respond within 24 hours.          │
│                                    │
│ YOUR MESSAGE DETAILS:             │
│ Name: John Smith                  │
│ Email: john@example.com           │
│ Company: Acme Inc                 │
│ Phone: 555-1234                   │
│ Message: I'm interested in...     │
│                                    │
│ We appreciate your inquiry!       │
│ © 2026 EPC Group                  │
└────────────────────────────────────┘
```

### ADMIN EMAIL
```
┌────────────────────────────────────┐
│ FROM: noreply@epc-group.dev        │
│ TO: admin@epc-group.dev            │
├────────────────────────────────────┤
│ 🎉 New Contact Form Submission    │
│                                    │
│ FROM: John Smith                  │
│ EMAIL: john@example.com           │
│ COMPANY: Acme Inc                 │
│ PHONE: 555-1234                   │
│ TIME: Dec 9, 2024 10:30 AM       │
│                                    │
│ MESSAGE:                          │
│ I'm interested in learning more   │
│ about your services...            │
│                                    │
│ [VIEW IN DASHBOARD BUTTON]        │
│                                    │
│ Dashboard Link:                   │
│ app.vercel.app/#/admin            │
└────────────────────────────────────┘
```

---

## 🎯 What Happens at Each Stage

### Stage 1: Form Submission
```
User Types → Validation Shows Errors (Real-time)
         → Form is Valid? NO → Shows Error
         → Form is Valid? YES → Send Data
```

### Stage 2: Backend Processing
```
Supabase Receives → Validate RLS → Insert to DB
         → Trigger Fires → Call Edge Function
         → Edge Function Processes → Send Emails
         → Response: Success
```

### Stage 3: Email Delivery
```
Email Function → Check Data → Build HTML
         → Call Resend API → Resend Queues
         → Resend Sends → Customer Gets Email
         → Resend Sends → Admin Gets Email
```

### Stage 4: Dashboard Update
```
Submission Stored → Admin Logs In → Sees New Submission
         → Click Submission → View Full Details
         → Change Status → Instant Update
```

---

## 🔧 Key Configuration Values

```
RESEND_API_KEY     → Your Resend API key
ADMIN_EMAIL        → admin@epc-group.dev
CUSTOMER_EMAIL     → Comes from form (dynamic)
FUNCTION_URL       → /functions/v1/send-contact-email
TRIGGER_TABLE      → contact_submissions
TRIGGER_EVENT      → AFTER INSERT
EMAIL_FROM         → noreply@epc-group.dev
EMAIL_TIMEOUT      → <2 seconds
```

---

## ✅ Testing Commands

### Test Contact Form:
```bash
# Navigate to
http://localhost:5173/#/contact

# Fill form:
Name: Test User
Email: your-email@example.com
Company: Test Inc
Phone: 1234567890
Message: This is a test message for email notifications

# Submit and check email inbox
```

### View Email Logs:
```bash
# In Supabase:
1. Go to Functions
2. Click send-contact-email
3. View recent invocations
4. Check logs for errors
```

### Manual Test (Curl):
```bash
curl -X POST http://localhost:5173/api/functions/v1/send-contact-email \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Smith",
    "email": "john@example.com",
    "company": "Acme Inc",
    "phone": "555-1234",
    "message": "Test message"
  }'
```

---

## 🚨 Troubleshooting

| Problem | Cause | Fix |
|---------|-------|-----|
| Emails not received | Invalid Resend API key | Check key in secrets |
| Function not called | Trigger not created | Create SQL trigger |
| Wrong email sent | Missing field | Check form validation |
| Email looks wrong | HTML error | Check template code |
| Slow emails | Async delay | Normal (2-30 seconds) |

---

## 📊 Expected Results

After setup, when customer submits:

✅ Customer inbox: 1 confirmation email  
✅ Admin inbox: 1 alert email  
✅ Database: 1 new submission (status: "new")  
✅ Dashboard: Shows on next refresh  
✅ Logs: No errors in function logs  

---

## 🎓 Key Concepts

```
Edge Function      = Serverless code that runs on form submit
Database Trigger   = SQL that automatically calls edge function
RLS Policy         = Security rules for database access
Resend API         = Service to send emails
Supabase Secrets   = Secure storage for API keys
```

---

## 🚀 Summary

The complete flow:
1. **Customer submits form** → 2. **Data validated** → 3. **Stored in DB** 
→ 4. **Trigger fires** → 5. **Email function called** → 6. **2 emails sent**

**Total time:** <3 seconds  
**Cost per submission:** ~$0.01  
**Failure rate:** Near 0% (Resend is reliable)  

---

**Ready to set it up? Follow EMAIL_FLOW_GUIDE.md!** 🚀
