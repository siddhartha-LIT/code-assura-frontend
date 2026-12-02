# Governance browser validation

Reviewed against `../playwright.config.ts`, `../e2e/governance.spec.ts`, and `../e2e/capture-auth.mjs` on 2026-12-02. Run commands from the repository root.

The Playwright suite uses a real authenticated session and backend APIs. It skips authenticated tests when `E2E_STORAGE_STATE` is unset; it does not bypass sign-in.

1. Start the local backend and frontend. The test base URL defaults to `http://127.0.0.1:5175`.
2. Sign in through the Microsoft OIDC flow in Edge. The capture script can save a real session with `npm run auth:e2e:governance`; it uses the Edge profile selected by `EDGE_PROFILE` and writes to `E2E_STORAGE_STATE` or `e2e/.auth/governance.storage-state.json` by default.
3. Set `E2E_STORAGE_STATE` to the saved file and run `npm run test:e2e:governance`.
4. For the cross-tenant denial test, optionally set `E2E_FOREIGN_PROJECT_ID` to a project in a separate isolated test tenant.

`E2E_BASE_URL`, `E2E_BACKEND_URL`, and `E2E_BROWSER_CHANNEL` can override the test/capture defaults where the corresponding script uses them. The storage-state file contains session cookies and must not be committed. The suite reads governance screens, checks logout, and optionally checks cross-tenant project denial. Policy lifecycle writes require an isolated test tenant and are not exercised by this suite.
