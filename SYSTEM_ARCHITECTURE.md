# System Architecture Overview

## 🏗️ Your Complete EPC Group System

### Technology Stack

```
Frontend
├── React 19.2.4 + TypeScript (Strict Mode)
├── Vite (Build Tool)
├── CSS Grid Layout System
└── Responsive Design (Mobile-First)

Backend
├── Supabase PostgreSQL Database
├── Row Level Security (RLS) Policies
├── Edge Functions (Serverless)
└── Realtime Subscriptions

Authentication
├── Supabase Auth (JWT)
├── Email/Password Login
└── Session Management

Infrastructure
├── Vercel (Hosting & CDN)
├── GitHub (Version Control)
└── Supabase Cloud (Database)
```

---

## 📊 Data Flow Diagram

```
User Visits Site
    ↓
[Frontend - React SPA]
    ├─→ Public Pages (Home, About, Businesses, Contact)
    └─→ Admin Routes (Login, Dashboard)
         ├─→ Needs Authentication
         └─→ Requires Supabase Session
    ↓
Contact Form Submission
    ├─→ Client-side Validation (Real-time)
    ├─→ Spam Detection (HashMap)
    ├─→ Duplicate Check (HashMap)
    └─→ Supabase Insert
         ├─→ RLS Policy: Allow Public Inserts
         ├─→ Trigger: Send Notifications
         ├─→ Email to Client (Resend)
         ├─→ Email to Admin (Resend)
         └─→ SMS to Admin (Twilio)
    ↓
Admin Dashboard
    ├─→ Authentication Required
    ├─→ Fetch Submissions (RLS: Authenticated Read)
    ├─→ Update Status (RLS: Authenticated Update)
    └─→ Realtime Sync (Supabase Subscriptions)
```

---

## 📁 File Structure

```
site_2/
├── src/
│   ├── components/
│   │   ├── AdminLogin.tsx           # 🔐 Admin auth UI
│   │   ├── AdminDashboard.tsx       # 📊 Submission management
│   │   ├── ContactForm.tsx          # 📝 Contact form (component version)
│   │   ├── WhitePart.tsx            # ⚪ Developer 2 section
│   │   └── BlackPart.tsx            # ⚫ Developer 1 section
│   ├── styles/
│   │   ├── Admin.css                # 🎨 Admin styling
│   │   ├── ContactForm.css          # 📝 Form styling
│   │   └── index.css                # 🌈 Global styles
│   ├── utils/
│   │   ├── HashMap.ts               # 📦 Hash map data structure
│   │   └── hashMapExamples.ts       # 📚 Usage examples
│   ├── App.tsx                      # 🏠 Main router
│   ├── main.tsx                     # 🚀 Entry point
│   └── vite-env.d.ts               # 📋 TypeScript definitions
├── public/
│   └── assets/                      # 🖼️ Images, videos
├── supabase/
│   └── functions/
│       ├── send-contact-email/      # 📧 Email Edge Function
│       └── send-contact-sms/        # 📱 SMS Edge Function
├── ADMIN_SETUP.md                   # 📖 Admin setup guide
├── NOTIFICATIONS_SETUP.md           # 🔔 Email/SMS setup
├── SYSTEM_ARCHITECTURE.md           # 🏗️ This file
├── vite.config.ts                   # ⚙️ Build config
├── tsconfig.json                    # 📝 TypeScript config
├── package.json                     # 📦 Dependencies
└── README.md                        # 📚 Main docs
```

---

## 🔄 Contact Form Flow

### Step 1: User Submits Form
```
Form Data
├── name (required, 2-150 chars)
├── email (required, valid email)
├── company (optional, max 150 chars)
├── phone (optional, phone format)
├── message (required, 20-5000 chars)
└── bot-field (honeypot, must be empty)
```

### Step 2: Client-Side Validation
```
ValidationRules (HashMap-based)
├── Type checking (email, phone, text)
├── Length validation (minLength, maxLength)
├── Pattern matching (regex)
├── Spam detection (banned keywords)
└── Custom validators
```

### Step 3: Duplicate Detection
```
SubmissionCache (HashMap-based)
├── LRU eviction (max 1000 entries)
├── 24-hour expiration
├── Email-based duplicate check
└── Recent submissions tracking
```

### Step 4: Database Insert
```
Supabase INSERT
├── RLS Policy: Allow Public Inserts
├── Auto-generated UUID
├── Timestamp (created_at)
└── Status: "new"
```

### Step 5: Notifications Triggered
```
Database Trigger → Edge Functions
├── Send Email to Client
│   ├── Subject: "✅ We received your message"
│   ├── Template: Confirmation + details
│   └── From: noreply@epc-group.dev
├── Send Email to Admin
│   ├── Subject: "📬 New Contact Form Submission"
│   ├── Template: Full details + dashboard link
│   └── From: noreply@epc-group.dev
└── Send SMS to Admin
    ├── Message: Short alert with name & email
    ├── From: Twilio phone number
    └── To: Admin phone
```

---

## 🔐 Admin Authentication Flow

### Step 1: User Navigates to Admin
```
URL: /#/admin
├── App checks Supabase session
├── If no session → Show AdminLogin
└── If session exists → Show AdminDashboard
```

### Step 2: Admin Login
```
AdminLogin Component
├── Email input
├── Password input
├── Submit to Supabase Auth
├── If error → Show error message
└── If success → Update session state
```

### Step 3: Dashboard Access
```
AdminDashboard Component
├── Fetch submissions (RLS: Authenticated Read)
├── Filter by status
├── Click to view details
├── Change status (new → read → responded → archived)
└── Realtime sync via Supabase subscriptions
```

### Step 4: Logout
```
Sign Out Flow
├── Clear local session state
├── Call supabase.auth.signOut()
├── Redirect to AdminLogin
└── Clear auth token from storage
```

---

## 🛡️ Security Architecture

### RLS Policies

```sql
-- Public Can Insert (Contact Form)
CREATE POLICY "Allow public inserts"
  ON contact_submissions FOR INSERT
  TO PUBLIC
  WITH CHECK (true);

-- Authenticated Can Read
CREATE POLICY "Allow authenticated read"
  ON contact_submissions FOR SELECT
  TO authenticated
  USING (true);

-- Authenticated Can Update Status
CREATE POLICY "Allow authenticated update"
  ON contact_submissions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
```

### Client-Side Security

```
Input Validation
├── XSS Prevention (React auto-escaping)
├── Length validation (limits)
├── Pattern matching (email, phone)
├── Spam filtering (keyword detection)
└── Honeypot bot protection

Data Integrity
├── Hash map deduplication
├── 24-hour duplicate check
└── Timestamp tracking
```

### Transport Security

```
HTTPS/TLS
├── All connections encrypted
├── HSTS enabled
├── Secure cookies
└── CORS properly configured
```

---

## 📊 Database Schema

### contact_submissions Table

```sql
Column              Type                    Constraints
─────────────────────────────────────────────────────────
id                  UUID                    PRIMARY KEY
name                TEXT                    NOT NULL
email               TEXT                    NOT NULL
company             TEXT                    
phone               TEXT                    
message             TEXT                    NOT NULL
status              TEXT                    CHECK (new|read|responded|archived)
created_at          TIMESTAMP WITH TZ       DEFAULT NOW()
updated_at          TIMESTAMP WITH TZ       DEFAULT NOW()
```

### Indexes

```sql
idx_contact_submissions_status        -- Fast filtering
idx_contact_submissions_created_at    -- Fast sorting
```

---

## 🚀 Deployment Architecture

### Local Development
```
npm run dev
├── Vite dev server on http://localhost:5173
├── Hot module reloading (HMR)
├── Source maps for debugging
└── Connected to Supabase staging
```

### Production (Vercel)
```
Deployed at: https://site-2-mu-one.vercel.app

Features
├── Automatic deployments from main branch
├── Global CDN for static assets
├── Serverless functions (if needed)
├── Environment variables for secrets
└── Automatic SSL/HTTPS
```

### Database (Supabase Cloud)
```
PostgreSQL 15
├── 500 MB free database
├── Daily automated backups
├── Realtime database subscriptions
├── Edge functions in same region
└── RLS policies for security
```

---

## 🔄 Development Workflow

### For Developer 1 (Black Part)

```
1. Create feature branch: dev1-black-part
2. Work on /src/components/black/ components
3. Update /src/App.tsx with routes
4. Test locally: npm run dev
5. Commit changes
6. Push to GitHub
7. Create pull request to main
```

### For Developer 2 (White Part)

```
1. Create feature branch: dev2-white-part
2. Work on /src/components/white/ components
3. Update /src/App.tsx with routes
4. Test locally: npm run dev
5. Commit changes
6. Push to GitHub
7. Create pull request to main
```

### Code Review & Merge

```
1. Code review in GitHub
2. Address feedback
3. Merge to main
4. Vercel automatically deploys
5. Test on live URL
6. Monitor for errors
```

---

## 🎯 Performance Metrics

```
Frontend
├── React 19: Fast virtual DOM
├── TypeScript strict mode: Type safety
├── Code splitting: Lazy load routes
└── CSS Grid: Efficient layouts

Build
├── Vite: Sub-second build
├── Minification: Optimized bundle
├── Gzip compression: 177 KB compressed
└── CDN delivery: Global distribution

Database
├── Indexed queries: Fast filtering
├── RLS policies: Efficient access control
├── Edge functions: Sub-100ms latency
└── Realtime subscriptions: Sub-second updates
```

---

## 🔄 Scaling Plan

### Phase 1: Current State
- ✅ Single database (Supabase)
- ✅ Single deployment (Vercel)
- ✅ Single admin user
- ✅ Email notifications

### Phase 2: Growth
- 📈 Multiple admin users (team)
- 📈 Advanced filtering/search
- 📈 Submission exports (CSV)
- 📈 Integration with CRM

### Phase 3: Enterprise
- 🚀 Multiple environments (dev/staging/prod)
- 🚀 Database replicas for redundancy
- 🚀 Custom analytics dashboard
- 🚀 API for integrations

---

## 🎓 Learning Resources

### Technologies Used

| Technology | Purpose | Docs |
|-----------|---------|------|
| React 19 | UI Framework | https://react.dev |
| TypeScript | Type Safety | https://www.typescriptlang.org |
| Vite | Build Tool | https://vitejs.dev |
| Supabase | Backend | https://supabase.com/docs |
| Vercel | Hosting | https://vercel.com/docs |
| Resend | Email | https://resend.com/docs |
| Twilio | SMS | https://www.twilio.com/docs |

---

## ✅ Deployment Checklist

Before going live:

- [ ] Environment variables configured
- [ ] Supabase database migrated
- [ ] Admin user created
- [ ] Contact form tested
- [ ] Email notifications working
- [ ] SMS notifications working (optional)
- [ ] Admin dashboard tested
- [ ] Security audit completed
- [ ] Performance tested
- [ ] Error handling tested
- [ ] Mobile responsive tested
- [ ] Backup plan created

---

## 🎉 Summary

Your system consists of:

1. **Frontend (React + TypeScript)**
   - Public pages (home, about, businesses, contact)
   - Admin dashboard (login, submissions, status tracking)
   - Form validation (client-side)

2. **Backend (Supabase)**
   - PostgreSQL database
   - Row Level Security policies
   - Edge functions for notifications
   - Realtime subscriptions

3. **Services (Third-party)**
   - Vercel for hosting
   - Resend for email
   - Twilio for SMS (optional)

4. **Features**
   - Contact form with validation
   - Duplicate detection (HashMap)
   - Admin authentication
   - Submission tracking
   - Email notifications
   - SMS alerts (optional)

**Result:** A complete, scalable, secure contact management system! 🚀
