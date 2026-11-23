import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { chromium } from "@playwright/test";

const frontendUrl = process.env.E2E_BASE_URL ?? "http://127.0.0.1:5175";
const backendUrl = process.env.E2E_BACKEND_URL ?? "http://127.0.0.1:8000";
const userDataDir = process.env.EDGE_USER_DATA_DIR
  ?? resolve(process.env.LOCALAPPDATA ?? "", "Microsoft", "Edge", "User Data");
const profile = process.env.EDGE_PROFILE ?? "Profile 1";
const statePath = resolve(
  process.env.E2E_STORAGE_STATE ?? "e2e/.auth/governance.storage-state.json",
);

const context = await chromium.launchPersistentContext(userDataDir, {
  channel: "msedge",
  headless: false,
  args: [`--profile-directory=${profile}`],
});

try {
  const page = context.pages()[0] ?? await context.newPage();
  await page.goto(`${frontendUrl}/auth/login`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(async (url) => {
    try {
      return (await fetch(`${url}/auth/session/me`, { credentials: "include" })).status === 200;
    } catch {
      return false;
    }
  }, frontendUrl, { timeout: 180_000 });

  const cookies = await context.cookies([frontendUrl, backendUrl]);
  const localCookies = cookies.filter(({ domain }) =>
    domain === "127.0.0.1" || domain === "localhost" || domain === ".localhost"
  );
  if (!localCookies.some(({ name }) => name.includes("orvion_session"))) {
    throw new Error("OIDC completed but no Orvion session cookie was issued");
  }

  await mkdir(dirname(statePath), { recursive: true });
  await writeFile(statePath, JSON.stringify({ cookies: localCookies, origins: [] }), {
    encoding: "utf8",
    mode: 0o600,
  });
  process.stdout.write(`Authenticated Orvion state saved to ${statePath}\n`);
} finally {
  await context.close();
}
