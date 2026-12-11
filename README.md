# BugDesk

BugDesk tracks projects and issues for a signed-in reporter. The React interface includes an overview, project management, a searchable issue list, an issue drawer, issue details with activity history, and a four-column Kanban board. The source designs are in `stitch_ui/`. See [development and verification status](DEVELOPMENT.md) for remaining work.

## Run locally

Use Node 24 and npm from the repository root.

1. Run `npm ci`.
2. For a new workspace, copy `server/.env.example` to `server/.env`. Set the Atlas URI, database name and a random JWT signing secret of at least 32 characters. This workspace already has an ignored environment file.
3. Add the backend machine's current outbound IPv4 address to the Atlas project access list. The database user needs read, write, collection creation and index creation permissions on `bugdesk_db`.
4. Run `npm run db:ping`, then `npm run dev`. Open the local URL printed by Vite. The default API port is 4000. If changing it, update the Vite proxy as well.
5. Register, create a project, report an issue, change its status on the board and check its activity history and the overview.

`npm run build` creates the frontend bundle in `client/dist`. `npm test` runs HTTP health tests and starts a disposable local MongoDB replica set for integration testing. The first integration run downloads a MongoDB server binary. The test supplies its own connection URI and signing key.

## Architecture

The browser sends same-origin requests to `/api`. Vite proxies development requests to Express on loopback. Express reads the session cookie, verifies its signature and expiration and resolves the user. The server stores bcrypt password hashes and issues an eight-hour HTTP-only, same-site cookie. Logout clears that browser cookie.

Mongoose binds four models to one connection. Users have unique normalized emails. Projects store their owner and issue count. Issues store a unique display ID, project, reporter, status and activity entries. A counter allocates sequential issue numbers. Startup creates collections and declared indexes before opening the HTTP listener.

Creating an issue increments the project count, advances the counter and inserts the issue in one transaction. Deleting an issue decrements the same project count in its transaction. A project deletion matches its owner and a zero count in one write. Contention therefore occurs on the project document, and transaction retries recheck whether the project exists. The dashboard groups the signed-in reporter's current issues by status and selects their five latest issues.

## API

All paths below use the `/api` prefix. Requests with bodies use JSON. Private routes require the session cookie. Project routes accept the project document ID. Issue routes accept the human-readable ID.

| Method | Path | Input or result |
| --- | --- | --- |
| GET | /health | Live MongoDB ping, 200 when available or 503 on failure after startup |
| POST | /auth/register | name, email, password. Creates user and sets session cookie |
| POST | /auth/login | email, password. Returns user profile and sets cookie |
| GET | /auth/me | Current user's id, name and email |
| POST | /auth/logout | Clears browser cookie, 204 |
| GET, POST | /projects | List owned projects or create one with name and optional description |
| GET, PATCH, DELETE | /projects/:id | Read, change name or description, or delete an empty project |
| GET | /issues | Optional q, project, priority, status, category and sort=oldest. Default order is newest first |
| POST | /issues | Required project, title, description and category. Optional priority, status and technical fields |
| GET, PATCH, DELETE | /issues/:issueId | Read details with history, edit issue fields or delete |
| GET | /dashboard | Counts by status, total issue count and latest five issues |

Statuses are Open, In Progress, Testing and Resolved. Priorities are Low, Medium, High and Critical. Categories are Frontend, Backend, Database, UI/UX, Performance and Other. Technical fields are stepsToReproduce, expectedBehavior and actualBehavior. Updates preserve project and reporter. Resolving sets resolvedAt and reopening clears it. The activity entry preserves the previous value.

The API returns 400 for invalid issue and project fields, 401 for a missing or invalid session, 404 for inaccessible records and 409 for duplicate email or nonempty project deletion. Successful creation returns 201 and deletion returns 204.

## Interview walkthrough

- Demonstrate a status change from the board, refresh, then inspect the issue's activity and dashboard counts. Explain which request persisted the new status.
- Trace ownership from the HTTP-only cookie to the owner or reporter condition in the database query. Explain why checking only the browser route would leave the API exposed.
- Explain the deletion race using two requests to an empty project. Identify the shared project document and the two legal outcomes covered by the isolated integration test.
- Explain why a successful DNS lookup, TLS handshake, authenticated driver command and HTTP health response are separate milestones. Use the actual results in the checklist.
- Review the four reserved Code0 activities and discuss only suggestions you actually evaluated.

## Analytics

Open Analytics in the sidebar, or select a project name for its details. GET /api/analytics accepts days (7, 30 or 90), project (optional owned project ID), and cohort (all or period). The dashboard and project details show current inventory across all dates. Their period selector controls the activity chart and sparklines. On Analytics, inventory measures cover issues created in the selected window. Activity charts count events on their actual UTC dates, including resolutions of older issues and repeated resolutions after reopening. Deleting an issue removes its events from these reports. Average resolution time uses elapsed hours from creation to latest resolution for currently resolved issues with a timestamp. All rates use the scoped issue count as denominator.

## Populate a development workspace

The optional fictional demonstration dataset contains 128 individually authored engineering issues across Nexus Commerce (28), AuthGuard (22), Pulse Analytics (20), CloudSync (18), PayFlow (24) and DevPortal (16). Dates are relative to the seed run and span roughly three months. Activity records describe fictional workflow transitions and use the selected account as reporter and actor. Statuses, priorities, completion rates and charts are read by the same APIs as user-created work.

From the repository root, run:

~~~sh
npm run seed:workspace -w server
~~~

The command uses the ignored server/.env and requires bugdesk_db. It selects the sole existing account. For a database with multiple users, pass an existing BugDesk user document ID using npm run seed:workspace -w server -- --owner <user-object-id>. No password or registration is needed. One transaction reserves issue numbers from the application counter and inserts the projects and issues. Stable per-owner project IDs make a repeat run a no-op and preserve subsequent edits. If only part of the project set exists, or an unrelated project has a requested name, the command stops without replacing records.
