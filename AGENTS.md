# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor and similar) working in this repository. Humans can read it too: it is the short "how this project works" page.

## Project

HomeLab Diagnostics: a home blood-test booking site with three roles (`user` = patient, `collector`, `admin`). Patients book tests, a collector visits their address, the admin uploads a PDF report, and the patient downloads it.

## Stack

- `client/`: React 19, Vite, Tailwind CSS 4, React Router 7
- `server/`: Node.js, Express 5, PostgreSQL through `pg` (plain SQL, no ORM)
- Auth: JWT in an httpOnly cookie, `bcryptjs` hashes
- Hosting: Vercel (front end), Render (API), Neon (database)

The API is a separate Express server on purpose. Do not move it into Next.js or serverless functions.

## Commands

```bash
# API (from server/)
npm install
npm run dev
node db/migrate.js
node scripts/test-step12.js      # one API test suite; each starts its own server

# Front end (from client/)
npm install
npm run dev
npm run build
npm run lint
```

Run tests against a development database only, never production.

## Rules for agents

1. **Secrets:** never read, print or commit `.env` files, passwords, tokens or database connection strings. Use `.env.example` for names only.
2. **Git:** do not commit or push unless the user asks you to. Never use `git add` outside this project folder.
3. **Database:** `server/db/schema.sql` only uses `IF NOT EXISTS` and runs at every API start. Keep changes additive and safe to repeat.
4. **Booking status path:** `PLACED > COLLECTOR_ASSIGNED > ON_THE_WAY > SAMPLE_COLLECTED > IN_LAB > REPORT_READY` (and `CANCELLED` before collection). Every change is a guarded `UPDATE ... WHERE status = <previous status>`. Keep it that way.
5. **Security habits to keep:** parameterised SQL only; prices computed on the server; role check on every protected route; other people's records return 404; tests are hidden (`is_active = false`), never deleted.
6. **Front end:** all backend calls go through `client/src/api.js`. Every key user action (including Log out, in `Account.jsx`) must work on both phone and desktop layouts.
7. **Privacy:** no real patient data, phone numbers or emails in code, tests, screenshots or docs. Use made-up demo users such as `@demo.test`.
8. **Honesty:** this is a demo project. Do not claim certifications, audits, online payment or technologies the project does not use.
9. **Verify, don't assume:** after a change run `npm run build` and `npm run lint` in `client/`, and the one relevant test suite in `server/scripts/` if the API changed. Look at generated screenshots or video before shipping them.

## Layout

```
client/src/        pages/, components/, api.js, AuthContext.jsx, App.jsx
server/index.js    setup, security middleware, routes, error handler
server/src/routes/ auth, tests, addresses, bookings, reports, admin, collector
server/db/         schema.sql, migrate.js, ensure-schema.js, standard-tests.js
server/scripts/    automated API test suites (test-step*.js)
marketing/         presentation and phone-view demo video
```

See `README.md` for setup, API overview and deployment.
