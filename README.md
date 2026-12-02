# HomeLab Diagnostics

Home blood-test booking, from booking to report: patients book a test online, a collector visits their home, and the PDF report arrives in their account.

Created by **Bhavya Lakhara** ([github.com/bhavy11](https://github.com/bhavy11)).

> **Honest note:** this is a demo and learning project, built with [Claude Code](https://claude.com/claude-code) as an agentic coding partner and checked with many automated tests. It is not a certified medical product. Test prices in the standard catalogue are placeholders, there is no online payment, free-tier hosting is not suitable for real patient data, and no compliance or security audit has been done.

![The public storefront landing page](docs/images/storefront-landing.png)

**Watch on YouTube:** [youtube.com/shorts/NHuFcnQ7wNk](https://youtube.com/shorts/NHuFcnQ7wNk)

**Demo video (phone view, about 2 minutes):** [marketing/HomeLab-Demo.mp4](marketing/HomeLab-Demo.mp4) follows one booking from the patient to the admin, the collector, the lab and back to the patient. It uses made-up demo people only.

## Built with agentic AI

This project was built by an agentic AI: [Claude Code](https://claude.com/claude-code) wrote the code, tests, documentation and demo materials, working step by step under the direction of Bhavya Lakhara, who set the requirements, reviewed the results and made the decisions. Guidance for AI agents working in this repository is in [`AGENTS.md`](AGENTS.md).

## Features

**Patient**
- Landing page, search (name, description, category) and 12 test categories
- Cart (kept in the browser), checkout with address and a two-hour visit slot
- Live booking tracking (the page refreshes every 30 seconds)
- Cancel before the sample is collected; download the PDF report
- Phone-friendly, app-like layout (bottom navigation, cart bar)

**Collector**
- Sees only their own active pickups, with patient details, test preparation notes and a Google Maps directions link
- Marks a job "On the way" and then "Sample collected"

**Admin**
- All bookings, filtered by status; assign or reassign a collector
- Mark a sample as received in the lab; upload the PDF report (up to 5 MB)
- Manage tests (add, change price, hide, show again) and load a standard catalogue of 92 common tests in 12 categories
- Create collector accounts from the website

## Architecture

```mermaid
flowchart LR
  B[Browser<br/>patient / collector / admin] -->|HTTPS| V[Vercel<br/>React site + /api rewrite]
  V -->|/api/* forwarded| R[Render<br/>Express API]
  R -->|SQL over TLS| N[(Neon<br/>PostgreSQL)]
```

The browser only talks to the Vercel address. Vercel forwards `/api/*` to the Express API, so the login cookie is first-party. The cookie is `httpOnly` (page scripts cannot read it), `Secure` in production and `SameSite=Lax`.

### Booking lifecycle

```mermaid
stateDiagram-v2
  [*] --> PLACED: patient books
  PLACED --> COLLECTOR_ASSIGNED: admin assigns
  COLLECTOR_ASSIGNED --> ON_THE_WAY: collector
  ON_THE_WAY --> SAMPLE_COLLECTED: collector
  SAMPLE_COLLECTED --> IN_LAB: admin marks received
  IN_LAB --> REPORT_READY: admin uploads PDF
  PLACED --> CANCELLED: patient cancels
  COLLECTOR_ASSIGNED --> CANCELLED: patient cancels
  REPORT_READY --> [*]
```

Every status change is one guarded SQL `UPDATE ... WHERE status = <expected previous status>`, so steps cannot be skipped and two simultaneous clicks cannot both win.

## Tech stack

| Layer | Choice |
|---|---|
| Front end | React 19, Vite, Tailwind CSS 4, React Router 7 |
| API | Node.js, Express 5 |
| Database | PostgreSQL (Neon), plain SQL through `pg` |
| Auth | JWT in an httpOnly cookie, `bcryptjs` password hashes |
| Hardening | `helmet`, `express-rate-limit`, parameterised SQL |
| Hosting | Vercel (front end), Render (API), Neon (database) |

## Project structure

```
diagnostic-website/
  client/                 React front end (Vite)
    src/
      App.jsx             route map and role-protected routes
      api.js              the one place that calls the backend
      pages/              Landing, TestsPage, Cart, Checkout, Dashboard, Admin, Collector, ...
      components/         Header, MobileNav, TestCard, Footer, ...
    vercel.json           /api rewrite to the API + SPA fallback
  server/                 Express API
    index.js              setup, security middleware, routes, error handler, auto-migrate
    src/routes/           auth, tests, addresses, bookings, reports, admin, collector
    src/middleware/       requireAuth, requireRole
    db/                   schema.sql, migrate.js, ensure-schema.js, create-user.js,
                          seed-tests.js, standard-tests.js, connection pool
    scripts/              automated API test suites (test-step*.js)
  docs/                   earlier project documentation
  marketing/              presentation (PPTX and PDF) and a phone-view demo video (MP4)
```

## Getting started locally

**Prerequisites:** Node.js, npm, and a PostgreSQL database (for example a free Neon project).

```bash
# 1. Install
cd server && npm install
cd ../client && npm install
```

**2. Configure.** Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`, then fill in values. Never commit `.env` files.

| Variable | Where | Meaning |
|---|---|---|
| `PORT` | server | Port the API listens on (default 5000) |
| `CLIENT_URL` | server | Address of the front end (local: `http://localhost:5173`), used for CORS |
| `DATABASE_URL` | server | PostgreSQL connection string |
| `JWT_SECRET` | server | Long random string that signs login tokens (32+ characters in production) |
| `NODE_ENV` | server (production) | `production` turns on Secure cookies and proxy trust |
| `COOKIE_SAMESITE` | server (optional) | Set to `none` only if front end and API must live on different sites |
| `SKIP_AUTO_MIGRATE` | server (optional) | `true` disables the start-up database update |
| `VITE_API_URL` | client | API address; `/api` when deployed behind the Vercel rewrite |

**3. Prepare the database** (run from `server/`):

```bash
node db/migrate.js
node db/seed-tests.js
node db/create-user.js "Full Name" you@example.com a-strong-password admin
```

`migrate.js` creates the tables, `seed-tests.js` loads the standard test catalogue, and `create-user.js` creates a user with any role (`user`, `collector`, `admin`).

**4. Run the dev servers** (two terminals):

```bash
cd server && npm run dev
cd client && npm run dev
```

Open `http://localhost:5173`. Other client scripts: `npm run build`, `npm run lint`, `npm run preview`.

## API overview

All endpoints speak JSON (except the raw PDF upload).

| Area | Endpoints | Access |
|---|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | public / logged in |
| Tests | `GET /tests`, `GET /tests/:id` | public |
| Tests (manage) | `POST /tests`, `PUT /tests/:id`, `DELETE /tests/:id` (hides the test) | admin |
| Addresses | `POST /addresses`, `GET /addresses` | logged in |
| Bookings | `POST /bookings`, `GET /bookings`, `GET /bookings/:id`, `PATCH /bookings/:id/cancel` | logged in (own data) |
| Reports | `GET /reports`, `GET /reports/:id/download` | owner or admin |
| Collector | `GET /collector/bookings`, `PATCH /collector/bookings/:id/status` | collector |
| Admin | `GET /admin/users`, `GET/POST /admin/collectors`, `GET /admin/tests`, `POST /admin/tests/standard-catalogue`, `GET /admin/bookings`, `PATCH /admin/bookings/:id/assign`, `PATCH /admin/bookings/:id/received`, `POST /admin/bookings/:id/report` | admin |
| Health | `GET /health`, `GET /health/db` | public |

## Security summary

- Passwords hashed with bcrypt (cost 10); login token in an httpOnly, SameSite=Lax cookie (7 days, Secure in production)
- Role checks on every protected route; ownership checks return 404 so other people's records are not revealed
- Prices and totals are computed on the server; each booking item stores a price snapshot
- Parameterised SQL everywhere; status changes are atomic guarded updates, report upload locks the booking row
- Rate limits: 10 failed logins per 15 minutes and 20 registrations per hour (per address)
- `helmet` headers; PDF uploads checked by magic bytes, capped at 5 MB, file names sanitised, downloads sent with `nosniff` and no-store
- Database connection upgraded to TLS `verify-full`; the server refuses to start without required settings
- Not covered: no formal audit, no password reset, no notifications. See limitations.

## Testing

Automated API suites live in `server/scripts/` (`test-step10.js` to `test-step21.js`). Each starts its own server on a spare port, creates temporary users, runs its checks and cleans up. Run one from the `server/` folder:

```bash
node scripts/test-step12.js
```

Together they hold 190+ checks (auth, roles, bookings, workflow, reports, hardening, schema, catalogue). Use a development database, not production. During development the app was also exercised by 90+ real-browser checks (desktop and phone sizes) that live outside this repository.

## Deployment

- **API on Render:** root directory `server`, build command `npm install`, start command `npm start`, health check `/health`. Environment variables: `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_URL`.
- **Front end on Vercel:** root directory `client`, environment variable `VITE_API_URL=/api`. `client/vercel.json` rewrites `/api/*` to the API and falls back to `index.html` for the single-page app. Point the rewrite destination at your own API.
- **Database on Neon:** the API runs `db/schema.sql` at every start-up (it only uses `IF NOT EXISTS`, so it is safe to repeat). This prevents a new code version from breaking on a missing column. Set `SKIP_AUTO_MIGRATE=true` to turn it off.
- On free tiers the API sleeps when idle, so the first request can be slow.

## Limitations and roadmap

Not done yet: online payment, email/SMS notifications, password reset, a private bucket for reports (they are stored in PostgreSQL), pagination on long lists, Docker, a CI pipeline, deactivating collectors from the UI, and a security and privacy review. Catalogue prices are placeholders and preparation notes are general guidance. Do not use free-tier hosting for real patient data.

## Presentation

A slide deck about the project is in [`marketing/`](marketing/): `HomeLab-Diagnostics-Presentation.pptx` (editable, with speaker notes) and a PDF version.

## License

License: not yet chosen.
