import { api } from './api';

export interface MfaSetupResponse { qrCodeDataUrl: string }
export interface MfaEnableResponse { backupCodes: string[] }

export const mfaApi = {
  setup: () => api.post<MfaSetupResponse>('/mfa/setup').then(r => r.data),
  enable: (code: string) => api.post<MfaEnableResponse>('/mfa/enable', { code }).then(r => r.data),
  disable: (password: string) => api.post<{ message: string }>('/mfa/disable', { password }).then(r => r.data),
};
