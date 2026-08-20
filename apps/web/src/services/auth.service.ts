import { api, ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY, clearSession } from './api';

export interface LoginData { email: string; password: string }
export interface RegisterData { name: string; email: string; password: string }
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  tenantId: string | null;
  tenant?: { name: string; status: string };
}
export interface LoginResponse { accessToken: string; refreshToken: string; user: AuthUser }
export interface RegisterResponse extends AuthUser { createdAt: string }

export async function login(data: LoginData): Promise<LoginResponse> {
  const result = (await api.post<LoginResponse>('/auth/login', data)).data;
  localStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(result.user));
  return result;
}

export async function register(data: RegisterData): Promise<RegisterResponse> {
  return (await api.post<RegisterResponse>('/auth/register', data)).data;
}

export interface AcceptInviteData { id: string; token: string; name: string; password: string }

export async function acceptInvite(data: AcceptInviteData): Promise<LoginResponse> {
  const result = (await api.post<LoginResponse>('/invitations/accept', data)).data;
  localStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(result.user));
  return result;
}

export async function me(): Promise<AuthUser> {
  const result = (await api.get<AuthUser>('/auth/me')).data;
  localStorage.setItem(USER_KEY, JSON.stringify(result));
  return result;
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  return (await api.post<{ message: string }>('/auth/forgot-password', { email })).data;
}

export interface ResetPasswordData { id: string; token: string; password: string }

export async function resetPassword(data: ResetPasswordData): Promise<{ message: string }> {
  return (await api.post<{ message: string }>('/auth/reset-password', data)).data;
}

export async function logout() {
  try {
    await api.post('/auth/logout');
  } finally {
    clearSession();
  }
}

export function getStoredToken() { return localStorage.getItem(ACCESS_TOKEN_KEY); }

export function getStoredUser(): AuthUser | null {
  const data = localStorage.getItem(USER_KEY);
  if (!data) return null;
  try { return JSON.parse(data) as AuthUser; } catch { return null; }
}
