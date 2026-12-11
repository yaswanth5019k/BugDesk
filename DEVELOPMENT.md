# BugDesk development checklist

| Milestone | State | Evidence or next check |
| --- | --- | --- |
| Workspace and secrets | Configured | Git ignores the backend environment file. Local configuration selects bugdesk_db. |
| Atlas verification | Passed | Verified TLS connection using the existing URI. On bugdesk_db, ping returned 1 and connectionStatus reported one authenticated user. |
| Express startup against Atlas | Passed | Express started on localhost port 4000. A live GET /api/health returned HTTP 200 with {"database":"connected"}. |
| Mongoose models and indexes | Verified on Atlas and isolated MongoDB 7.0.24 replica set | Four collections. User has unique email, Project has owner and creation date, Issue has unique display ID plus reporter/date and project/status, Counter has its primary index. |
| API and concurrency | Isolated tests passed | Tested registration, login, project ownership and deletion, concurrent issue creation, transactionally protected project deletion, issue status changes, history, filters and aggregate counts through Express. |
| Frontend | Production build passed | React sign-in, project management, overview metrics and recent issues, issue list, drawer, detail view and board are connected to the API. Dashboard charts, Analytics, project details and board indicators use live issue and project records. Recent activity feed, list pagination and full Stitch parity review remain open. |
| Documentation | Working documentation available | README covers setup, architecture, endpoints and interview walkthrough. Update it after the remaining features and evidence are verified. |
| Publication and Code0 | Pending | Four extension activities reserved. Public deployment and publication require separate approval. |

## Verification run

The first disposable MongoDB launch exceeded its 10-second startup allowance. After raising the allowance, npm test completed with three passes and zero failures. The integration case verified the HTTP health response using a real local database, read back the model indexes, and exercised the application routes. All test accounts and issues were confined to the temporary replica set. npm run build completed successfully.

## Frigga Code0 activities

1. Ready for review in VS Code. Open server/src/models/Issue.js and ask Code0 to review the human-readable ID, project and reporter references, and indexes for owner-scoped issue listing. Save one suggestion, your decision and the reason. Verify accepted changes with isolated index and concurrent creation tests once the write path exists.
2. Reserved. Review edit and filter validation in server/src/validators/issues.js after implementation. Identify an ambiguous input and verify a focused test.
3. Reserved. Review cross-user access assertions in server/tests/ownership.test.js once the endpoints exist. Verify the owner's document after a denied mutation.
4. Reserved. Review expired-session handling during a Kanban update in client/src/services/api.js when integrated. Verify feedback and the persisted status after signing in again.

No Code0 activity has been recorded as completed. The isolated integration suite passed. Atlas-backed startup and health verification passed.

## Analytics verification

The production build succeeded. The isolated HTTP integration suite passed all three tests, including assertions for analytics ownership, creation and resolution counts, reopen history, priority changes, project completion, date cohorts and deletion. Headless Chrome rendered the built dashboard at 1366 px and Analytics, project details and Kanban at 390 px using records created through the API on a disposable replica set. Both Analytics filters were exercised. All four routes fit the viewport without page-level horizontal overflow or uncaught browser errors. Desktop and phone screenshots were inspected. The live frontend proxy returned HTTP 200 for the Atlas-backed health check and 401 for an unsigned analytics request.

## Workspace population

Inserted six fictional projects and 128 issues for the existing Atlas account in one transaction. Live readback confirmed 24 Open, 16 In Progress, 9 Testing and 79 Resolved, with 12 Critical, 34 High, 52 Medium and 30 Low. Pre-run and post-run document fingerprints matched for the existing user, project and issue. The workspace contained seven projects and 129 issues after the insert. An isolated integration test verified authenticated REST reads, repeat execution, historical timestamps and chart totals.
