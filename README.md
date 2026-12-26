# ChatBox

Premium glassmorphism messaging application built with React, Vite, Tailwind CSS, Framer Motion and Supabase.

## 1. Create the Supabase project

1. Create a project at https://supabase.com.
2. Open **SQL Editor** and run the complete contents of `supabase/schema.sql`. The setup can be rerun safely after schema changes.
3. In **Authentication > URL Configuration**, set the local site URL and add `http://localhost:5173/` to Redirect URLs.
4. In **Authentication > Providers > Email**, enable email signup and configure confirmation/recovery email settings.

The SQL setup creates profiles, private conversations, participants, messages, RLS policies, realtime publications and storage buckets.

## 2. Configure environment variables

Copy `.env.example` to `.env` and replace both placeholders with the Project URL and anon/publishable key from **Project Settings > API**:

```text
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

On Windows PowerShell, make the local file with `Copy-Item .env.example .env`. Restart Vite after changing environment variables. `.env` is ignored by Git. Use only the Supabase **anon/publishable** key in the frontend. Never put the service-role key in a Vite environment variable or source file.

## 3. Install and run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

## 4. Storage

The schema creates these buckets:

- `chat-images` — public images shared inside chats
- `avatars` — public profile pictures
- `wallpapers` — private signed custom wallpapers

Storage policies permit authenticated uploads and restrict private wallpapers to the owner.

## 5. Build

```bash
npm run build
npm run preview
```

## 6. Deployment

Supabase provides the app backend (Auth, database and Storage); deploy this Vite frontend to a static web host. The repository includes a GitHub Actions workflow for GitHub Pages. Other static hosts can use build command `npm run build` and output directory `dist`.

For GitHub Pages:

1. Push this project to a GitHub repository on the `main` or `master` branch.
2. In **Settings > Secrets and variables > Actions > Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. In **Settings > Pages**, choose **GitHub Actions** as the build and deployment source.
4. Push a commit; the included workflow builds and publishes `dist`.
5. Add the published site root URL (for example `https://owner.github.io/repository/`) to Supabase **Authentication > URL Configuration** site and redirect URLs.

The workflow derives the correct GitHub Pages project path automatically and fails if the Supabase variables are missing. These `VITE_` values are compiled into public browser code; only use the anon/publishable key, never the service-role key.

For other static hosts, add the production environment variables before building:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

After deploying, set the production site URL and add the deployed root URL (for example, `https://your-domain.example/`) to Supabase **Authentication > URL Configuration** redirect URLs. This app returns password recovery links to the site root. If you change either environment variable, rebuild and redeploy the frontend.

## Features

- Supabase email signup, login, logout and password recovery
- Profile search and private conversation creation
- Persistent text and image messages
- Supabase Realtime message updates
- Presence and last-seen status
- Sender message deletion
- Image previews, upload progress state and full-screen viewing
- Animated glass navigation
- Profile, appearance and password settings
- Responsive desktop and mobile chat views
