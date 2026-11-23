# Governance browser validation

This suite uses real OIDC state and real backend APIs. It never enables an auth bypass.

1. Start the local backend and frontend.
2. Sign in through OIDC in Edge and capture Playwright storage state to a protected local file.
3. Set `E2E_STORAGE_STATE` to that file and run `npm run test:e2e:governance`.
4. Optionally set `E2E_FOREIGN_PROJECT_ID` to a project belonging to a separate isolated test tenant.

The storage-state file contains session material. Do not commit it. Policy lifecycle writes remain
covered by isolated backend tests until an isolated browser test tenant is explicitly supplied.
