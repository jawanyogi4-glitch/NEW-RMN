export const STORAGE_KEYS = {
  SEARCH_ITEMS: 'search_items',
  TUTORIAL_SHOWN_OR_SKIPPED: 'tutorial_shown_or_skipped',
  READ_KEY: 'read_versions',
  JOB_ID: 'jobId',
  EXPORT_BULK_JOB_ID: 'exportBulkJobId',
  CHAT_MESSAGE_ID: 'chat_message_id',
  JOB_ID_NOTIFIED: 'JOB_ID_NOTIFIED_',
  EXPORT_BULK_JOB_ID_NOTIFIED: 'EXPORT_BULK_JOB_ID_NOTIFIED_',
};

export default class StorageService {
  getStorage = (key: keyof typeof STORAGE_KEYS | string, defaultValue = '') => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(key) ?? defaultValue;
    }
    return defaultValue;
  };

  setStorage = (key: keyof typeof STORAGE_KEYS | string, value: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  };

  removeStorage = (key: keyof typeof STORAGE_KEYS | string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  };
  getAllKeys = (): string[] => {
    if (typeof window !== 'undefined') {
      return Object.keys(window.localStorage);
    }
    return [];
  };
}
