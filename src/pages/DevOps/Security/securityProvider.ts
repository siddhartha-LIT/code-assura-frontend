import { createDemoSecuritySnapshot } from "./securityDemoData";
import type { SecurityDataProvider } from "./securityTypes";

export const demoSecurityProvider: SecurityDataProvider = {
  mode: "demo",
  label: "Synthetic security dataset",
  async loadSnapshot() {
    return createDemoSecuritySnapshot();
  },
};

// Replace this export with an authorized provider only after the backend exposes
// tenant-scoped security contracts. The demo provider never calls private report APIs.
export const securityDataProvider: SecurityDataProvider = demoSecurityProvider;
