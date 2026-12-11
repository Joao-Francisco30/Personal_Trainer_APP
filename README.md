# PT App

A personal app for a personal trainer to create workout and eating regimens for clients. Clients will get a phone app (iPhone and Android) to see their plans, answer questions, and send measurements, photos and videos.

**Status:** PT dashboard in progress. Client mobile app comes later.

## Stack

- **Database, login, file storage:** Supabase (PostgreSQL with row-level security)
- **PT dashboard:** plain HTML, CSS and JavaScript (ES modules), no build step
- **Client app (planned):** Expo (React Native)

## Project structure

```
index.html              page shell
css/style.css           styles
js/
  config.example.js     copy to config.js and add your Supabase values
  db.js                 Supabase client
  utils.js              small helpers and shared state
  main.js               login, sidebar, routing
  clients.js            client list, profile, overview tab
  measurements.js       measurements tab
  uploads.js            photos and videos tab
  workouts.js           workout plan builder
  meals.js              meal plan builder
  templates.js          workout and meal templates pages
  documents.js          documents the PT sends to a client
  listEditor.js         shared editor for FAQ, videos and exercises
database/
  001_schema.sql        tables, security rules, storage bucket
  002_templates.sql     plan templates and plan copying
  003_documents.sql     documents sent from PT to client
```

## Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. In **Authentication > Users**, add the PT's login (email and password).
3. In **SQL Editor**, run `database/001_schema.sql` (replace `PT_EMAIL_HERE` with the PT's email first), then `database/002_templates.sql`.
4. Copy `js/config.example.js` to `js/config.js` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Both are in **Project Settings > API**. Use the anon (publishable) key only. Never use the `service_role` key.

## Run locally

There is nothing to install, but the page must be served rather than opened as a file (browsers block ES modules on `file://`). From the project folder, use either:

```bash
python -m http.server 8000     # Python
npx serve .                    # Node, no install needed
```

Then open `http://localhost:8000`.

Sign in with the PT account created in step 2.

## Deploy

Host the folder on any static host (GitHub Pages, Netlify, Cloudflare Pages). For GitHub Pages: **Settings > Pages > Deploy from branch `main`**.

## Adding a database change

Never edit an old SQL file. Add a new numbered one (`003_...sql`), run it in the SQL Editor, and commit it.

## Roadmap

- [x] Database schema and security rules
- [x] PT login
- [x] Client list and profiles
- [x] Measurements
- [x] Photo and video gallery
- [x] FAQ and video links editor
- [x] Exercise library
- [x] Workout plan builder
- [x] Workout templates and assigning to clients
- [x] Meal plan builder and templates
- [x] Documents sent to clients (invoices, photos, videos)
- [ ] Questions and check-ins
- [ ] Progress charts
- [ ] Messages
- [ ] Client mobile app
