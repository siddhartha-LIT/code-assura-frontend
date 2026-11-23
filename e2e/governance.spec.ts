import { expect, test, type Page } from "@playwright/test";

const authenticatedState = process.env.E2E_STORAGE_STATE;

const governanceScreens = [
  ["policies", "Policies & Standards"],
  ["risk-change", "Risk & Change Management"],
  ["release-readiness", "Release Readiness"],
  ["finops", "Cost & FinOps"],
  ["operations", "Operational Governance"],
  ["evidence", "Evidence & Audit"],
] as const;

function requireAuthenticatedState(): void {
  test.skip(
    !authenticatedState,
    "Set E2E_STORAGE_STATE to storage captured by a real OIDC login; authentication is never bypassed.",
  );
}

async function verifyGovernancePage(page: Page, route: string, heading: string): Promise<void> {
  const failedGovernanceRequests: string[] = [];
  page.on("response", (response) => {
    if (response.url().includes("/api/v1/governance/") && response.status() >= 400) {
      failedGovernanceRequests.push(`${response.status()} ${response.request().method()} ${response.url()}`);
    }
  });

  await page.goto(`/devops/governance/${route}`, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  await expect(page.getByText("Not Found", { exact: true })).toHaveCount(0);
  await expect(page.getByText("SHADOW", { exact: true }).first()).toBeVisible();
  await expect.poll(() => failedGovernanceRequests, { timeout: 3_000 }).toEqual([]);
}

test.describe.serial("authenticated DevGovOps screens", () => {
  test.beforeEach(() => requireAuthenticatedState());

  for (const [route, heading] of governanceScreens) {
    test(`${heading} uses authorized APIs`, async ({ page }) => {
      await verifyGovernancePage(page, route, heading);
    });
  }

  test("logout invalidates the browser session", async ({ page }) => {
    await page.goto("/devops/governance/policies", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Policies & Standards" })).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect.poll(async () => {
      const response = await page.request.get("/auth/session/me");
      return response.status();
    }).toBe(401);
  });
});

test("cross-tenant project access is denied", async ({ browser }) => {
  const foreignProjectId = process.env.E2E_FOREIGN_PROJECT_ID;
  test.skip(
    !authenticatedState || !foreignProjectId,
    "Set authenticated E2E_STORAGE_STATE and a project ID owned by another isolated test tenant.",
  );
  const context = await browser.newContext({ storageState: authenticatedState });
  const response = await context.request.get(`/api/v1/governance/projects/${foreignProjectId}/kpis`);
  expect([403, 404]).toContain(response.status());
  await context.close();
});
