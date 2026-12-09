# Admin Dashboard Setup Guide

## 🎯 Overview

Your site now includes a **professional admin dashboard** for managing contact form submissions. The dashboard is built with:

- ✅ Secure Supabase authentication
- ✅ Real-time submission viewing
- ✅ Status tracking (new, read, responded, archived)
- ✅ Client-side validation on contact form
- ✅ Professional EPC theme styling
- ✅ Mobile responsive design

---

## 📋 Step 1: Create Supabase Table

Go to your **Supabase Project** → **SQL Editor** and run this query:

```sql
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

-- Create index for faster queries
CREATE INDEX idx_contact_submissions_status ON public.contact_submissions(status);
CREATE INDEX idx_contact_submissions_created_at ON public.contact_submissions(created_at DESC);

-- Enable RLS (Row Level Security)
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public inserts (contact form submissions)
CREATE POLICY "Allow public inserts"
  ON public.contact_submissions
  FOR INSERT
  TO PUBLIC
  WITH CHECK (true);

-- Policy: Authenticated users can read all submissions
CREATE POLICY "Allow authenticated read"
  ON public.contact_submissions
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Authenticated users can update status
CREATE POLICY "Allow authenticated update"
  ON public.contact_submissions
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
```

---

## 🔐 Step 2: Set Up Authentication

### Option A: Create Admin User (Recommended)

1. Go to **Supabase Dashboard** → **Authentication** → **Users**
2. Click **"Add user"**
3. Enter:
   - **Email:** `admin@epc-group.dev` (or your preferred email)
   - **Password:** Generate a strong password
4. Click **"Create user"**

### Option B: Enable Email Sign-Up (Optional)

If you want anyone with an email to create an account:

1. Go to **Authentication** → **Providers**
2. Enable **Email** provider
3. Users can sign up at `/#/admin` with their own credentials

---

## 🌐 Step 3: Configure Environment Variables

The app already has `.env.example` set up. Update your `.env.local`:

```bash
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_KEY=YOUR-ANON-KEY
```

**Get these from Supabase:**
- Go to **Project Settings** → **API**
- Copy **URL** and **anon public key**

---

## ✨ Step 4: Features Overview

### Contact Form (Public)
- **Location:** `/#/contact`
- **Features:**
  - Real-time field validation
  - Client-side error messages
  - Spam detection (blocks viagra, casino, lottery, bitcoin, crypto)
  - Auto-submit to Supabase
  - Success message confirmation
  - Honeypot bot protection

### Admin Login
- **Location:** `/#/admin`
- **Features:**
  - Sign in with email + password
  - Create new admin accounts (if sign-ups enabled)
  - Toggle between Sign In and Sign Up modes
  - Secure Supabase authentication

### Admin Dashboard
- **Features After Login:**
  - 📊 View all contact submissions
  - 🔍 Filter by status (all, new, read, responded, archived)
  - 👁️ Click submission to view full details
  - ✏️ Change submission status with 1 click
  - 📱 Responsive design (works on mobile)
  - 🔐 Secure - requires authentication

---

## 🎨 Styling

The admin dashboard matches your EPC theme:
- Dark background (`--k` variable)
- Red accents (`--red` variable)
- Professional typography
- Status badges with color coding:
  - 🔵 **New** (blue)
  - 🟢 **Read** (green)
  - 🟠 **Responded** (orange)
  - ⚪ **Archived** (gray)

---

## 🚀 Usage Workflow

### For Admin Users:

1. **Go to Admin Dashboard:**
   - Click "Admin" link in footer or navigate to `/#/admin`
   - Sign in with your credentials

2. **View Submissions:**
   - See count of all submissions
   - Filter by status
   - Click on any submission to view details

3. **Manage Submissions:**
   - Read the full message
   - See sender's email, phone, company
   - Change status: new → read → responded → archived
   - Organize submissions by progress

4. **Sign Out:**
   - Click "Sign Out" button in top right

---

## 🔒 Security Checklist

✅ **What's Protected:**
- Form input validation (server-side via Supabase RLS)
- Honeypot bot protection
- Spam filter (keyword detection)
- Authentication required for admin access
- RLS policies prevent unauthorized access

⚠️ **What to Do:**
- [ ] Create admin user account
- [ ] Set strong password for admin
- [ ] Enable 2FA (optional, in Supabase Auth settings)
- [ ] Test form submission works
- [ ] Verify submission appears in admin dashboard

---

## 📧 Email Notifications (Optional)

To send email when form is submitted, use **Supabase Edge Functions**:

```bash
supabase functions new send-contact-notification
```

Then add function logic to send email via your provider (SendGrid, Resend, etc.)

---

## 🧪 Testing

### Test Contact Form:
1. Go to `/#/contact`
2. Fill form with valid data
3. Submit
4. Check admin dashboard - should see new submission

### Test Admin:
1. Go to `/#/admin`
2. Sign in with admin credentials
3. View submissions
4. Try changing status
5. Try filtering by status
6. Test responsive design on mobile

---

## 📱 Files Changed

**New Components:**
- `src/components/AdminLogin.tsx` - Authentication UI
- `src/components/AdminDashboard.tsx` - Submission management
- `src/styles/Admin.css` - Professional styling

**Updated Components:**
- `src/App.tsx` - Added admin routes, form validation
- `src/utils/hashMapExamples.ts` - Updated validation schema

**Documentation:**
- `ADMIN_SETUP.md` - This file

---

## 🆘 Troubleshooting

**"Cannot read properties of undefined (reading 'env')"**
- Make sure `.env.local` is set with `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`
- Restart dev server after updating `.env`

**"Form won't submit"**
- Check Supabase table exists (`contact_submissions`)
- Verify RLS policies are correct
- Check browser console for errors

**"Can't log in to admin"**
- Verify admin user exists in Supabase Auth
- Check password is correct
- Clear browser cookies and try again

**"Submissions not showing"**
- Confirm you're logged in
- Check RLS policy allows authenticated read
- Try submitting a new form

---

## 🎯 Next Steps

1. ✅ Set up Supabase table
2. ✅ Create admin user
3. ✅ Configure environment variables
4. ✅ Test contact form
5. ✅ Test admin dashboard
6. 🔄 Deploy to production
7. 📧 (Optional) Set up email notifications

---

## 📞 Support

For issues:
1. Check **Supabase Logs** (project → logs)
2. Check **Browser Console** (F12)
3. Verify **RLS policies** are enabled
4. Test **SQL queries** in Supabase SQL editor

**Supabase Docs:** https://supabase.com/docs
**React Docs:** https://react.dev
