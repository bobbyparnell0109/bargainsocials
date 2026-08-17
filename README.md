# Bargain Bay

A community deal sharing platform for a UK audience — members post the bargains
they have found online, at car boot sales, on Facebook Marketplace and in store,
then vote and argue about whether they are actually any good.

Mobile first, card based, built to deploy to Vercel.

- **Stack:** React 18 + TypeScript + Vite, Tailwind CSS, React Router 6
- **Backend:** Supabase — Postgres, Auth (email/password + Google), Storage

---

## Getting started

### 1. Install

```bash
npm install
```

### 2. Create a Supabase project

Create one at [supabase.com/dashboard](https://supabase.com/dashboard), then open
the **SQL Editor** and run the contents of:

```
supabase/migrations/20250101000000_init.sql
```

That single migration creates every table, index, trigger, view, RLS policy and
storage bucket the app needs, and seeds the category list. It is idempotent, so
it is safe to re-run.

Using the Supabase CLI instead:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

### 3. Configure auth

In **Authentication → Providers**:

- **Email** is on by default. If you leave "Confirm email" enabled, new members
  get a confirmation link and the signup screen tells them to check their inbox.
- **Google**: enable it and paste in your OAuth client ID and secret. Add
  `https://<your-project-ref>.supabase.co/auth/v1/callback` as an authorised
  redirect URI in the Google Cloud console.

In **Authentication → URL Configuration**, set the Site URL to your deployed
origin (and add `http://localhost:5173` for local development).

### 4. Environment variables

```bash
cp .env.example .env
```

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Both are safe in the browser — every table is protected by Row Level Security.
If they are missing the app renders a setup screen rather than failing.

### 5. Run

```bash
npm run dev      # dev server
npm run build    # typecheck + production build
npm run preview  # serve the production build
npm run lint     # typecheck only
```

---

## Deploying to Vercel

Import the repository and Vercel will detect Vite. `vercel.json` pins the build
settings and adds the SPA rewrite so deep links like `/post/<id>` resolve to
`index.html` instead of 404ing.

Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Project Settings →
Environment Variables**, then add your Vercel domain to the Supabase Site URL and
redirect allow list so Google sign in returns to the right place.

---

## Making yourself an admin

The `/admin` moderation queue is gated on `profiles.role`. Sign up as normal,
then in the Supabase SQL editor:

```sql
update public.profiles set role = 'admin' where username = 'your_username';
```

---

## Terms and community guidelines

Acceptance is enforced in three places, not just the popup:

1. **First visit** — a modal appears for everyone. Anonymous visitors are
   remembered with a `localStorage` flag; the modal cannot be dismissed without
   accepting.
2. **Signup** — the "I agree" tick is required to create an account. It is
   passed through signup metadata and the `handle_new_user()` trigger stamps
   `profiles.terms_accepted_at`.
3. **Posting and commenting** — the UI blocks the action and re-opens the modal,
   and the RLS policies on `posts` and `comments` independently require
   `has_accepted_terms()`. A member who bypasses the client still cannot write.

Members who sign in with Google accept in-app on their first visit, which writes
the same timestamp. The full policy text lives at `/terms` and `/guidelines`.

---

## Database

| Table        | Purpose                                                             |
| ------------ | ------------------------------------------------------------------- |
| `profiles`   | Username, avatar, bio, join date, terms acceptance, reputation, role |
| `categories` | Name and slug, seeded with 12 UK-shaped categories                   |
| `posts`      | The bargain: prices, discount, source type, link, image, expiry      |
| `comments`   | Threaded one level deep via `parent_comment_id`                      |
| `votes`      | `+1` / `-1`, unique per `(post_id, user_id)`                         |
| `reports`    | Reported posts and comments awaiting moderation                      |

Two views keep the client queries flat and fast:

- **`posts_with_stats`** — a post plus its author, category, vote score, comment
  count, an `is_expired` flag and a time-decayed `hot_score` used by the Hot sort.
- **`comments_with_author`** — comments joined to their author.

Both use `security_invoker`, so the RLS policies on the underlying tables still
apply to every read.

### Logic enforced in the database, not just the UI

- `discount_percent` is recomputed by a trigger on every insert and update, so a
  client cannot claim a 90% saving on a 25% discount.
- Replies are limited to one level, and a reply must belong to its parent's post.
- `reputation_points` is recalculated whenever a vote is cast, changed or
  withdrawn — it is the sum of the votes across everything the member has posted.
- Removed posts stay visible to their author and to admins, and to nobody else.
- Reports are readable only by the member who filed them and by admins.
- Image uploads are confined to a folder named after the uploader's user id.

---

## Project structure

```
src/
  components/       Layout, PostCard, VoteButtons, Comments, TermsModal, ReportModal
    ui/             Modal, Avatar, Icons, loading and empty states
  context/          AuthContext (session + profile), TermsContext (acceptance gate)
  hooks/            useFeed (paging + votes), useCategories
  lib/              Supabase client, typed schema, feed queries, formatting
  pages/            Feed, PostDetail, Submit, Category, Profile, Login, Signup,
                    Terms, Guidelines, Admin, NotFound
supabase/
  migrations/       The schema, RLS policies, triggers, views and seed data
```

## Routes

| Route                 | Notes                                     |
| --------------------- | ----------------------------------------- |
| `/`                   | Feed — Hot, Newest, Expiring Soon, Most Discussed, search, category filter |
| `/post/:id`           | Bargain detail and threaded discussion    |
| `/submit`             | Post a bargain (requires an account)      |
| `/category/:slug`     | One category                              |
| `/profile/:username`  | Public profile and that member's bargains |
| `/login`, `/signup`   | Email/password and Google                 |
| `/terms`, `/guidelines` | Full policy text                        |
| `/admin`              | Moderation queue (admin role only)        |

Feed state (sort, search, category) lives in the URL, so a filtered feed can be
shared and the back button behaves.
