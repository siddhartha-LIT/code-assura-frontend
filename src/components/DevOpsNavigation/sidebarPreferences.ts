const SIDEBAR_COLLAPSED_KEY = "codeassura:sidebar-collapsed";

export const readSidebarCollapsed = () => {
  if (typeof window === "undefined") return false;
  try {
    const stored = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return stored === null ? false : stored === "true";
  } catch {
    return false;
  }
};

export const writeSidebarCollapsed = (collapsed: boolean) => {
  try {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
  } catch {
    // Continue without persistence when storage is unavailable.
  }
};
