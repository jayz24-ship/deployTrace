# DeployTrace — Functional & Screen Specification

## 1. Product Overview

DeployTrace is an incident triage and deployment-correlation web application used by on-call and backend engineers to identify which recent code or configuration change likely caused a service outage. Engineers register their services and upstream dependencies to obtain per-service webhook keys that CI pipelines use to record deployments, and when a service degrades, they open an incident to automatically inspect upstream dependencies up to 2 hops away, rank eligible deployments from the prior 6 hours by risk and recency, trace factor-by-factor score breakdowns, confirm the root cause, and drive the incident through a forward-only resolution workflow in a single shared workspace.

---

## 2. Global Navigation & Session Requirements

- **Shared Workspace Model:** All signed-in engineers share one workspace containing the same registered services, deployment history, and incidents.
- **Unauthenticated Access Behavior:**
  - Any visitor who is not signed in and attempts to access a workspace destination (`Services`, `Incidents`, or `Incident Detail`) is automatically redirected to the `Authentication` screen.
  - Any unrecognized path redirects to `Services` (and therefore to `Authentication` if not signed in).
  - When an existing session is being verified on initial load, the application displays a session-restoration state (`"Restoring workspace session..."`) before rendering protected screens or redirecting.
  - If an active session expires or becomes invalid during any workspace action, the session is cleared immediately and the user is returned to the `Authentication` screen.
  - A signed-in user who navigates to the `Authentication` screen is automatically redirected to `Services`.
- **Top-Level Navigation (Shown on All Authenticated Screens):**
  - **Application Identity:** `DeployTrace` (navigates to `Services`).
  - **Primary Destinations:**
    - `Services` — manages registered services, dependency mappings, demo seeding, and webhook keys.
    - `Incidents` — lists recorded incidents and initiates new incident investigations.
    - The currently active destination is clearly indicated.
  - **Signed-In Identity:** Displays the currently signed-in engineer's email address.
  - **Sign-Out Action:** `Log Out` control clears the current session and redirects the user to the `Authentication` screen.

---

## 3. Complete Inventory of Screens & Overlays

### Main Screens
1. **Authentication Screen** — Sign in to an existing account or register a new engineer account.
2. **Services & Dependencies Screen** — View registered services and their dependencies, load the 5-service demo scenario, and launch service management flows.
3. **Incidents List Screen** — Browse all recorded incidents ordered by start time and launch new incidents.
4. **Incident Detail Screen** — Inspect ranked deployment suspects and score breakdowns, advance incident status, confirm root cause, and review the audit timeline.

### Secondary Overlays & Confirmation Flows
5. **Create / Edit Service Overlay** — Secondary flow on `Services & Dependencies` to register a new service or update an existing service's name and upstream dependencies.
6. **One-Time Webhook Key Reveal Overlay** — Secondary flow shown immediately and only once after creating a service to copy its raw webhook key and sample webhook command.
7. **Delete Service Confirmation Overlay** — Secondary confirmation flow on `Services & Dependencies` to confirm removing a service and cleaning up references.
8. **Open Incident Overlay** — Secondary flow on `Incidents List` (also reachable via the demo banner shortcut on `Services & Dependencies`) to open a new incident and trigger suspect ranking.

---

## 4. Detailed Breakdown for Every Screen & Overlay

### 4.1 Authentication Screen

- **Purpose:** Allows an engineer to sign in to an existing workspace account or create a new account to access DeployTrace.
- **Exact Data & Content Displayed:**
  - Product name: `DeployTrace`
  - Value proposition statement: `"Rank recent deployments and trace root causes during incidents."`
  - Mode selector with two options: `Sign In` (default) and `Create Account`
  - Form inputs: `Work Email` and `Password`
  - Password constraint hint (shown only in `Create Account` mode): `"Minimum 8 characters required."`
- **User Actions & Inputs:**
  - **Mode Switch (`Sign In` / `Create Account`):** Toggles between authentication and registration; switching modes clears any active error message.
  - **Work Email (Required):** Email address input; placeholder `"oncall@company.com"`. Trimmed of leading/trailing whitespace and matched case-insensitively.
  - **Password (Required):** Masked password input; minimum length of 8 characters.
  - **Submit Action:** Labeled `Sign In` (in sign-in mode) or `Create Account` (in registration mode). On success, navigates to `Services & Dependencies`.
- **Business Rules & Conditional States:**
  - **Submitting / Loading State:** Submit control is disabled and displays `"Signing in..."` or `"Creating account..."`.
  - **Client Validation State:** In `Create Account` mode, submitting a password shorter than 8 characters is blocked inline with `"Password must be at least 8 characters."`
  - **Invalid Credentials Error:** Submitting a non-existent email or wrong password in `Sign In` mode displays `"Invalid email or password"` without redirecting.
  - **Duplicate Account Error:** Attempting to register an email that already exists displays an error indicating the email is already registered (`"Duplicate value for email"`).
  - **Malformed Input Error:** Invalid email format or missing fields displays a validation error specifying the invalid field.

---

### 4.2 Services & Dependencies Screen

- **Purpose:** Central registry where engineers inspect all services and their upstream dependency chains, seed or reset the built-in demo scenario, and create, edit, or remove services.
- **Exact Data & Content Displayed:**
  - Screen heading: `Services & Dependencies`
  - Screen description: `"Register services, map upstream dependencies, and generate webhook API keys for CI deployments."`
  - Service collection sorted newest-created first (newly created services also appear at the top immediately). Each service entry shows:
    - Service `name`
    - Optional `Demo` status indicator when the service belongs to the seeded demo dataset
    - `Depends On` list: names of all upstream services this service depends on, or `"Leaf service (no dependencies)"` when it has none
    - Per-service actions: `Edit` and `Delete`
- **User Actions & Inputs:**
  - **Load Demo Scenario:** Seeds or resets all demo services and demo deployments (preserving any non-demo services, deployments, and incidents).
  - **New Service:** Opens the `Create / Edit Service Overlay` in creation mode.
  - **Edit (per service):** Opens the `Create / Edit Service Overlay` pre-populated with that service's current name and dependencies.
  - **Delete (per service):** Opens the `Delete Service Confirmation Overlay` for that service.
  - **Demo Banner Shortcut (`Open Incident on api-gateway`):** Navigates directly to `Incidents List` and automatically opens the `Open Incident Overlay` with `api-gateway` pre-selected.
  - **Dismiss Demo Summary / Dismiss Error:** Hides the respective banner.
- **Business Rules & Conditional States:**
  - **Loading State:** Displays `"Loading services..."` while the service list is fetched. During demo seeding, the `Load Demo Scenario` control is disabled and displays `"Loading Demo..."`.
  - **Empty State:** When zero services exist, displays `"No services registered yet"` along with guidance: `"Create your first service to receive a webhook API key, or click Load Demo Scenario to populate a realistic 5-service dependency graph."`
  - **Leaf Service State:** Any service with zero upstream dependencies explicitly displays `"Leaf service (no dependencies)"`.
  - **Demo Loaded Success Banner:** After loading the demo scenario, displays a dismissible summary: `"Demo scenario loaded: 5 services, 5 deployments seeded across the web-app → postgres-cluster chain."` alongside the `Open Incident on api-gateway` shortcut.
  - **Blocked Service Deletion Error State:** If the user attempts to delete a service referenced by any non-resolved incident (`OPEN`, `INVESTIGATING`, or `MITIGATED`), deletion is rejected and a dismissible error banner states: `'Cannot delete "<service name>": an active (non-resolved) incident still references this service. Resolve the incident first.'`
  - **General Error State:** Network or server failures display a dismissible error message above the list.

---

### 4.3 Create / Edit Service Overlay

- **Purpose:** Allows an engineer to register a new service (which generates a one-time webhook key) or update an existing service's name and upstream dependencies.
- **Exact Data & Content Displayed:**
  - Heading: `"Register Service"` (create mode) or `"Edit <service name>"` (edit mode)
  - Guidance copy: `"Register a service and select any services it depends on."` (create) or `"Update the service name or upstream dependencies."` (edit)
  - `Service Name` field
  - `Depends On` multi-selection list with live count indicator (`"<N> selected"`)
- **User Actions & Inputs:**
  - **Service Name (Required):** Text input, trimmed of whitespace, must be non-empty; placeholder `"e.g. api-gateway"`.
  - **Depends On (Optional):** Multi-select list of candidate services. Selecting or deselecting toggles inclusion in the service's dependency list.
  - **Save / Submit:** Labeled `Create Service` (create mode) or `Save Changes` (edit mode).
  - **Cancel / Close:** Discards unsaved input and closes the overlay.
- **Business Rules & Conditional States:**
  - **Self-Exclusion Rule:** When editing an existing service, that service is excluded from its own selectable `Depends On` list so a user cannot select the service as its own dependency.
  - **No Candidate Dependencies State:** When no other services exist to depend on, displays `"No other services registered yet. You can add dependencies later."`
  - **Submitting State:** Submit control is disabled and displays `"Saving..."`.
  - **Duplicate Name Error:** Submitting a service name that already exists displays an inline conflict error (`"Duplicate value for name"`).
  - **Validation Error:** Submitting an empty or whitespace-only name displays an inline validation error.
  - **Post-Create Transition:** Creating a service closes this overlay, prepends the service to `Services & Dependencies`, and immediately opens the `One-Time Webhook Key Reveal Overlay` with the newly generated key.
  - **Post-Edit Transition:** Saving edits updates the service in place and closes this overlay (no new API key is generated).

---

### 4.4 One-Time Webhook Key Reveal Overlay

- **Purpose:** Presents the newly generated secret webhook key and a ready-to-use webhook invocation example immediately after a service is created, because the raw key cannot be retrieved again later.
- **Exact Data & Content Displayed:**
  - Heading: `"Webhook Key for <service name>"`
  - Subtitle: `"One-time credential generated for deployment webhook ingestion."`
  - One-time security warning: `"Store this API key now. DeployTrace only stores its SHA-256 hash and will not show the raw key again."`
  - `Raw API Key`: Full 64-character hexadecimal secret key.
  - `Sample Webhook Request`: Pre-filled `curl` command targeting the deployment webhook endpoint with the generated `x-api-key` header and sample deployment payload (`version`, `environment`, `tags`, `linesChanged`).
- **User Actions & Inputs:**
  - **Copy Key:** Copies the raw API key to the system clipboard.
  - **Copy curl:** Copies the full sample `curl` snippet to the system clipboard.
  - **Done / Close:** Closes the overlay permanently; the raw key is no longer accessible afterward.
- **Business Rules & Conditional States:**
  - **One-Time-Only Guard:** Shown exclusively immediately following service creation; cannot be reopened from the services list later.
  - **Copy Confirmation State:** Clicking `Copy Key` or `Copy curl` temporarily changes that control's label to `Copied` for roughly 1.8 seconds before reverting.

---

### 4.5 Delete Service Confirmation Overlay

- **Purpose:** Confirms irreversible removal of a service and warns the user about dependency cleanup and active-incident restrictions.
- **Exact Data & Content Displayed:**
  - Heading: `"Delete <service name>?"`
  - Impact & rule explanation: `"This removes the service and cleans up references from other services' dependency lists. Services referenced by non-resolved incidents cannot be deleted."`
- **User Actions & Inputs:**
  - **Cancel / Close:** Aborts deletion and closes the overlay.
  - **Delete Service:** Confirms deletion of the service.
- **Business Rules & Conditional States:**
  - **Deleting State:** Both `Cancel` and `Delete Service` are disabled, and the confirm control displays `"Deleting..."`.
  - **Active Incident Guard:** Services referenced by any incident in `OPEN`, `INVESTIGATING`, or `MITIGATED` status cannot be deleted; attempting to confirm closes this overlay and displays the active-incident error banner on `Services & Dependencies`. Services referenced only by `RESOLVED` incidents can be deleted.
  - **Automatic Dependency Cleanup:** On successful deletion, the deleted service is removed from the list and automatically stripped from all remaining services' `Depends On` lists.

---

### 4.6 Incidents List Screen

- **Purpose:** Gives engineers an overview of all recorded incidents, their current workflow status, top suspect score, and confirmed root cause status, and provides entry into opening new incidents or investigating existing ones.
- **Exact Data & Content Displayed:**
  - Screen heading: `Incidents`
  - Screen description: `"Open incidents against a failing service to inspect ranked deployment suspects and confirm root cause."`
  - Incident list sorted chronologically by `startedAt` descending (most recently started incident first). Each incident item displays:
    - Status indicator: `OPEN`, `INVESTIGATING`, `MITIGATED`, or `RESOLVED`
    - Failing service name
    - Optional `Demo` indicator when the incident is flagged as demo data
    - Incident `title`
    - Start timestamp shown both as relative time (e.g., `"Started 14m ago"`, `"just now"`, `"2h 10m ago"`, `"3d ago"`) and formatted date/time
    - Top suspect score indicator: `"<score> pts"` (always in points, never percentages) if one or more suspects were found, or `"No suspects"` if zero suspects matched
    - Root cause status: human-readable confirmed cause (`"<serviceName> · <version>"` or `"Not caused by a deploy"`) when set, or `"Root cause pending"` when unset
- **User Actions & Inputs:**
  - **Open Incident:** Opens the `Open Incident Overlay`.
  - **Select Incident:** Clicking any incident item navigates to its `Incident Detail Screen`.
- **Business Rules & Conditional States:**
  - **Loading State:** Displays `"Loading incidents..."` while incidents and services are fetched.
  - **Empty State:** When zero incidents exist, displays `"No incidents recorded"` and `"Open an incident when a service degrades to rank recent deployments across its upstream dependency chain."`
  - **Error State:** Displays an error banner if loading incidents or services fails.
  - **Auto-Open via Demo Shortcut:** When navigated to with pre-selected service parameters from the demo banner, automatically opens the `Open Incident Overlay` with that service selected; closing the overlay clears those parameters.

---

### 4.7 Open Incident Overlay

- **Purpose:** Allows an engineer to report an incident against a failing service and immediately rank eligible deployments from the prior 6 hours across 0–2 upstream dependency hops.
- **Exact Data & Content Displayed:**
  - Heading: `"Open Incident"`
  - Explanation: `"DeployTrace will inspect upstream dependencies within 2 hops and rank deployments from the prior 6 hours."`
  - Form inputs: `Incident Title`, `Failing Service`, and `Started At (Optional)`
- **User Actions & Inputs:**
  - **Incident Title (Required):** Text input, trimmed of whitespace, must be non-empty; placeholder `"e.g. Elevated 502 responses on api-gateway"`.
  - **Failing Service (Required):** Single-select list of all registered services. Pre-selected when launched from the demo shortcut; otherwise defaults to the first registered service.
  - **Started At (Optional):** Local date-and-time picker, pre-filled with the current local date and time when the overlay opens.
  - **Use server time:** Action shown whenever `Started At` has a value; clears the timestamp input so the backend defaults `startedAt` to current server time upon submission.
  - **Open Incident (Submit):** Creates the incident, persists the ranked suspects snapshot, and navigates directly to the new `Incident Detail Screen`.
  - **Cancel / Close:** Closes the overlay without creating an incident.
- **Business Rules & Conditional States:**
  - **No Registered Services State:** If zero services are registered, the service selector is disabled with `"No services registered"`, and the `Open Incident` submit control is disabled.
  - **Submitting State:** Submit control is disabled and displays `"Ranking suspects..."`.
  - **Invalid Date/Time Error:** If the user enters an unparseable timestamp, submission stops with `"Please enter a valid incident start time."`
  - **Validation / Not Found Error:** Missing title, missing service, or referencing a non-existent service displays an inline error alert inside the overlay.

---

### 4.8 Incident Detail Screen

- **Purpose:** Primary triage workspace where engineers inspect ranked deployment suspects and their point breakdowns, advance the incident through its forward-only lifecycle, confirm the root cause, and audit every status and root-cause change on the timeline.
- **Exact Data & Content Displayed:**
  - **Navigation:** `Back to Incidents` link returning to `Incidents List`.
  - **Incident Summary:**
    - Status indicator (`OPEN`, `INVESTIGATING`, `MITIGATED`, `RESOLVED`)
    - Failing service name
    - Optional `Demo` indicator
    - Incident `title`
    - Timing metadata: `"Opened <relative time>"` and formatted `startedAt` date/time
    - Confirmed root cause summary (shown only once set): `"Root cause: <human-readable label>"` where deployment causes display as `"<serviceName> · <version>"` and non-deploy causes display as `"Not caused by a deploy"`
  - **Ranked Deployment Suspects:**
    - Section heading: `Ranked Deployment Suspects`
    - Summary count: `"<N> candidate · 6h lookback"` or `"<N> candidates · 6h lookback"`
    - Snapshot list ordered by total score descending (tie-broken by most recent deployment timestamp). Each suspect displays:
      - Rank number (`#1`, `#2`, `#3`, ...)
      - Service name (`serviceName`)
      - Deployment version (`version`)
      - Deployment environment (`environment`, e.g., `production`)
      - Optional `"Confirmed Cause"` indicator when this suspect matches the incident's confirmed root cause
      - Timing: `"Deployed <Xm or Xh Ym> before incident"` and formatted `deployedAt` date/time
      - Total score in points (`"<score> pts"`, max 95 pts; never shown as a percentage)
    - Expandable/collapsible `Score Breakdown` per suspect (rank `#1` expanded by default):
      - Individual scoring factors (`<factor label>` and `+<points> pts`):
        - `Recency (<N>m before)`: `round(40 × (1 − minutesBefore / 360))` (0 to 40 pts)
        - Proximity (mutually exclusive): `Failing service` (+30 pts), `Direct dependency (1 hop)` (+15 pts), or `Transitive dependency (2 hops)` (+5 pts)
        - Risk (counted at most once even if multiple apply): `Risk (<comma-separated reasons>)` (+15 pts), where reasons include `db-migration`, `config-change`, and `>500 lines`
        - Environment (when production): `Production environment` (+10 pts)
      - Total row: `Total Suspect Score` = `"<score> pts"`
  - **Root Cause Confirmation:**
    - Section heading: `Root Cause Confirmation`
    - Lock/status label when non-editable: `Locked` (in `OPEN`) or `Finalized` (in `RESOLVED`)
    - Current selection banner (when editable and already set): `"Current root cause: <human-readable label>"`
    - Radio options (when editable): every ranked suspect labeled `"#<rank> <serviceName> <version>"` with `"<score> pts"`, followed by `"Not caused by a deploy"`
    - Read-only finalized view (when `RESOLVED`): `"Confirmed Root Cause"` with the human-readable cause label
  - **Incident Timeline:**
    - Section heading: `Incident Timeline`
    - Chronological list of recorded events, each displaying:
      - Action description (e.g., `"Incident opened"`, `"Status changed from OPEN to INVESTIGATING"`, `"Root cause confirmed: <cause>"`)
      - User email and formatted timestamp
- **User Actions & Inputs:**
  - **Back to Incidents:** Navigates to `Incidents List`.
  - **Advance Incident Status (Forward-Only):**
    - From `OPEN` → `Start Investigating` (transitions to `INVESTIGATING`)
    - From `INVESTIGATING` → `Mark Mitigated` (transitions to `MITIGATED`)
    - From `MITIGATED` → `Resolve Incident` (transitions to `RESOLVED`)
    - In `RESOLVED` → no action available; shows `"Incident Resolved"`
  - **Expand / Collapse Suspect Breakdown:** Toggles visibility of the factor-by-factor `Score Breakdown` for any suspect.
  - **Select Root Cause & Confirm Root Cause (Available only in `INVESTIGATING` or `MITIGATED`):** Selects one ranked suspect or `"Not caused by a deploy"` and submits via `Confirm Root Cause`.
- **Business Rules & Conditional States:**
  - **Loading State:** Displays `"Loading incident details..."`.
  - **Not Found / Load Error State:** Shows `Back to Incidents` link and `"Incident not found."` (or the server error message).
  - **Empty Suspects State:** When no eligible deployments occurred within 6 hours before `startedAt` across 0–2 hops (deployments after `startedAt`, older than 6 hours, ≥3 hops away, or on reverse dependents are excluded), displays: `"No eligible deployments found within the 6-hour lookback window."` and `"Check whether deployments were recorded for this service or its 1–2 hop dependencies prior to incident start."`
  - **Empty Timeline State:** Displays `"No timeline entries recorded yet."` if empty.
  - **Forward-Only State Machine Guard:** Status progression is strictly `OPEN → INVESTIGATING → MITIGATED → RESOLVED`; skipping states or moving backward is disallowed. While updating, the transition control displays `"Updating..."` and is disabled.
  - **Root Cause Permission Guards:**
    - In `OPEN`: Root cause selection is locked; displays `"Advance status to INVESTIGATING before confirming a root cause."`
    - In `INVESTIGATING` or `MITIGATED`: Root cause selection is editable. When no root cause is saved yet, selection defaults to suspect `#1` (or `"Not caused by a deploy"` if there are no suspects). Users can save or update the root cause; while saving, the button displays `"Saving root cause..."`, and on success displays `"Root cause saved."`
    - In `RESOLVED`: Root cause selection is locked as `Finalized` and displayed read-only.
  - **Resolve Guard:** In `MITIGATED`, if `rootCause` has not been confirmed yet, the `Resolve Incident` action is disabled and displays the helper hint `"Confirm a root cause before resolving"`.
  - **Audit Trail Rule:** Opening the incident, every status transition, and every root-cause confirmation automatically appends an entry to `Incident Timeline` with the acting engineer's email and timestamp.

---

## 5. Realistic Domain Sample Data

Use the following realistic scenario data when populating screens (matches the built-in DeployTrace demo scenario):

### Sample Signed-In Engineer
- Email: `oncall@deploytrace.dev`

### Sample 5-Service Dependency Chain
*(Each arrow means "depends on".)*
- `web-app` → depends on `api-gateway` (Demo)
- `api-gateway` → depends on `auth-service` (Demo)
- `auth-service` → depends on `billing-service` (Demo)
- `billing-service` → depends on `postgres-cluster` (Demo)
- `postgres-cluster` → `Leaf service (no dependencies)` (Demo)

### Sample One-Time Webhook Key & Curl Command
- Service: `payments-worker`
- Raw API Key: `9f4c8e21a7b05d3f6e1c4a8290d7b5e31a6c8f2049d1e7b3a5c2f8041d6e9a32`
- Sample Webhook Request:
```text
curl -X POST "https://deploytrace.example.com/api/webhooks/deployments" \
  -H "Content-Type: application/json" \
  -H "x-api-key: 9f4c8e21a7b05d3f6e1c4a8290d7b5e31a6c8f2049d1e7b3a5c2f8041d6e9a32" \
  -d '{"version":"v1.0.0","environment":"production","tags":["config-change"],"linesChanged":42}'
```

### Sample Incident & Ranked Suspects (Opened on `api-gateway`)
- **Incident Title:** `Elevated 502 responses on api-gateway`
- **Failing Service:** `api-gateway`
- **Status:** `INVESTIGATING`
- **Started:** `just now` (e.g., `Dec 17, 09:45 PM`)
- **Ranked Suspects (3 candidates · 6h lookback):**
  1. **#1 `auth-service` `v2.4.1` (`production`) — `78 pts`**
     - Deployed `14m before incident`
     - Score Breakdown:
       - `Recency (14m before)` → `+38 pts`
       - `Direct dependency (1 hop)` → `+15 pts`
       - `Risk (config-change)` → `+15 pts`
       - `Production environment` → `+10 pts`
       - `Total Suspect Score` → `78 pts`
  2. **#2 `billing-service` `v1.8.0` (`production`) — `65 pts`**
     - Deployed `45m before incident`
     - Score Breakdown:
       - `Recency (45m before)` → `+35 pts`
       - `Transitive dependency (2 hops)` → `+5 pts`
       - `Risk (db-migration)` → `+15 pts`
       - `Production environment` → `+10 pts`
       - `Total Suspect Score` → `65 pts`
  3. **#3 `api-gateway` `v3.1.0` (`production`) — `60 pts`**
     - Deployed `3h before incident`
     - Score Breakdown:
       - `Recency (180m before)` → `+20 pts`
       - `Failing service` → `+30 pts`
       - `Production environment` → `+10 pts`
       - `Total Suspect Score` → `60 pts`
- *(Excluded from suspects in this scenario: `postgres-cluster` `v15.4.2` deployed 30m prior because it is 3 hops away, and `web-app` `v5.0.3` deployed 10m prior because it depends on `api-gateway` rather than vice versa.)*

### Sample Incident List Items
1. `Elevated 502 responses on api-gateway` | Service: `api-gateway` | Status: `INVESTIGATING` | Top Score: `78 pts` | Root Cause: `Root cause pending` | `Started 14m ago · Dec 17, 09:45 PM`
2. `Checkout webhook latency spike` | Service: `billing-service` | Status: `RESOLVED` | Top Score: `65 pts` | Root Cause: `billing-service · v1.8.0` | `Started 4h 20m ago · Dec 17, 05:25 PM`
3. `Health check timeout on edge proxy` | Service: `web-app` | Status: `MITIGATED` | Top Score: `No suspects` | Root Cause: `Not caused by a deploy` | `Started 1d ago · Dec 16, 08:10 PM`

### Sample Incident Timeline
1. `Root cause confirmed: auth-service · v2.4.1` — `oncall@deploytrace.dev · Dec 17, 09:51 PM`
2. `Status changed from OPEN to INVESTIGATING` — `oncall@deploytrace.dev · Dec 17, 09:47 PM`
3. `Incident opened` — `oncall@deploytrace.dev · Dec 17, 09:45 PM`

---

## 6. Self-Contained Per-Screen Stitch Prompts

Copy any prompt below directly into Google Stitch to design each screen cohesively while keeping every prompt completely self-contained.

### Prompt 1: Authentication Screen
> Design the **Authentication** screen for **DeployTrace**, a web application used by on-call and backend engineers to trace deployment root causes during production incidents.
>
> **Context & Access:** Unauthenticated visitors land here (and expired sessions redirect here). No global workspace navigation is shown on this screen.
>
> **Content & Actions Required:**
> - Product title `DeployTrace` and subtitle: `"Rank recent deployments and trace root causes during incidents."`
> - A mode toggle between `Sign In` (default) and `Create Account`.
> - Form fields: `Work Email` (required, placeholder `oncall@company.com`) and `Password` (required, minimum 8 characters). In `Create Account` mode, show `"Minimum 8 characters required."` below the password input.
> - Primary submit action labeled `Sign In` or `Create Account` (shows `"Signing in..."` or `"Creating account..."` while submitting).
> - Include an error alert region for invalid credentials (`"Invalid email or password"`), short password in registration (`"Password must be at least 8 characters."`), or duplicate email registration.

### Prompt 2: Services & Dependencies Screen (+ Secondary Overlays)
> Design the **Services & Dependencies** screen (and its secondary flows) for **DeployTrace**, an incident triage and deployment-correlation web app for on-call and backend engineers.
>
> **Global Navigation & Session:** Include global navigation with `DeployTrace`, primary links `Services` (active) and `Incidents`, the signed-in engineer's email (`oncall@deploytrace.dev`), and a `Log Out` action.
>
> **Main Screen Content & Actions:**
> - Heading `Services & Dependencies` and subtitle: `"Register services, map upstream dependencies, and generate webhook API keys for CI deployments."`
> - Top-level actions: `Load Demo Scenario` and `New Service`.
> - Dismissible post-demo banner: `"Demo scenario loaded: 5 services, 5 deployments seeded across the web-app → postgres-cluster chain."` with an `Open Incident on api-gateway` shortcut action and a dismiss control.
> - Dismissible error banner supporting blocked deletion errors (`'Cannot delete "auth-service": an active (non-resolved) incident still references this service. Resolve the incident first.'`).
> - Service list (newest first) showing each service's `name`, optional `Demo` indicator, upstream `Depends On` service names (or `"Leaf service (no dependencies)"`), and `Edit` / `Delete` actions.
> - Realistic sample rows: `web-app` (depends on `api-gateway`), `api-gateway` (depends on `auth-service`), `auth-service` (depends on `billing-service`), `billing-service` (depends on `postgres-cluster`), `postgres-cluster` (`Leaf service (no dependencies)`), all marked `Demo`.
> - Also support empty state (`"No services registered yet"`) and loading state (`"Loading services..."`).
>
> **Secondary Overlays Needed for This Screen:**
> 1. **Create / Edit Service Overlay:** Title `Register Service` or `Edit <name>`, required `Service Name` input (`e.g. api-gateway`), optional multi-select `Depends On` checklist with `"<N> selected"` count (excluding the service itself when editing), `Cancel`, and `Create Service` / `Save Changes`.
> 2. **One-Time Webhook Key Reveal Overlay:** Shown once after creating a service. Title `Webhook Key for payments-worker`, warning `"Store this API key now. DeployTrace only stores its SHA-256 hash and will not show the raw key again."`, `Raw API Key` value with `Copy Key` (`Copied` feedback), `Sample Webhook Request` `curl` command with `Copy curl`, and `Done`.
> 3. **Delete Service Confirmation Overlay:** Title `Delete <name>?`, explanation that dependency references will be cleaned up and services referenced by non-resolved incidents cannot be deleted, plus `Cancel` and `Delete Service`.

### Prompt 3: Incidents List Screen (+ Open Incident Overlay)
> Design the **Incidents List** screen (and its Open Incident overlay) for **DeployTrace**, an incident triage and deployment-correlation web app for on-call and backend engineers.
>
> **Global Navigation & Session:** Include global navigation with `DeployTrace`, primary links `Services` and `Incidents` (active), the signed-in engineer's email (`oncall@deploytrace.dev`), and a `Log Out` action.
>
> **Main Screen Content & Actions:**
> - Heading `Incidents` and subtitle: `"Open incidents against a failing service to inspect ranked deployment suspects and confirm root cause."`
> - Primary action: `Open Incident`.
> - List of incidents sorted newest-started first. Each item navigates to `Incident Detail` and displays: workflow status (`OPEN`, `INVESTIGATING`, `MITIGATED`, or `RESOLVED`), failing service name, optional `Demo` indicator, incident `title`, start time (`Started 14m ago · Dec 17, 09:45 PM`), top suspect score in points (`78 pts`, never percentages; or `No suspects`), and human-readable root cause (`auth-service · v2.4.1`, `Not caused by a deploy`, or `Root cause pending`).
> - Realistic sample items:
>   - `Elevated 502 responses on api-gateway` | `api-gateway` | `INVESTIGATING` | `Demo` | `78 pts` | `Root cause pending` | `Started 14m ago · Dec 17, 09:45 PM`
>   - `Checkout webhook latency spike` | `billing-service` | `RESOLVED` | `65 pts` | `billing-service · v1.8.0` | `Started 4h 20m ago · Dec 17, 05:25 PM`
>   - `Health check timeout on edge proxy` | `web-app` | `MITIGATED` | `No suspects` | `Not caused by a deploy` | `Started 1d ago · Dec 16, 08:10 PM`
> - Support loading state (`"Loading incidents..."`) and empty state (`"No incidents recorded"`).
>
> **Secondary Overlay Needed for This Screen:**
> - **Open Incident Overlay:** Title `Open Incident`, helper text `"DeployTrace will inspect upstream dependencies within 2 hops and rank deployments from the prior 6 hours."`, required `Incident Title` input (`e.g. Elevated 502 responses on api-gateway`), required `Failing Service` selector, optional `Started At (Optional)` date-time input defaulting to now with a `Use server time` clear action, `Cancel`, and `Open Incident` (shows `"Ranking suspects..."` while submitting).

### Prompt 4: Incident Detail Screen
> Design the **Incident Detail** screen for **DeployTrace**, an incident triage and deployment-correlation web app for on-call and backend engineers.
>
> **Global Navigation & Session:** Include global navigation with `DeployTrace`, primary links `Services` and `Incidents` (active), the signed-in engineer's email (`oncall@deploytrace.dev`), and a `Log Out` action.
>
> **Main Screen Content & Actions:**
> - **Back Navigation:** `Back to Incidents` link.
> - **Incident Summary:** Status (`OPEN`, `INVESTIGATING`, `MITIGATED`, or `RESOLVED`), failing service (`api-gateway`), optional `Demo` indicator, title (`Elevated 502 responses on api-gateway`), timing (`Opened 14m ago · Dec 17, 09:45 PM`), confirmed root cause summary when set (`Root cause: auth-service · v2.4.1`), and the forward-only status progression action (`OPEN` → `Start Investigating`, `INVESTIGATING` → `Mark Mitigated`, `MITIGATED` → `Resolve Incident`, `RESOLVED` → read-only `Incident Resolved`). In `MITIGATED`, if root cause is unset, `Resolve Incident` is disabled with hint `"Confirm a root cause before resolving"`.
> - **Ranked Deployment Suspects (`3 candidates · 6h lookback`):** Ranked list ordered by score descending (points `pts`, max 95, never percentages), with expandable/collapsible `Score Breakdown` (rank `#1` expanded by default). Realistic sample suspects:
>   - `#1 auth-service v2.4.1 (production) — 78 pts · Deployed 14m before incident`: `Recency (14m before)` `+38 pts`, `Direct dependency (1 hop)` `+15 pts`, `Risk (config-change)` `+15 pts`, `Production environment` `+10 pts`, `Total Suspect Score` `78 pts`. (If confirmed, show `Confirmed Cause` indicator.)
>   - `#2 billing-service v1.8.0 (production) — 65 pts · Deployed 45m before incident`: `Recency (45m before)` `+35 pts`, `Transitive dependency (2 hops)` `+5 pts`, `Risk (db-migration)` `+15 pts`, `Production environment` `+10 pts`, `Total Suspect Score` `65 pts`.
>   - `#3 api-gateway v3.1.0 (production) — 60 pts · Deployed 3h before incident`: `Recency (180m before)` `+20 pts`, `Failing service` `+30 pts`, `Production environment` `+10 pts`, `Total Suspect Score` `60 pts`.
>   - Support empty state: `"No eligible deployments found within the 6-hour lookback window."`
> - **Root Cause Confirmation:** Must clearly represent all 3 status-gated states:
>   - `OPEN`: `Locked` — `"Advance status to INVESTIGATING before confirming a root cause."`
>   - `INVESTIGATING` or `MITIGATED`: Editable single-choice selection of ranked suspects (`#1 auth-service v2.4.1` `78 pts`, etc.) plus `"Not caused by a deploy"`, optional `"Current root cause: ..."` indicator, `Confirm Root Cause` submit action, and `"Root cause saved."` feedback.
>   - `RESOLVED`: `Finalized` — read-only `"Confirmed Root Cause"` display.
> - **Incident Timeline:** Chronological audit log showing action, user email, and timestamp (e.g., `Status changed from OPEN to INVESTIGATING · oncall@deploytrace.dev · Dec 17, 09:47 PM` and `Incident opened · oncall@deploytrace.dev · Dec 17, 09:45 PM`).
