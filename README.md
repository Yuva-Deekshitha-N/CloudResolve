# CloudResolve

## Cloud Incident Management and Service Monitoring Platform

CloudResolve is a full-stack MERN application that automatically monitors
registered HTTP and HTTPS services, detects failures, creates incidents and
helps developers track and resolve infrastructure issues from a single
dashboard.

---

## Problem Statement

Developers often discover that a website or API is down only after a user
reports it. Manual monitoring is unreliable and scattered incident tracking
increases downtime and delays resolution.

CloudResolve solves this by continuously polling registered services,
classifying their health status, automatically opening incidents when failures
are detected and resolving them when the service recovers — all without manual
intervention.

---

## Features

### Authentication
- User registration and login with JWT access tokens.
- Passwords hashed with bcrypt (12 salt rounds).
- Protected routes with ownership enforcement on every resource.
- Rate limiting on registration and login endpoints.

### Service Management
- Register, update and delete HTTP/HTTPS services.
- Configure per-service monitoring intervals (1–60 minutes).
- Enable or pause monitoring per service.
- Search by name or URL, filter by status, paginate results.
- Maximum 20 services per user.

### Automated Monitoring Engine
- node-cron scheduler runs every minute.
- Fetches services whose `nextCheckAt` is due.
- Validates URLs and resolves DNS before every probe (SSRF protection).
- Performs HTTP GET with a 5-second timeout, no redirects, 1 MB limit.
- Classifies results: Operational (2xx ≤ 1000 ms), Degraded (2xx > 1000 ms),
  Down (non-2xx, timeout or network error).
- Updates consecutive success/failure counters atomically.
- Prevents overlapping checks for the same service using an in-memory Set.
- Bounded concurrency: maximum 10 simultaneous probes per scheduler tick.

### Incident Management
- Automatic incident creation after 3 consecutive failures.
- Duplicate prevention via a partial unique MongoDB index.
- Automatic resolution after 2 consecutive successful checks.
- Manual incident creation with severity levels (critical, high, medium, low).
- Full incident lifecycle: Open → Investigating → Identified → Resolved.
- Activity timeline recorded on every status change.
- Manual incidents are never automatically resolved.

### Health Logs
- Every health check result is persisted to MongoDB.
- Paginated health log history per service.
- Response time chart on the service detail page.
- Health history bar showing the last 60 checks.
- TTL index automatically removes logs older than 30 days.

### Dashboard Analytics
- KPI cards: total services, uptime %, operational count, active incidents,
  average response time, mean time to resolve.
- Uptime calculated as (operational + degraded) / total completed checks × 100.
- Response time trend chart (7-day or 30-day).
- Uptime trend chart.
- Service health distribution pie chart.
- Incident frequency bar chart.
- Incident severity distribution chart.
- Recent incidents list.
- Auto-refresh every 30 seconds.

### Security
- Helmet middleware with Content Security Policy headers.
- CORS restricted to configured frontend origin.
- Rate limiting on service creation, incident creation and manual health checks.
- SSRF protection: protocol validation, embedded credential rejection,
  private/reserved IPv4 and IPv6 blocking via ipaddr.js, DNS resolution
  validation, per-request DNS pinning.
- Request body size limited to 10 KB.
- Stack traces suppressed in production error responses.
- Environment secrets stored in `.env`, excluded from version control.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js 19, Vite, Tailwind CSS, shadcn/ui, Recharts |
| Backend | Node.js, Express.js 5 |
| Database | MongoDB Atlas, Mongoose 9 |
| Authentication | JSON Web Tokens, bcryptjs |
| Scheduling | node-cron |
| HTTP Probing | Axios |
| IP Validation | ipaddr.js |
| Concurrency | p-limit |
| Testing | Jest, Supertest, Postman |
| AI Development Tool | Code0 VS Code Extension |
| Version Control | Git, GitHub |

---

## Application Architecture

```
React Frontend (Vite)
        |
        |  REST API (HTTP/JSON)
        v
Express.js Backend
        |
        v
Authentication & Validation Middleware
        |
        v
Controllers  ←→  Services (monitoring, incidents)
        |
        v
Mongoose Models
        |
        v
MongoDB Atlas
```

A separate monitoring engine runs inside the Node.js process on a cron
schedule and is completely decoupled from the API controllers.

### Backend Folder Structure

```
server/
├── src/
│   ├── config/          # Database connection
│   ├── controllers/     # Request handlers
│   ├── middleware/       # Auth, error handler, rate limiter, validator
│   ├── models/          # Mongoose schemas (User, Service, Incident, HealthLog)
│   ├── routes/          # Express routers
│   ├── services/        # Monitoring engine, incident lifecycle
│   ├── utils/           # ApiError, generateToken, validateServiceUrl
│   ├── validators/      # express-validator rule sets
│   ├── app.js           # Express app configuration
│   └── server.js        # Startup, DB connection, scheduler
├── tests/               # Jest + Supertest test suites
├── .env.example
└── package.json
```

### Frontend Folder Structure

```
client/
├── src/
│   ├── api/             # Axios request functions
│   ├── components/      # Reusable UI components
│   ├── context/         # AuthContext, RefreshContext, ThemeContext
│   ├── hooks/           # usePolling, useDebounce, useApi
│   ├── pages/           # Route-level page components
│   ├── routes/          # ProtectedRoute
│   ├── utils/           # formatters
│   ├── App.jsx
│   └── main.jsx
└── package.json
```

---

## REST API Reference

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/auth/register | Public | Register a new user |
| POST | /api/auth/login | Public | Authenticate and receive JWT |
| GET | /api/auth/me | Private | Retrieve current user profile |

### Services

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/services | Private | Register a service |
| GET | /api/services | Private | List own services |
| GET | /api/services/:id | Private | Get service details |
| PATCH | /api/services/:id | Private | Update service |
| DELETE | /api/services/:id | Private | Delete service |
| POST | /api/services/:id/check | Private | Trigger manual health check |
| GET | /api/services/:id/logs | Private | Get health log history |

### Incidents

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/incidents | Private | Create manual incident |
| GET | /api/incidents | Private | List own incidents |
| GET | /api/incidents/:id | Private | Get incident details |
| PATCH | /api/incidents/:id | Private | Update incident |
| DELETE | /api/incidents/:id | Private | Delete incident |

### Dashboard

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /api/dashboard/summary | Private | KPI summary statistics |
| GET | /api/dashboard/trends | Private | Historical trend data |
| GET | /api/health | Public | Backend health check |

---

## Database Design

### Collections

**Users** — registered application users.
Fields: `name`, `email` (unique), `passwordHash` (select: false), timestamps.

**Services** — services registered for monitoring.
Fields: `userId`, `name`, `url`, `description`, `status`, `checkIntervalMinutes`,
`responseTime`, `consecutiveFailures`, `consecutiveSuccesses`, `lastCheckedAt`,
`nextCheckAt`, `isActive`, timestamps.
Indexes: compound `(userId, isActive)`, compound `(isActive, nextCheckAt)`.

**Incidents** — automatic and manual incidents.
Fields: `userId`, `serviceId`, `title`, `description`, `severity`, `status`,
`source`, `resolutionNotes`, `timeline[]`, `resolvedAt`, timestamps.
Indexes: compound `(userId, status)`, compound `(serviceId, status)`,
partial unique on `serviceId` for unresolved automatic incidents.

**HealthLogs** — health check results.
Fields: `serviceId`, `status`, `statusCode`, `responseTime`, `errorMessage`,
`checkedAt`.
Indexes: compound `(serviceId, checkedAt)`, TTL on `checkedAt` (30 days).

---

## Setup and Installation

### Prerequisites

- Node.js 22.12 or later
- npm 9 or later
- A MongoDB Atlas cluster (free tier is sufficient)

### 1. Clone the repository

```bash
git clone https://github.com/Yuva-Deekshitha-N/CloudResolve.git
cd CloudResolve
```

### 2. Configure the backend

```bash
cd server
cp .env.example .env
```

Open `server/.env` and fill in the required values:

```env
PORT=5000
NODE_ENV=development

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret_minimum_32_characters
JWT_EXPIRES_IN=1h

CLIENT_URL=http://localhost:5173
```

Generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Install backend dependencies

```bash
npm install
```

### 4. Configure the frontend

```bash
cd ../client
cp .env.example .env
```

The default frontend `.env` points to `http://localhost:5000`. No changes are
required for local development.

### 5. Install frontend dependencies

```bash
npm install
```

---

## Running the Application

### Development mode

Open two terminals.

**Terminal 1 — Backend:**

```bash
cd server
npm run dev
```

The API will start on `http://localhost:5000`.

**Terminal 2 — Frontend:**

```bash
cd client
npm run dev
```

The frontend will start on `http://localhost:5173`.

Open `http://localhost:5173` in your browser, register an account and add a
service to begin monitoring.

### Production build (frontend)

```bash
cd client
npm run build
```

---

## Running Tests

```bash
cd server
npm test
```

The test suite uses Jest, Supertest and MongoDB Memory Server to run
integration tests against an isolated in-memory database.

All 181 tests across 7 suites pass on Node.js 22.14.0.

| File | Coverage | Result |
|---|---|---|
| `auth.test.js` | Registration, login, JWT verification, rate limiting | PASS |
| `services.test.js` | Service CRUD, ownership, validation | PASS |
| `incidents.test.js` | Incident CRUD, lifecycle, ownership | PASS |
| `monitoring.test.js` | Health checks, counters, incident automation | PASS |
| `dashboard.test.js` | Summary metrics, uptime calculation, trends | PASS |
| `ssrf.test.js` | URL validation, private IP blocking, DNS checks | PASS |
| `api.test.js` | Manual check and health log endpoints | PASS |

---

## Known Limitations

- Monitoring depends on the backend process remaining active. Free-tier hosting
  platforms may suspend idle processes, causing missed checks.
- Uptime is estimated from periodic health checks, not continuous measurement.
- Health logs are retained for 30 days. Older data is automatically removed.
- The scheduler runs in a single Node.js process and is not designed for
  horizontally scaled deployments.
- Refresh token rotation is not implemented in the current version.
- The test suite requires `mongoose@8.x` and `mongodb-memory-server@9.x`.
  `mongoose@9.x` is incompatible with `mongodb-memory-server@10.x` due to a
  MongoDB driver metadata change. The project uses downgraded versions to
  resolve this. All 181 tests across 7 suites pass.

---

## AI Development Experience

CloudResolve was developed using the **Code0 VS Code Extension** as an
AI-assisted development tool throughout the project lifecycle.

Code0 was used as a development assistant — not as a replacement for
independent engineering decisions. All AI-generated code was reviewed,
corrected where necessary and validated before being included in the
application.

### Activity 1 — Architecture Review

**Task:** Review the initial application architecture before implementation
began, covering database design, monitoring logic, incident management,
authentication and SSRF risks.

**How Code0 helped:** Code0 reviewed `docs/ARCHITECTURE.md` and identified
several areas requiring improvement, including missing MongoDB indexes,
unbounded health log growth, potential race conditions in the monitoring engine,
incomplete duplicate incident prevention and SSRF risks from user-provided URLs.

**Independent verification:** Not all recommendations were accepted. Code0
suggested a cron expression of `*/15 * * * *` while discussing 15-second
intervals — this expression actually runs every 15 minutes. The correct
expression `* * * * *` was used instead, with `nextCheckAt` controlling
individual service intervals. Code0 also suggested checking only `open`
incidents for duplicates; this was extended to cover all unresolved statuses
(`open`, `investigating`, `identified`) to prevent duplicates across status
transitions.

**Outcome:** A more structured architecture with compound indexes, a TTL index,
atomic counter updates, improved duplicate prevention and detailed SSRF
requirements documented before implementation began.

---

### Activity 2 — Backend API Development

**Task:** Implement the authentication module, service management API,
monitoring engine and incident management API.

**How Code0 helped:** Code0 generated initial implementations for the User
model, authentication controllers, JWT middleware, service validators, the
monitoring service, health log model and incident lifecycle service. It also
assisted with integrating modules into the Express application.

**Independent verification:** Two runtime bugs were identified and fixed during
testing. First, `generateToken is not a function` — caused by an inconsistency
in the CommonJS export structure. Second, `Invalid access token` on the
protected profile endpoint — caused by the controller passing the wrong
argument to the token generation function. Both were debugged by reviewing
stack traces, JWT payload structure and middleware verification logic
independently.

**Outcome:** A fully functional backend with JWT authentication, SSRF-safe URL
validation, automated monitoring, incident lifecycle management and health log
persistence. All manual test cases passed.

---

### Activity 3 — Frontend Development and UI Refinement

**Task:** Build the React frontend including the dashboard, service management,
incident management and service detail pages. Refine the UI into a consistent
enterprise-grade design.

**How Code0 helped:** Code0 assisted with component structure, Recharts
integration for area, bar and pie charts, responsive layout implementation,
CSS variable-based design tokens and reusable component styling.

**Independent verification:** After reviewing the AI-generated components, I
identified additional UI issues including compact typography, modal dimensions,
sidebar scrolling and chart readability. These were refined manually. I also
verified that all charts displayed real backend data rather than hardcoded
values, and tested service creation, editing, deletion, searching, filtering,
monitoring status updates and responsive layouts in the browser.

**Outcome:** A consistent, responsive dashboard with six KPI cards, interactive
charts, a health history bar, response time charts and preserved backend
integrations. The frontend production build completed successfully.

---

### Activity 4 — Security Audit and Remediation

**Task:** Conduct a security audit of the application before production
deployment and remediate identified vulnerabilities.

**How Code0 helped:** Code0 reviewed the application and produced a structured
audit report covering 19 findings across credential management, IP validation,
rate limiting, SSRF protection, CORS, CSP headers, search input escaping and
error handling.

**Independent verification:** Several recommendations required correction or
rejection. Code0 suggested permanent DNS pinning at service registration time —
this was rejected because legitimate cloud services change IP addresses.
Per-request DNS validation and pinning were retained instead. The proposed
`ipaddr.js` implementation for IPv6 classification required correction to
properly unwrap IPv4-mapped IPv6 addresses (e.g. `::ffff:192.168.1.1`) before
range classification. The audit flagged unescaped search input, but the
existing controllers already applied correct regex escaping — no change was
required. CORS, CSP and error stack trace handling were confirmed already
correct.

**Outcome:** Exposed credentials replaced with placeholders (external rotation
required), IPv4/IPv6 private address classification corrected in both
validation layers, rate limiting extended to service creation, incident
creation and manual health checks, and all other P0/P1 findings confirmed
addressed.

---

### Activity 5 — Uptime Calculation Bug Fix

**Task:** Fix an uptime calculation inconsistency where a service returning
HTTP 200 with a 3.25-second response time was correctly classified as Degraded
but displayed 0% uptime instead of 100%.

**How Code0 helped:** Code0 assisted with identifying the affected locations
and the correct MongoDB aggregation pipeline changes needed in the trends
endpoint.

**Independent verification:** I traced the bug to three separate locations all
using the same incorrect formula — counting only `operational` logs as
available, which excluded `degraded` checks from the numerator. The fix was
applied to `ServiceDetailPage.jsx` (frontend uptime calculation), the
`getSummary` controller (dashboard KPI) and the `getTrends` aggregation
pipeline (uptime trend chart). The `getTrends` pipeline change also required
renaming the accumulated field from `operational` to `available` to reflect
the corrected semantics. Five new test cases were added covering all required
scenarios. The frontend production build was verified after the fix.

**Outcome:** Uptime now correctly counts both operational and degraded checks
as available across all three calculation points. The formula
`(operational + degraded) / (operational + degraded + down) × 100` is applied
consistently across the service detail page, dashboard KPI and trend charts.

---

## Screenshots

### Authentication
| Login | Register |
|---|---|
| ![Login](docs/screenshots/applications/01-login-page.png) | ![Register](docs/screenshots/applications/02-register-page.png) |

### Dashboard
| Empty State | Overview |
|---|---|
| ![Empty Dashboard](docs/screenshots/applications/03-empty-dashboard.png) | ![Dashboard Overview](docs/screenshots/applications/04-dashboard-overview.png) |

![Dashboard Analytics](docs/screenshots/applications/05-dashboard-analytics.png)

### Service Management
| Services List | Add Service | Edit Service |
|---|---|---|
| ![Services](docs/screenshots/applications/06-services.png) | ![Add Service](docs/screenshots/applications/07-add-services.png) | ![Edit Service](docs/screenshots/applications/08-edit-services.png) |

| Search | Operational | Degraded | Down |
|---|---|---|---|
| ![Search](docs/screenshots/applications/09-services-search.png) | ![Operational](docs/screenshots/applications/10-operational-service.png) | ![Degraded](docs/screenshots/applications/11-degraded-service.png) | ![Down](docs/screenshots/applications/12-down-service.png) |

### Health Check History
![Health Check History](docs/screenshots/applications/13-health-check-history.png)

### Incident Management
| Incidents List | Automatic Incident | Create Manual Incident |
|---|---|---|
| ![Incidents](docs/screenshots/applications/14-incidents-list.png) | ![Automatic Incident](docs/screenshots/applications/15-automatic-incident.png) | ![Create Manual Incident](docs/screenshots/applications/16-create-manual-incident.png) |

| Incident Timeline | Auto-Resolved |
|---|---|
| ![Timeline](docs/screenshots/applications/17-incident-timeline.png) | ![Resolved](docs/screenshots/applications/18-automatic-incident-resolved.png) |

### Profile and UI
| Profile | Light Theme | Collapsed Sidebar | Mobile |
|---|---|---|---|
| ![Profile](docs/screenshots/applications/19-profile-page.png) | ![Light Theme](docs/screenshots/applications/20-light-theme.png) | ![Collapsed Sidebar](docs/screenshots/applications/21-collapsed-sidebar.png) | ![Mobile](docs/screenshots/applications/22-mobile-overview.png) |

---

## Project Structure Summary

```
CloudResolve/
├── client/          # React frontend (Vite)
├── server/          # Node.js + Express backend
├── docs/
│   ├── ARCHITECTURE.md   # Detailed architecture documentation
│   ├── TESTING.md        # Test plans and results
│   └── AI_USAGE.md       # Detailed AI development activity log
└── README.md
```

Detailed documentation for each development phase, including test results,
bugs encountered and AI usage notes, is available in `docs/AI_USAGE.md` and
`docs/TESTING.md`.
