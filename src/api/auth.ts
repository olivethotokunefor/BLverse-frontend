import { apiRequest, setAuthToken, getAuthToken } from './client';

export type AuthUser = {
  _id: string;
  username: string;
  email: string;
  role: string;
  onboardingCompleted?: boolean;
  preferences?: {
    favoriteCountries?: string[];
    favoriteGenres?: string[];
  };
  followers?: string[];
  following?: string[];
};

export type AuthResponse = AuthUser & { token: string };

export async function registerUser(payload: { username: string; email: string; password: string }) {
  // Backend returns JWT + user data on register — we store the token for immediate auto-login
  const data = await apiRequest<AuthResponse & { message: string }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function loginUser(payload: { email: string; password: string }) {
  const data = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(data.token);
  return data;
}

export async function fetchCurrentUser() {
  const token = getAuthToken();
  if (!token) return null;
  try {
    return await apiRequest<AuthUser>('/auth/me', { method: 'GET' });
  } catch (e) {
    return null;
  }
}

export async function verifyEmail(token: string) {
  const data = await apiRequest<{
    message: string;
    token: string;
    alreadyVerified?: boolean;
    user?: AuthUser;
  }>('/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
  if (data.token) {
    setAuthToken(data.token);
  }
  if (data.user) {
    try {
      localStorage.setItem('blverse_user', JSON.stringify(data.user));
    } catch {}
  }
  return data;
}

export async function resendVerification(email: string) {
  return apiRequest<{ message: string; devToken?: string }>(`/auth/resend-verification`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function logoutUser() {
  setAuthToken(null);
}
