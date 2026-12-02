import type { User, AuthTokens } from '@divine/types';

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
}

interface StoredAuthPayload extends AuthState {
  keepLoggedIn?: boolean;
  lastActivityAt?: number;
}

const AUTH_STORAGE_KEY = 'divine_student_auth';
const KEEP_LOGGED_IN_PREF_KEY = 'divine_student_keep_logged_in';
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

class AuthStore {
  private state: AuthState = {
    user: null,
    tokens: null,
  };

  private keepLoggedIn = false;
  private lastActivityAt = Date.now();
  private listeners = new Set<(state: AuthState) => void>();
  private activityTimer: ReturnType<typeof setInterval> | null = null;
  private activityBound = false;

  constructor() {
    this.loadFromStorage();
    this.setupActivityTracking();
  }

  private getPreferredPersistence(): boolean {
    try {
      return sessionStorage.getItem(KEEP_LOGGED_IN_PREF_KEY) === '1';
    } catch {
      return false;
    }
  }

  setPreferredPersistence(keep: boolean) {
    try {
      sessionStorage.setItem(KEEP_LOGGED_IN_PREF_KEY, keep ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  private loadFromStorage() {
    try {
      const localRaw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (localRaw) {
        const parsed = JSON.parse(localRaw) as StoredAuthPayload;
        if (parsed?.user && parsed?.tokens && parsed.keepLoggedIn) {
          this.state = { user: parsed.user, tokens: parsed.tokens };
          this.keepLoggedIn = true;
          this.lastActivityAt = parsed.lastActivityAt || Date.now();
          return;
        }
        // Clean up legacy/unwanted persistent session if keepLoggedIn wasn't true
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }

      const sessionRaw = sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (sessionRaw) {
        const parsed = JSON.parse(sessionRaw) as StoredAuthPayload;
        const lastActive = parsed?.lastActivityAt || 0;
        if (
          parsed?.user &&
          parsed?.tokens &&
          (!lastActive || Date.now() - lastActive <= INACTIVITY_TIMEOUT_MS)
        ) {
          this.state = { user: parsed.user, tokens: parsed.tokens };
          this.keepLoggedIn = false;
          this.lastActivityAt = lastActive || Date.now();
          return;
        }
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      this.state = { user: null, tokens: null };
    }
  }

  private saveToStorage() {
    try {
      const payload: StoredAuthPayload = {
        user: this.state.user,
        tokens: this.state.tokens,
        keepLoggedIn: this.keepLoggedIn,
        lastActivityAt: this.lastActivityAt,
      };
      if (this.keepLoggedIn) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
      } else {
        sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch (e) {
      console.error('Failed to save auth to storage', e);
    }
  }

  private setupActivityTracking() {
    if (typeof window === 'undefined' || this.activityBound) return;
    this.activityBound = true;

    const recordActivity = () => {
      if (!this.state.tokens || this.keepLoggedIn) return;
      const now = Date.now();
      if (now - this.lastActivityAt > INACTIVITY_TIMEOUT_MS) {
        this.clearSession();
        return;
      }
      // Throttle storage writes to once every 15 seconds
      if (now - this.lastActivityAt > 15_000) {
        this.lastActivityAt = now;
        this.saveToStorage();
      } else {
        this.lastActivityAt = now;
      }
    };

    const checkExpiry = () => {
      if (!this.state.tokens || this.keepLoggedIn) return;
      if (Date.now() - this.lastActivityAt > INACTIVITY_TIMEOUT_MS) {
        this.clearSession();
      }
    };

    window.addEventListener('pointerdown', recordActivity, { passive: true });
    window.addEventListener('keydown', recordActivity, { passive: true });
    window.addEventListener('scroll', recordActivity, { passive: true });
    window.addEventListener('touchstart', recordActivity, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkExpiry();
      }
    });

    this.activityTimer = setInterval(checkExpiry, 30_000);
  }

  getState(): AuthState {
    return this.state;
  }

  setSession(user: User, tokens: AuthTokens, keepLoggedIn?: boolean) {
    this.keepLoggedIn =
      typeof keepLoggedIn === 'boolean' ? keepLoggedIn : this.getPreferredPersistence();
    this.lastActivityAt = Date.now();
    this.state = { user, tokens };
    this.saveToStorage();
    this.notify();
  }

  updateUser(user: User) {
    this.state = { ...this.state, user };
    this.lastActivityAt = Date.now();
    this.saveToStorage();
    this.notify();
  }

  clearSession() {
    this.state = { user: null, tokens: null };
    this.keepLoggedIn = false;
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    this.notify();
  }

  subscribe(listener: (state: AuthState) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l(this.state));
  }
}

export const authStore = new AuthStore();
