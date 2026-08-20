import { api } from './api';

export interface AppUser { id: string; name: string; email: string; role: string; status: string; createdAt: string }
export interface Invitation { id: string; email: string; role: string; expiresAt: string; createdAt: string; invitedBy?: { name: string } | null }

export const userApi = {
  list: () => api.get<AppUser[]>('/users').then(r => r.data),
  update: (id: string, data: Record<string, unknown>) => api.patch<AppUser>(`/users/${id}`, data).then(r => r.data),
};

export const invitationApi = {
  list: () => api.get<Invitation[]>('/invitations').then(r => r.data),
  create: (data: { email: string; role: string }) => api.post<Invitation>('/invitations', data).then(r => r.data),
  revoke: (id: string) => api.delete(`/invitations/${id}`).then(r => r.data),
};
