# DeployTrace

**Correlate production incidents with recent upstream deployments using deterministic, explainable suspect scoring.**

[![CI](https://github.com/jayz24-ship/deployTrace/actions/workflows/ci.yml/badge.svg)](https://github.com/jayz24-ship/deployTrace/actions/workflows/ci.yml)

When a production service degrades, on-call and backend engineers lose critical minutes trying to figure out which recent deploy across the dependency chain caused it. DeployTrace ingests CI deployment events via per-service webhooks, traverses upstream dependencies at incident creation time, and produces a deterministic, point-scored suspect ranking (0–95 pts) with an explicit factor-by-factor breakdown—never opaque black-box AI—alongside an enforced incident triage workflow.

---

## Key Features

- **JWT Workspace Authentication:** Email/password registration and login (`bcrypt` + signed JWTs) protecting a single shared engineering workspace.
- **Service Dependency Graph & One-Time Webhook Keys:** Full service CRUD with `dependsOn` edge mapping, automatic `$pull` cleanup of dangling dependency references, and 256-bit webhook API keys generated and returned once on creation (stored exclusively as SHA-256 hashes for $O(1)$ webhook lookup).
- **Deterministic Suspect Ranking:** Pure-function BFS graph traversal (up to 2 hops) combined with an inclusive 6-hour lookback window and transparent point breakdown persisted as a snapshot on each incident.
- **Enforced Incident State Machine & Audit Timeline:** Atomic forward-only transitions (`OPEN → INVESTIGATING → MITIGATED → RESOLVED`) that require root-cause confirmation in `INVESTIGATING` or `MITIGATED` before resolving, with every action logged to the incident timeline.
- **Active-Incident Delete Protection:** Blocks service deletion with `409 ACTIVE_INCIDENT_EXISTS` while any non-resolved incident (`OPEN`, `INVESTIGATING`, `MITIGATED`) still references that service.
- **One-Click Idempotent Demo Scenario:** Seeds a realistic 5-service dependency chain and 5 timed deployments (`isDemo: true`) without affecting user-created records, and cleans up cleanly on re-load.

---

## Screenshots

### 1. Landing Overview
![DeployTrace landing page introducing incident investigation and deployment tracing](./documents/Screenshot%202026-12-18%20195745.png)
*Landing overview with direct entry to the Demo Workspace and Scoring Engine.*

### 2. Services & Dependency Graph
![Services and Dependencies screen showing the 5-service demo dependency chain](./documents/Screenshot%202026-12-18%20200452.png)
*Services & Dependencies registry showing the seeded 5-service upstream chain (`web-app` → `postgres-cluster`) and demo loader.*

### 3. Incident Detail & Ranked Suspects (`OPEN`)
![Incident Detail view in OPEN status listing 3 ranked deployment suspects](./documents/Screenshot%202026-12-18%20200524.png)
*New `OPEN` incident on `api-gateway` ranking 3 deployment candidates across the 6-hour lookback window with root cause confirmation locked.*

### 4. Score Breakdown & Root Cause Confirmation (`INVESTIGATING`)
![Incident Detail view in INVESTIGATING status with expanded suspect score breakdown and root cause selector](./documents/Screenshot%202026-12-18%20200606.png)
*Factor-by-factor suspect score breakdown (`Recency +39`, `Direct dependency +15`, `Risk +15`, `Production +10`) alongside `INVESTIGATING` root-cause selection.*

### 5. Resolved Incident & Audit Timeline (`RESOLVED`)
![Resolved incident view displaying confirmed root cause and full incident audit timeline](./documents/Screenshot%202026-12-18%20200637.png)
*Finalized `RESOLVED` incident displaying the confirmed root cause (`auth-service · v2.4.1`) and chronological audit timeline.*

---

## Architecture & Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite 6, React Router 7, Tailwind CSS v4, Lucide Icons, Nginx (Docker) |
| **Backend** | Node.js 20, Express 4 |
| **Database** | MongoDB 7, Mongoose 8 |
| **Validation & Security** | Zod request schemas, JWT (`jsonwebtoken`), `bcrypt`, SHA-256 `crypto` API keys, CORS |
| **Testing** | Jest 29, Supertest 7, `mongodb-memory-server` 12 |
| **DevOps & CI** | Docker Compose (`mongo:7`, Node API, Nginx SPA), GitHub Actions |

```mermaid
flowchart LR
    Client["React (Vite / Nginx)"] -->|"/api/* (JWT)"| API["Express API (JWT + SHA-256 Webhook Auth + Zod)"]
    CI["CI Pipeline / Webhook"] -->|"POST /api/webhooks/deployments (x-api-key)"| API
    API --> Ranking["Suspect Ranking Engine (BFS + Deterministic Scoring)"]
    API --> DB[("MongoDB")]
    Ranking --> DB
```

---

## Suspect Ranking Algorithm

When an incident is opened on a failing service at `startedAt`, `getDependencyHops` and `scoreDeployments` in [ranking.service.js](server/src/services/ranking.service.js) traverse `dependsOn` edges via BFS (marking nodes visited on enqueue so diamond graphs lock in the shortest hop distance) and score deployments within the **inclusive 6-hour lookback window** (`0 <= minutesBefore <= 360`; deployments after `startedAt` or older than 360 minutes are excluded):

| Factor | Rule | Points |
| --- | --- | --- |
| **Recency** | `round(40 × (1 − minutesBefore / 360))` | `0–40 pts` |
| **Dependency Distance** | BFS depth `0` (failing service) / `1` hop / `2` hops (`>2` hops excluded) | `+30` / `+15` / `+5 pts` |
| **Risk** | `db-migration` tag, `config-change` tag, or `linesChanged > 500` (counted at most once) | `+15 pts` |
| **Environment** | `environment === 'production'` | `+10 pts` |

- **Maximum Score:** `95 pts` (displayed in points, never percentages).
- **Tie-Breaker:** More recent `deployedAt` timestamp ranks higher.
- **Snapshot:** Suspects and their factor breakdowns are persisted on the `Incident` document when opened so historical triage never shifts.

### Built-In 5-Service Demo Chain

The demo loader seeds a 5-service chain (`→` means "depends on"):

`web-app → api-gateway → auth-service → billing-service → postgres-cluster`

Opening an incident on **`api-gateway`** with all demo deployments in `production` produces:

| Service | Version | Time Before Incident | Hops | Risk | Score Breakdown | Total |
| --- | --- | --- | --- | --- | --- | --- |
| `auth-service` | `v2.4.1` | 14m | 1 hop | `config-change` | `38 + 15 + 15 + 10` | **78 pts** |
| `billing-service` | `v1.8.0` | 45m | 2 hops | `db-migration` | `35 + 5 + 15 + 10` | **65 pts** |
| `api-gateway` | `v3.1.0` | 180m | 0 hops | — | `20 + 30 + 0 + 10` | **60 pts** |
| `postgres-cluster` | `v15.4.2` | 30m | 3 hops | — | Excluded (exceeds 2-hop BFS limit) | — |
| `web-app` | `v5.0.3` | 10m | downstream | — | Excluded (reverse dependency edge) | — |

---

## API Reference

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check (`{ ok: true }`) |
| `POST` | `/api/auth/register` | Public | Register an engineer account and issue a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and issue a JWT |
| `GET` | `/api/auth/me` | JWT | Retrieve the currently signed-in user |
| `GET` | `/api/services` | JWT | List all services (without `apiKeyHash`) |
| `POST` | `/api/services` | JWT | Register a service and return its raw `apiKey` once |
| `PATCH` | `/api/services/:id` | JWT | Update service name and/or `dependsOn` list |
| `DELETE` | `/api/services/:id` | JWT | Delete a service (`409` if active incident exists) and clean up `dependsOn` refs |
| `POST` | `/api/webhooks/deployments` | `x-api-key` | Record a deployment for the service matching the SHA-256 key hash |
| `POST` | `/api/demo/load` | JWT | Idempotently reset and seed the 5-service demo scenario |
| `GET` | `/api/incidents` | JWT | List all incidents sorted by `startedAt` descending |
| `POST` | `/api/incidents` | JWT | Open an incident, run BFS + scoring, and snapshot suspects & timeline |
| `GET` | `/api/incidents/:id` | JWT | Get incident details, ranked suspects snapshot, and timeline |
| `PATCH` | `/api/incidents/:id/status` | JWT | Atomically advance status (`OPEN → INVESTIGATING → MITIGATED → RESOLVED`) |
| `PATCH` | `/api/incidents/:id/root-cause` | JWT | Confirm root cause (`INVESTIGATING` or `MITIGATED` only) |

---

## Quick Start

### Option A — Docker Compose (Recommended)

Starts MongoDB 7, the Express API, and the Nginx-served React client:

```bash
docker compose up --build
```

- **Web App:** `http://localhost:3000`
- **API Server:** `http://localhost:5000`

### Option B — Local Development

1. **Configure environment variables** by copying [server/.env.example](server/.env.example) to `server/.env`:

   ```bash
   cp server/.env.example server/.env
   ```

   | Variable | Description | Default / Example |
   | --- | --- | --- |
   | `PORT` | Express HTTP listen port (matches Vite `/api` proxy target) | `5000` |
   | `MONGO_URI` | MongoDB connection string (required at startup) | `mongodb://127.0.0.1:27017/deploytrace` |
   | `JWT_SECRET` | Secret used to sign and verify JWTs (required at startup) | `replace-with-a-long-random-secret` |
   | `CLIENT_ORIGIN` | Allowed frontend origin for CORS (`CLIENT_URL` also supported as fallback) | `http://localhost:5173` |

2. **Install dependencies:**

   ```bash
   npm --prefix server install
   npm --prefix client install
   ```

3. **Run the API and client dev servers** (with MongoDB running locally on port `27017`):

   ```bash
   npm --prefix server run dev
   npm --prefix client run dev
   ```

   - **Web App (Vite):** `http://localhost:5173`
   - **API Server:** `http://localhost:5000`

---

## Try the Demo & Webhook in 60 Seconds

1. Open the web app (`http://localhost:3000` via Docker or `http://localhost:5173` locally) and switch to **Create Account** to register (minimum 8-character password).
2. On **Services & Dependencies**, click **Load Demo Scenario** to seed the 5-service chain and 5 deployments.
3. Click **Open Incident on api-gateway** in the demo banner, enter a title such as `Elevated 502 responses on api-gateway`, and submit.
4. Inspect the ranked suspects (`auth-service` at **78 pts**, `billing-service` at **65 pts**, `api-gateway` at **60 pts**), click **Start Investigating**, confirm `auth-service · v2.4.1` as the root cause, advance to **Mark Mitigated**, and click **Resolve Incident**.

### Test the Deployment Webhook Directly

Create a new service (e.g., `payments-worker`) on **Services & Dependencies**, copy the one-time raw API key from the reveal dialog, and send a deployment event:

**Bash (`curl`):**

```bash
curl -X POST "http://localhost:5000/api/webhooks/deployments" \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_RAW_API_KEY" \
  -d '{"version":"v1.0.0","environment":"production","tags":["config-change"],"linesChanged":42}'
```

**PowerShell (`Invoke-RestMethod`):**

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/webhooks/deployments" `
  -Headers @{ "x-api-key" = "YOUR_RAW_API_KEY" } `
  -ContentType "application/json" `
  -Body '{"version":"v1.0.0","environment":"production","tags":["config-change"],"linesChanged":42}'
```

---

## Testing & CI

The backend test suite comprises **8 Jest suites / 69 tests** run sequentially with `jest --runInBand`:

- **Unit & Controller Suites (7 suites / 59 tests):** `health.test.js` (2), `auth.test.js` (5), `services.test.js` (13), `webhooks.test.js` (8), `ranking.test.js` (12), `incidents.test.js` (11), and `errorHandler.test.js` (8).
- **Real-MongoDB Integration Suite (1 suite / 10 tests):** `server/tests/api.test.js` exercises the full Express + Mongoose stack via Supertest against an isolated database (`mongodb-memory-server` by default, or `TEST_MONGO_URI` when supplied).

```bash
# Run all 8 Jest suites (69 tests)
npm --prefix server test

# Build the production React bundle
npm --prefix client run build
```

**GitHub Actions CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)):** Runs on every push and pull request to `main` on `ubuntu-latest` with a `mongo:7` service container, executing `npm --prefix server test` (with `TEST_MONGO_URI=mongodb://127.0.0.1:27017/deploytrace_test`) followed by `npm --prefix client run build`.

---

## AI Tooling & Code0 Verification Log

- **Commit 2 — Planned Mode Architecture Review:** Audited generated plan before coding and caught 4 issues (`ref: 'User'` instead of `'Service'`, `createIndex()` vs schema `.index()`, routes in `server.js` vs `app.js`, missing `suspects`/`rootCause` fields and `err.statusCode` handling).
- **Commit 3 — JWT Auth Implementation:** Planned, implemented, and tested `auth.service.js`, `auth.controller.js`, `auth.routes.js`, `middleware/auth.js`, and `auth.test.js`.
- **Commit 5 — Static Code Graph Check (0 LLM requests):** Confirmed strict layered architecture (`routes → controllers → services → models`) with zero circular dependencies.
- **Commit 6 — Ranking Edge-Case Audit (`ranking.service.js`):** Caught a dangling-`dependsOn` bug in `getDependencyHops` and 5 missing unit-test cases; resolved in a dedicated fix commit.
- **Commit 7 — Atomic State Machine Audit (`incident.service.js`):** Verified status-before-candidate validation in `confirmRootCause` and `400 ROOT_CAUSE_REQUIRED` vs `409 INVALID_STATE_TRANSITION` disambiguation in `transitionIncidentStatus`.
- **Pre-CI Cross-Stack Audits (Client & Server):** Caught and fixed 4 frontend edge cases (`ObjectId` fallback in `resolveRootCauseLabel`, falsy `rootCause` guard in `MITIGATED`, future timestamp formatting, unused import) and 4 backend hardening gaps (`CLIENT_ORIGIN`/`CLIENT_URL` CORS alignment, startup `JWT_SECRET` & `PORT` validation, `11000` `apiKeyHash` redaction in `errorHandler.js`, and graceful `SIGINT`/`SIGTERM` shutdown).
