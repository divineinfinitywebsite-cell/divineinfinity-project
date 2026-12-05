import {
  ConsultationSession,
  ConsultationRequest,
  CategoryPriceConfig,
} from '../types/consultation';

export const INITIAL_CONSULTATION_SESSIONS: ConsultationSession[] = [];

export const INITIAL_CONSULTATION_REQUESTS: ConsultationRequest[] = [];

export const INITIAL_CATEGORY_PRICES: CategoryPriceConfig[] = [
  {
    category: 'Love',
    price: 2499,
    durationMin: 45,
    color: '#f59ac1',
    active: true,
  },
  {
    category: 'Marriage',
    price: 3499,
    durationMin: 60,
    color: '#c49bff',
    active: true,
  },
  {
    category: 'Career',
    price: 2999,
    durationMin: 45,
    color: '#7fb3ff',
    active: true,
  },
  {
    category: 'Business',
    price: 4999,
    durationMin: 60,
    color: '#f2c94c',
    active: true,
  },
  {
    category: 'Health',
    price: 2499,
    durationMin: 45,
    color: '#6fdcb0',
    active: true,
  },
];

const STORAGE_KEY_SESSIONS = 'divine_admin_consultation_sessions_v2';
const STORAGE_KEY_REQUESTS = 'divine_admin_consultation_requests_v2';
const STORAGE_KEY_PRICES = 'divine_admin_consultation_prices_v2';

export function loadSessionsFromStorage(): ConsultationSession[] {
  if (typeof window === 'undefined') return INITIAL_CONSULTATION_SESSIONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SESSIONS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn('[Consultations] Failed to load sessions from storage:', err);
  }
  return INITIAL_CONSULTATION_SESSIONS;
}

export function saveSessionsToStorage(sessions: ConsultationSession[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(sessions));
  } catch (err) {
    console.warn('[Consultations] Failed to save sessions:', err);
  }
}

export function loadRequestsFromStorage(): ConsultationRequest[] {
  if (typeof window === 'undefined') return INITIAL_CONSULTATION_REQUESTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_REQUESTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn('[Consultations] Failed to load requests from storage:', err);
  }
  return INITIAL_CONSULTATION_REQUESTS;
}

export function saveRequestsToStorage(requests: ConsultationRequest[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_REQUESTS, JSON.stringify(requests));
  } catch (err) {
    console.warn('[Consultations] Failed to save requests:', err);
  }
}

export function loadPricesFromStorage(): CategoryPriceConfig[] {
  if (typeof window === 'undefined') return INITIAL_CATEGORY_PRICES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PRICES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('[Consultations] Failed to load prices from storage:', err);
  }
  return INITIAL_CATEGORY_PRICES;
}

export function savePricesToStorage(prices: CategoryPriceConfig[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_PRICES, JSON.stringify(prices));
  } catch (err) {
    console.warn('[Consultations] Failed to save prices:', err);
  }
}
