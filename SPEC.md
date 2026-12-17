# DeployTrace: Final Build Spec (v1)

**Jay Gahine**

## Problem & Workflow

When a service breaks, engineers lose time working out which recent change caused it. DeployTrace records deployments, ranks the likely suspects for an incident, and explains why each one ranked where it did.

1. Register services and what each depends on (receive a one-time webhook API key).
2. CI (or the seed script) reports deployments through the webhook.
3. Open an incident against the failing service.
4. Review ranked suspects with their score breakdown.
5. Confirm the root cause and resolve the incident.

## Features

* JWT login (one shared workspace)
* Service CRUD with a dependency list and one-time API key reveal dialog
* Deployment webhook with per-service API key (SHA-256 hashed, $O(1)$ lookup)
* Ranked suspects with score pills and factor breakdown
* Incident timeline and forward-only state machine
* Load Demo Scenario button and matching seed script

**Out of scope:** Kubernetes integration, microservices, AI chatbot, roles/RBAC, and notifications.

## Architecture

React (Vite) client → Express REST API → MongoDB (Mongoose).

```text
server/src/  routes/ controllers/ services/ models/ middleware/ utils/
server/tests/
client/src/  pages/ components/ api/ hooks/

```

Keep graph traversal and scoring as **pure functions** in `services/`, so they can be unit-tested without a database.

## Data Models

| Model | Key Fields & Indexes |
| --- | --- |
| **User** | `email` (unique), `passwordHash` (bcrypt) |
| **Service** | `name` (unique), `dependsOn[]` (ObjectId refs), `apiKeyHash` (unique index, SHA-256), `isDemo` |
| **Deployment** | `serviceId`, `version`, `environment`, `tags[]`, `linesChanged`, `deployedAt`, `isDemo` |
| **Incident** | `title`, `serviceId`, `status`, `startedAt`, `suspects[]` (score + factors snapshot), `rootCause`, `timeline[]`, `isDemo` |

* **Indexes:** `{ serviceId: 1, deployedAt: -1 }` on `Deployment`; unique index on `Service.apiKeyHash`.
* **API Key Generation:** Generate with `crypto.randomBytes(32).toString('hex')`, store only the SHA-256 hex digest in `apiKeyHash`, and return the raw key **once** in the `POST /api/services` response.
* **Deletion Hygiene:** `DELETE /api/services/:id` blocks deletion if referenced by an active incident (or returns `409 Conflict`), and `$pull`s the deleted ID from all other services' `dependsOn` arrays.

## Suspect Ranking

Start at the failing service and run **BFS** along `dependsOn` with a `visited` set and maximum depth 2. **Mark nodes as `visited` when enqueuing** (not when popping) so diamond graphs (`A → B → D` and `A → D`) lock in the shortest hop distance.

Consider deployments from the 6 hours before `incident.startedAt`. Ignore later ones.

| Factor | Points |
| --- | --- |
| Recency | `round(40 × (1 − minutesBefore / 360))` |
| Failing service itself | `+30` |
| Dependency: 1 hop / 2 hops | `+15` / `+5` |
| Risk: `db-migration`, `config-change`, or `linesChanged > 500` (counted once) | `+15` |
| Production environment | `+10` |

* **Max score:** 95. Display totals as points, not percentages.
* **Tie-breaker:** More recent `deployedAt`.
* **Snapshot:** Persist the ranked `suspects[]` breakdown on the `Incident` document at creation time.

## Incident States

`OPEN → INVESTIGATING → MITIGATED → RESOLVED` (forward-only).

* The API verifies the current status inside the same atomic MongoDB update (`findOneAndUpdate`) that transitions it.
* **Confirm Root Cause** is allowed only in `INVESTIGATING` or `MITIGATED` (select a suspect or `"Not caused by a deploy"`).
* Transitioning to `RESOLVED` requires `rootCause` to be set.
* Every state change or root-cause confirmation appends a `timeline[]` entry with user and timestamp.

## API

| Method & Path | Purpose |
| --- | --- |
| `POST /api/auth/register`, `/login` | Accounts (JWT) |
| `GET, POST /api/services` | List and create (returns raw `apiKey` once on `POST`) |
| `PATCH, DELETE /api/services/:id` | Edit and remove (cleans up `dependsOn` refs) |
| `POST /api/webhooks/deployments` | Record a deploy (`x-api-key` → SHA-256 lookup) |
| `GET, POST /api/incidents` | List and open (accepts optional ISO `startedAt`, defaults to `Date.now()`) |
| `GET /api/incidents/:id` | Suspects snapshot and timeline |
| `PATCH /api/incidents/:id/status` | Atomic forward transition |
| `PATCH /api/incidents/:id/root-cause` | Confirm cause (`INVESTIGATING` / `MITIGATED` only) |
| `POST /api/demo/load` | Wipe `isDemo: true` in order (`Incident → Deployment → Service`), then re-seed |

Validate every request body with **Zod** and return one consistent error shape via centralized Express error middleware.

## Demo Scenario

Chain: `web-app → api-gateway → auth-service → billing-service → postgres-cluster` (each arrow means "depends on"). Incident is opened on `api-gateway`, all deploys in `production`, timestamps relative to `now`.

| Deploy | Before Incident | Risk Tag | Expected Score |
| --- | --- | --- | --- |
| `auth-service` | 14 min | `config-change` | `38 + 15 + 15 + 10 = 78` |
| `billing-service` | 45 min | `db-migration` | `35 + 5 + 15 + 10 = 65` |
| `api-gateway` | 180 min | none | `20 + 30 + 0 + 10 = 60` |
| `postgres-cluster` | 30 min | none | excluded (3 hops) |
| `web-app` | 10 min | none | excluded (reverse direction) |

## Tests

* **Unit (pure functions):** cyclic graph terminates, diamond graph takes shortest hop, depth limit holds, each scoring factor, 6-hour boundary, later deploys excluded.
* **API (Supertest):** auth failure, bad webhook key, invalid Zod body, skipped state transition, resolve without root cause, custom `startedAt` boundary test, demo reset preserves non-demo records.
* **Manual:** load demo twice, run one incident to `RESOLVED`.

## Three-Day Plan

1. **Day 1:** Auth, models, service CRUD (SHA-256 API key + cleanup), webhook, seed script. *(Log Code0 tasks 1–2 as you build.)*
2. **Day 2:** Pure-function traversal/scoring + unit tests, incident state machine, React UI (including one-time API key dialog). *(Log Code0 tasks 3–4 as you build.)*
3. **Day 3:** Supertest API suite, minimal `docker-compose.yml` (Mongo + API + Vite build), GitHub Actions CI, deployment, screenshots, README polish. Submit with hours to spare.

## README & Code0 Log

Include description, features, stack, architecture diagram, setup/run steps, screenshots/GIF, and **known limitations** (scores are a heuristic, one shared workspace, manual dependency entry).

For 3–5 **Code0** tasks, log in real time: *what you asked → what it produced → what you independently verified → what you corrected → final outcome*.