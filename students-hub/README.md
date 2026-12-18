# Students Hub

Student management and academic productivity platform. This is milestone 1: sign up, log in, and a live dashboard.

## Run it (Windows CMD)

```
cd students-hub
node server.js
```

Open http://localhost:3000 in your browser. Needs Node.js 18 or newer (`node -v` to check). No `npm install` is needed yet because there are no dependencies.

Run the tests:

```
npm test
```

## What works

- Register and log in (passwords hashed with scrypt, session cookie, login rate limit)
- Dashboard with stats, weekly schedule, deadlines and course progress, loaded from `/api/dashboard`
- Guests are redirected away from the dashboard

New accounts get sample courses and assignments (`lib/seed.js`). Data is saved in `data/db.json`, which is ignored by Git.

## Project layout

```
server.js        HTTP server and API routes
lib/             store (JSON file), passwords, seed data
public/          HTML, CSS and browser JavaScript
test/            smoke tests
```

## Git workflow for this project

```
git init
git add .
git commit -m "Milestone 1: auth and dashboard"
git checkout -b add-courses-page
```

Then edit, test, `git add .`, `git commit -m "..."`, and `git push -u origin add-courses-page` once you have a GitHub remote.

## Roadmap (one branch each)

1. My Courses list and course details
2. Assignments with file upload
3. Notes by course
4. Timetable and calendar
5. Payments and receipts
6. Notifications, settings, profile editing
7. Replace the JSON file with a real database (SQLite or PostgreSQL)
8. Email verification and password reset
