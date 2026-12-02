import { authStore } from '../store/authStore';

const API_BASE = 'http://localhost:5000/api/v1';

export class ApiError extends Error {
  constructor(
    message: string,
    public errorCode?: string,
    public status?: number,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const tokens = authStore.getState().tokens;
  const headers = new Headers(options.headers || {});

  headers.set('Content-Type', 'application/json');
  if (tokens?.accessToken) {
    headers.set('Authorization', `Bearer ${tokens.accessToken}`);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new ApiError(
      data.error || 'API Request failed',
      data.errorCode,
      response.status,
      data.details
    );
  }

  return data.data;
}
