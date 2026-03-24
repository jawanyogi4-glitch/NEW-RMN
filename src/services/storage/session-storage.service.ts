export const SESSION_STORAGE_KEYS = {
  AUDIENCE_WORKFLOW_DATA: 'audienceWorkflowData',
} as const;

export type SessionStorageKey = (typeof SESSION_STORAGE_KEYS)[keyof typeof SESSION_STORAGE_KEYS];

export default class SessionStorageService {
  private isBrowser() {
    return typeof window !== 'undefined';
  }

  getItem(key: SessionStorageKey, defaultValue: string | null = null) {
    if (!this.isBrowser()) {
      return defaultValue;
    }

    try {
      return window.sessionStorage.getItem(key) ?? defaultValue;
    } catch (_) {
      return defaultValue;
    }
  }

  setItem(key: SessionStorageKey, value: string) {
    if (!this.isBrowser()) {
      return;
    }

    try {
      window.sessionStorage.setItem(key, value);
    } catch (_) {
      // no-op: storage might be unavailable (private mode, quota exceeded, etc.)
    }
  }

  removeItem(key: SessionStorageKey) {
    if (!this.isBrowser()) {
      return;
    }

    try {
      window.sessionStorage.removeItem(key);
    } catch (_) {
      // no-op: storage might be unavailable (private mode, quota exceeded, etc.)
    }
  }
}
