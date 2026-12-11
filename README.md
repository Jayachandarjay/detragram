# Detragram — Redesigned Telegram-Style Creator Broadcast Platform

A two-site Next.js + Supabase broadcast channel platform:
- `apps/admin`: Private admin workspace with **zero-popup inline photo/video uploads**, chronological broadcast stream, **channel profile editor**, and report moderation.
- `apps/public`: Public read-only Telegram-style broadcast channel with chronological feed (oldest at top, latest at bottom), live search, media filters (`All`, `Photos`, `Videos`, `Posts`), and report submission (without a Share Channel button).

## What Changed in This Redesign
1. **Zero-Popup Inline Media Upload (Admin):** Click the paperclip, photo, or video icon (or drag & drop a file) to attach an image or video directly into a compact inline preview bar above the message input—no blocking popup modal.
2. **Oldest-to-Newest Chronological Stream:** Both the Admin and Public feeds display older updates at the top and the newest photo/video/text update at the bottom, with date dividers and automatic scroll-to-latest.
3. **Admin Profile Editor (`/profile`):** Edit the channel name, `@handle`, bio, badge text, verified checkmark, and upload/change the channel avatar directly from the admin panel. Changes sync immediately to the public site.
4. **Clean Public Channel Footer:** Read-only footer with a Mute Notifications toggle and no Share Channel option.

## 1. Configure Supabase

1. Open Supabase **SQL Editor** and run `supabase/schema.sql`.
   *(Safe to run on both fresh databases and existing Detragram projects.)*
2. In **Authentication > Users**, create your admin user and grant the admin role:
   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   where email = 'admin@example.com';
   ```
3. In **Storage**, create a public bucket named `creator-images` (used for channel avatars, photos, and direct video uploads).
   - Enable public `SELECT`.
   - Restrict `INSERT`, `UPDATE`, `DELETE` to authenticated admins.

## 2. Environment Variables

Copy each `.env.example` to `.env.local`:

`apps/public/.env.local`
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

`apps/admin/.env.local`
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_PUBLIC_SITE_URL=http://localhost:3000
```

## 3. Install & Run Locally

```bash
npm install
npm run dev:public
# In a second terminal:
npm run dev:admin
```

- **Public channel:** http://localhost:3000
- **Admin workspace:** http://localhost:3001
