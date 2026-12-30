# SoulScript

A modern, responsive storytelling social platform where people write, publish, read, share, and connect over stories, poetry, personal experiences, and creative fiction.

Built with **React 18 + Vite + Tailwind CSS + React Router** on the frontend and **Node.js + Express.js** on the backend, with a complete **Supabase PostgreSQL** schema ready for production (`supabase/schema.sql`) and a zero-config persistent local database for instant development.

---

## Features

- **Authentication & Accounts**: Sign up with unique username/email/password, login with username or email, Continue with Google flow, forgot/reset password, JWT sessions, bcrypt password hashing, logout.
- **Discovery Homepage**: Editor's spotlight, Trending / Recently Published / Most Liked tabs, Recommended stories, Popular writers, Categories strip, Trending tags, and live search.
- **Distraction-Free Story Editor**: Title, description, plain text editor, 13 categories, up to 8 tags, live word count & reading time, Save as Draft, Preview before publishing, Publish, Edit, and Delete (owner-only).
- **Gemini Grammar Correction**: Correct story text grammar, spelling, punctuation, and sentence flow with Gemini, then review and apply the suggestions.
- **Comfortable Reading Page**: Editorial serif typography (`Newsreader` & `Source Serif 4`), optimal line width, publication date, reading time, read count, Like, Bookmark, Share modal (copy link, X, WhatsApp, native share), Follow writer, nested Comments & Replies, and More from the same author.
- **Public Profiles**: Avatar/monogram, display name, `@username`, bio, story/follower/following counts, Published stories, private Drafts (owner only), Liked & Bookmarked shelves (private unless made public), and Edit Profile modal.
- **Search & Filters**: Search by title, story content, username, category, or tags. Filter & sort by Most Popular, Most Recent, Most Liked, or Most Commented.
- **Light & Dark Mode**: Warm alabaster paper light mode and rich espresso dark mode with smooth transitions.

---

## Project Structure

```text
SoulScript/
├── client/                 # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/     # Reusable UI (Navbar, StoryCard, CommentSection, ShareModal, etc.)
│   │   ├── context/        # AuthContext, ThemeContext, ToastContext
│   │   ├── lib/            # REST API client & utilities
│   │   └── pages/          # Home, Explore, Categories, StoryRead, Editor, Profile, Bookmarks, Auth
│   └── .env.example
├── server/                 # Node.js + Express REST API
│   ├── src/
│   │   ├── config/         # Environment config
│   │   ├── db/             # Persistent store & realistic seeded stories
│   │   ├── middleware/     # JWT auth & error handling
│   │   ├── routes/         # auth, stories, comments, users, categories
│   │   └── utils/          # Helpers, validation, reading time, sanitization
│   └── .env.example
├── supabase/
│   └── schema.sql          # Production PostgreSQL schema with RLS & constraints
└── package.json
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 18+** (LTS recommended) and **npm**

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy the example env files:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
In `server/.env`, replace `JWT_SECRET` with a long random string. To enable Gemini grammar correction when running the Express server locally, set `GRAMMAR_KEY` there.

For the Cloudflare Worker API, set the `GRAMMAR_KEY` secret from the `worker` directory with `npx wrangler secret put GRAMMAR_KEY`, then deploy with `npm run deploy`. The optional `GEMINI_MODEL` variable defaults to `gemini-2.5-flash`.

### 3. Run the Backend & Frontend
In terminal 1 (API on `http://localhost:5000`):
```bash
npm run dev:server
```
In terminal 2 (Web app on `http://localhost:5173`):
```bash
npm run dev:client
```

### Demo Account (Seeded Automatically)
- **Username:** `elena_vance` (or `marcus_chen`, `aria_solis`, `devon_brooks`, `priya_nair`, `julian_mercer`)
- **Password:** `StoryPass123!`

---

## Supabase PostgreSQL Setup (Production)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `users`, `categories` (pre-seeded with all 13 genres), `stories`, `story_tags`, `comments` (with nested `parent_id`), `likes`, `followers`, `bookmarks`.
   - Adds unique constraints preventing duplicate likes, follows, bookmarks, usernames, and emails.
   - Enables Row Level Security (RLS) and `updated_at` triggers.
3. In **Authentication → Providers → Google**, configure your Google OAuth Client ID and Secret for live Google sign-in.
4. Set `DB_DRIVER=supabase`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` in your backend host's environment variables.

---

## Deployment

- **Frontend (Vercel)**: Set root directory to `client`, build command `npm run build`, output directory `dist`, and add `VITE_API_URL=https://your-backend-domain/api`.
- **Backend (Render / Railway / Fly.io)**: Set root directory to `server`, start command `npm start`, and configure `NODE_ENV=production`, `JWT_SECRET`, `CLIENT_URL`, and Supabase credentials.

---

## Main API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/signup` | Public | Register a new writer account |
| `POST` | `/api/auth/login` | Public | Login with username or email |
| `POST` | `/api/auth/google` | Public | Continue with Google |
| `POST` | `/api/auth/forgot-password` | Public | Request password reset |
| `POST` | `/api/auth/reset-password` | Public | Reset password with token |
| `GET` | `/api/auth/me` | Required | Current authenticated user |
| `GET` | `/api/stories/feed` | Optional | Homepage curated feed |
| `GET` | `/api/stories` | Optional | Search & filter stories |
| `GET` | `/api/stories/:idOrSlug` | Optional | Read single story |
| `POST` | `/api/stories` | Required | Create draft or publish story |
| `PUT` | `/api/stories/:id` | Owner | Edit story |
| `DELETE` | `/api/stories/:id` | Owner | Delete story |
| `POST` | `/api/stories/:id/like` | Required | Toggle like |
| `POST` | `/api/stories/:id/bookmark` | Required | Toggle bookmark |
| `GET` | `/api/comments/story/:storyId` | Public | Nested comments & replies |
| `POST` | `/api/comments/story/:storyId` | Required | Post comment or reply |
| `DELETE` | `/api/comments/:id` | Owner | Delete comment & replies |
| `GET` | `/api/categories` | Public | All 13 categories + counts |
| `GET` | `/api/users/:username` | Optional | Public profile & shelves |
| `PUT` | `/api/users/me` | Required | Update own profile |
| `POST` | `/api/users/:username/follow` | Required | Toggle follow/unfollow |
| `GET` | `/api/users/me/bookmarks` | Required | Current user's bookmarks |
