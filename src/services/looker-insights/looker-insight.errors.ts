export type InsightApiResponse<T = unknown> = {
  data?: T | null;
  message?: string;
  error?: string;
  status?: number;
};

export const getInsightErrorMessage = (payload: unknown, fallback = 'Failed to acquire embed session'): string => {
  if (!payload || typeof payload !== 'object') {
    return fallback;
  }

  const body = payload as InsightApiResponse;
  if (typeof body.message === 'string' && body.message.trim()) {
    return body.message;
  }
  if (typeof body.error === 'string' && body.error.trim()) {
    return body.error;
  }

  return fallback;
};
