const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
export const API_ORIGIN = API_BASE_URL.replace(/\/?api\/?$/, '');

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(status: number, message: string, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export const getAuthToken = () => {
  return localStorage.getItem('blverse_token');
};

export const setAuthToken = (token: string | null) => {
  if (token) {
    localStorage.setItem('blverse_token', token);
  } else {
    localStorage.removeItem('blverse_token');
  }
};

export async function apiRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();

  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers: HeadersInit = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (token) {
    (headers as any)['x-auth-token'] = token;
    (headers as any)['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = (data && (data.message || data.error)) || `Request failed with status ${res.status}`;
    throw new ApiError(res.status, message, data);
  }

  return data as T;
}
