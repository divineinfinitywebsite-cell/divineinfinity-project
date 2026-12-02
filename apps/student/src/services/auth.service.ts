import { apiFetch } from './api';
import { authStore } from '../store/authStore';
import type { AuthSession, User } from '@divine/types';

export interface SendMagicLinkResponse {
  email: string;
  simulated: boolean;
  devUrl?: string;
}

export type VerifyMagicLinkResult =
  | ({ mode: 'direct_login' } & AuthSession)
  | { mode: 'cross_device_otp'; email: string; code: string };

const DEVICE_NONCE_KEY = 'divine_magic_device_nonce';

function getOrCreateDeviceNonce(): string {
  try {
    let existing = localStorage.getItem(DEVICE_NONCE_KEY);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(DEVICE_NONCE_KEY, existing);
    }
    return existing;
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

function getStoredDeviceNonce(): string | undefined {
  try {
    return localStorage.getItem(DEVICE_NONCE_KEY) || undefined;
  } catch {
    return undefined;
  }
}

// Deduplicates magic-link verification requests per token (protects against React StrictMode double-mount)
const pendingVerifications = new Map<string, Promise<VerifyMagicLinkResult>>();

export class AuthService {
  static async login(email: string, password: string): Promise<AuthSession> {
    const session = await apiFetch<AuthSession>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    authStore.setSession(session.user, session.tokens);
    return session;
  }

  static async register(
    fullName: string,
    email: string,
    password?: string,
    phoneNumber?: string,
    extra?: {
      dateOfBirth?: string;
      gender?: string;
      city?: string;
      state?: string;
      pinCode?: string;
    }
  ): Promise<SendMagicLinkResponse> {
    const deviceNonce = getOrCreateDeviceNonce();
    const result = await apiFetch<{ user: User; magicLink: SendMagicLinkResponse }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password, phoneNumber, deviceNonce, ...extra }),
    });
    return result.magicLink;
  }

  static async sendMagicLink(email: string): Promise<SendMagicLinkResponse> {
    const deviceNonce = getOrCreateDeviceNonce();
    return apiFetch<SendMagicLinkResponse>('/auth/magic-link/send', {
      method: 'POST',
      body: JSON.stringify({ email, deviceNonce }),
    });
  }

  static async verifyMagicLink(token: string): Promise<VerifyMagicLinkResult> {
    const existing = pendingVerifications.get(token);
    if (existing) {
      return existing;
    }

    const deviceNonce = getStoredDeviceNonce();
    const reqPromise = apiFetch<VerifyMagicLinkResult>('/auth/magic-link/verify', {
      method: 'POST',
      body: JSON.stringify({ token, deviceNonce }),
    })
      .then((result) => {
        if (result.mode === 'direct_login') {
          authStore.setSession(result.user, result.tokens);
        }
        return result;
      })
      .finally(() => {
        // Clean up after brief window so StrictMode remounts share the result cleanly
        setTimeout(() => pendingVerifications.delete(token), 5000);
      });

    pendingVerifications.set(token, reqPromise);
    return reqPromise;
  }

  static async verifyMagicCode(email: string, code: string): Promise<AuthSession> {
    const session = await apiFetch<AuthSession>('/auth/magic-link/verify-code', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
    authStore.setSession(session.user, session.tokens);
    return session;
  }

  static async loginWithGoogle(payload: {
    credential?: string;
    email?: string;
    fullName?: string;
    avatarUrl?: string;
    mode?: 'login' | 'signup';
  }): Promise<AuthSession> {
    const session = await apiFetch<AuthSession>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    authStore.setSession(session.user, session.tokens);
    return session;
  }

  static async getMe(): Promise<User> {
    return apiFetch<User>('/auth/me');
  }

  static async saveOnboarding(payload: {
    fullName?: string;
    phoneNumber?: string;
    avatarUrl?: string;
    gender?: string;
    city?: string;
    state?: string;
    pinCode?: string;
    dateOfBirth?: string;
    birthTime?: string;
    preferredLanguage?: string;
    notifyClasses?: boolean;
    notifyConsultations?: boolean;
    notifyUpdates?: boolean;
    goals?: string[];
    skipped?: boolean;
  }): Promise<User> {
    const updatedUser = await apiFetch<User>('/auth/onboarding', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    authStore.updateUser(updatedUser);
    return updatedUser;
  }

  static async deleteAccount(): Promise<void> {
    await apiFetch<{ message?: string }>('/users/me', {
      method: 'DELETE',
    });
    authStore.clearSession();
  }

  static logout() {
    authStore.clearSession();
  }
}
