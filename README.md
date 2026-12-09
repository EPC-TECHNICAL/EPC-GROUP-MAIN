# EPC Group website

The public site is a Vite and React application. Its contact form writes to Supabase. The existing admin inbox is available at `/#/admin`.

## Local setup

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` and enter the project's Supabase URL and **publishable** key. Never use a service role key in a Vite environment variable.
3. In the Supabase SQL editor, run [`supabase/setup.sql`](./supabase/setup.sql). If the table already exists, this script updates the old policies. Review the schema before applying it to a differently structured existing table.
4. Run `npm run dev`.

The public form inserts into `contact_submissions`. The SQL permits public inserts of the five form fields but limits reads and status updates to users on the `admin_users` allowlist. If the Supabase variables are missing, the form shows a phone contact option instead of pretending a submission succeeded.

For Vercel, set the project URL and publishable key as either `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. The latter pair is supported for the existing deployment. Apply them to Production and redeploy after changing them. Never set a service role key in either public variable.

To grant inbox access, create the staff member in Supabase Authentication, then run this in the SQL editor with their actual Auth user UUID:

```sql
insert into public.admin_users (user_id) values ('AUTH_USER_UUID');
```

The admin page offers sign in only. Approved staff can view every response, search by name, email, company or message, filter by status, and update the status. Use the Supabase dashboard to manage staff accounts. If using [`supabase/triggers.sql`](./supabase/triggers.sql) for notifications, configure the required integration separately.

## Checks

`npm run build` type checks the TypeScript admin code and builds the production site.

The pre-redesign GitHub version is preserved on the [`archive/pre-redesign-2026-12-10` branch](https://github.com/EPC-TECHNICAL/EPC-GROUP-MAIN/tree/archive/pre-redesign-2026-12-10).
