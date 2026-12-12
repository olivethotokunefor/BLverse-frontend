const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const API_ORIGIN = API_BASE_URL.replace(/\/?api\/?$/, '').replace(/\/$/, ''); // also trim trailing slash

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(status: number, message: string, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export const getAuthToken = (): string | null => {
  return localStorage.getItem('blverse_token');
};

export const setAuthToken = (token: string | null) => {
  if (token) {
    localStorage.setItem('blverse_token', token);
  } else {
    localStorage.removeItem('blverse_token');
  }
};

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();

  const isFormData = options.body instanceof FormData;

const headers: HeadersInit = {
  ...(!isFormData && { 'Content-Type': 'application/json' }),
  ...(options.headers || {}),
};

if (token) {
  (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
}

  const url = `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;

  const res = await fetch(url, {
    ...options,
    headers,
    mode: 'cors',
    // credentials: 'include' only if using cookies later
  });

  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message =
      (data && (data.message || data.error || data.msg)) ||
      res.statusText ||
      `Request failed with status ${res.status}`;
    throw new ApiError(res.status, message, data);
  }

  return data as T;
}