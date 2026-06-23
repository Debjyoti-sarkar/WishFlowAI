import { MOCK_API_DELAY } from './constants';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
// We'll default to using mock data on the client side for seamless demoing.
// Can be toggled to false if the FastAPI backend is running.
const USE_MOCK_DATA = process.env.NEXT_PUBLIC_USE_MOCK !== 'false';

export const apiClient = {
  getApiUrl: () => API_URL,
  isMockEnabled: () => USE_MOCK_DATA,

  // Simple fetch wrapper that can be wired to backend
  request: async <T>(endpoint: string, options?: RequestInit): Promise<T> => {
    const url = `${API_URL}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText} (${response.status})`);
    }

    return response.json() as Promise<T>;
  },

  // Simulated latency wrapper for mocks
  mockDelay: async <T>(data: T | (() => T)): Promise<T> => {
    await new Promise((resolve) => setTimeout(resolve, MOCK_API_DELAY));
    if (typeof data === 'function') {
      return (data as () => T)();
    }
    return data;
  },
};
