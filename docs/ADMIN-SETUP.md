# EPC Admin Console: setup and connecting websites

The console lives at `/#/admin` on the main site.

```
 Website A ┐
 Website B ├─ POST /api/ingest (x-api-key) ─▶ Vercel function ─▶ Supabase (events)
 Website C ┘                                                         │
                                       Admin console ◀── realtime ───┘
 Admin console ── Bearer JWT ─▶ /api/employees, /api/send-mail, /api/sites ─▶ Supabase / Resend
```

## 1. One-time setup

1. **Database.** In the Supabase SQL editor run, in order: `supabase/setup.sql`, then `supabase/admin_schema.sql`.
2. **First admin.** Supabase > Authentication > Users > add your Google/Gmail address (or sign in once with Google), copy the user UUID, then run:
   `insert into public.admin_users (user_id) values ('THE-UUID');`
3. **Google sign-in.**
   - Google Cloud Console > APIs & Services > Credentials > OAuth client ID (Web). Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
   - Supabase > Authentication > Providers > Google: paste the client ID and secret, enable it.
   - Supabase > Authentication > URL Configuration: set Site URL to your production domain and add `https://<your-domain>/` to Redirect URLs (also your `*.vercel.app` preview URL if you test there).
4. **Environment variables** (Vercel > Project > Settings > Environment Variables, Production + Preview):

   | Name | Where it comes from | Public? |
   |---|---|---|
   | `VITE_SUPABASE_PROJECT_ID` | Supabase project ref | yes (bundled) |
   | `VITE_SUPABASE_KEY` | Supabase **publishable** key | yes (bundled) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase > Settings > API | **server only** |
   | `ENCRYPTION_KEY` | `openssl rand -base64 32` | **server only** |
   | `RESEND_API_KEY` | resend.com | **server only** |
   | `MAIL_FROM` | e.g. `EPC Group <admin@your-verified-domain>` | server only |
   | `ALLOWED_ORIGINS` | usually empty (admin is same-origin) | server only |

   Never prefix server secrets with `VITE_`. Anything with that prefix is shipped to every visitor.
5. Redeploy after changing variables.

Keep `ENCRYPTION_KEY` safe. If it is lost, encrypted employee phone numbers and notes cannot be recovered.

## 2. Connecting a website

1. Admin console > **Websites** > *Connect a website*. Enter a name and slug.
2. Copy the API key shown. It is displayed **once**; only its SHA-256 hash is stored. If lost, use *Rotate key*.
3. On that website's **server** (not in browser code, or the key is public), send events:

```js
await fetch('https://YOUR-ADMIN-DOMAIN/api/ingest', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.EPC_ADMIN_KEY },
  body: JSON.stringify({
    type: 'query',            // contact | query | order | signup | alert | other
    title: 'Site visit request',
    body: 'Can we visit on Saturday?',
    from_name: 'Farah Sheikh',
    from_email: 'farah@example.com',
    payload: { unit: 'B-1204' }   // optional, max 8 KB
  })
})
```

The same call works from PHP, Python, WordPress webhooks, Zapier or Make: it is a plain HTTPS POST. A successful call returns `201 {"ok":true,"id":"..."}` and the event appears in the Inbox with a live bell notification within a second or two.

Limits: 60 requests per minute per key. Bad keys always get the same `401`.

## 3. Sending email

Admin console > **Send email** (or the Reply button on any message). Mail is sent server-side through Resend and every attempt is logged in `outbound_messages`. Verify your sending domain in Resend first, or Resend will only deliver to your own address.

## 4. Local demo

`VITE_DEMO_MODE=true npm run dev` runs the whole console on built-in sample data with simulated live notifications and no backend. Demo mode is a build-time flag: production builds contain no demo code.
