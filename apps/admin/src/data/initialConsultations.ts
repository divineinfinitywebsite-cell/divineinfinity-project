import {
  ConsultationSession,
  ConsultationRequest,
  CategoryPriceConfig,
} from '../types/consultation';

export const INITIAL_CONSULTATION_SESSIONS: ConsultationSession[] = [
  // --- Screenshot Reference Week (26 Oct – 1 Nov 2026) ---
  {
    id: 'cs-1',
    clientName: 'Kiran Desai',
    clientInitials: 'KD',
    clientPhone: '+91 98201 12345',
    clientEmail: 'kiran.desai@gmail.com',
    category: 'Career',
    day: 'MON',
    date: '26',
    fullDate: '2026-10-26',
    time: '10 AM',
    timeDisplay: 'Mon 26 · 10 AM',
    duration: '30 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'completed',
    question: 'Should I transition to a leadership role or explore global opportunities in 2027?',
    topPx: 58,
    heightPx: 34,
  },
  {
    id: 'cs-2',
    clientName: 'Sneha Pillai',
    clientInitials: 'SP',
    clientPhone: '+91 98112 56789',
    clientEmail: 'sneha.pillai@gmail.com',
    category: 'Love',
    day: 'MON',
    date: '26',
    fullDate: '2026-10-26',
    time: '4 PM',
    timeDisplay: 'Mon 26 · 4 PM',
    duration: '45 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'completed',
    question: 'Looking for clarity on compatibility and past emotional blockages.',
    topPx: 406,
    heightPx: 41,
  },
  {
    id: 'cs-3',
    clientName: 'Vikram Rao',
    clientInitials: 'VR',
    clientPhone: '+91 97314 99887',
    clientEmail: 'vikram.rao@enterprise.in',
    category: 'Business',
    day: 'TUE',
    date: '27',
    fullDate: '2026-10-27',
    time: '11:30 AM',
    timeDisplay: 'Tue 27 · 11:30 AM',
    duration: '60 min',
    format: 'Video call',
    fee: '₹4,999',
    paymentStatus: 'paid',
    status: 'completed',
    question: 'Analysis of corporate name vibration and incorporation dates for new venture.',
    topPx: 145,
    heightPx: 55,
  },
  {
    id: 'cs-4',
    clientName: 'Divya & Karthik',
    clientInitials: 'DK',
    clientPhone: '+91 98450 33211',
    clientEmail: 'divya.karthik@gmail.com',
    category: 'Marriage',
    day: 'WED',
    date: '28',
    fullDate: '2026-10-28',
    time: '3 PM',
    timeDisplay: 'Wed 28 · 3 PM',
    duration: '45 min',
    format: 'Video call',
    fee: '₹3,499',
    paymentStatus: 'paid',
    status: 'completed',
    question: 'Couples numerology chart alignment and auspicious wedding month guidance.',
    topPx: 348,
    heightPx: 41,
  },
  {
    id: 'cs-5',
    clientName: 'Ananya Rao',
    clientInitials: 'AR',
    clientPhone: '+91 98765 43210',
    clientEmail: 'ananya.rao@gmail.com',
    category: 'Love',
    day: 'THU',
    date: '29',
    fullDate: '2026-10-29',
    time: '11 AM',
    timeDisplay: 'Thu 29 · 11 AM',
    duration: '45 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'completed',
    question: '“I want to understand why my relationships keep repeating the same pattern.”',
    topPx: 116,
    heightPx: 41,
  },
  {
    id: 'cs-6',
    clientName: 'Live class',
    subtitle: 'Life Path Numbers',
    clientInitials: 'LC',
    category: 'Live class',
    day: 'THU',
    date: '29',
    fullDate: '2026-10-29',
    time: '4 PM',
    timeDisplay: 'Thu 29 · 4 PM – 5 PM',
    duration: '60 min',
    format: 'Video call',
    fee: 'Included',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Interactive group workshop for enrolled students on Life Path number mastery.',
    topPx: 406,
    heightPx: 55,
  },
  {
    id: 'cs-7',
    clientName: 'Rahul Mehta',
    clientInitials: 'RM',
    clientPhone: '+91 98230 44556',
    clientEmail: 'rahul.mehta@yahoo.com',
    category: 'Career',
    day: 'THU',
    date: '29',
    fullDate: '2026-10-29',
    time: '6:30 PM',
    timeDisplay: 'Thu 29 · 6:30 PM',
    duration: '30 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Name correction recommendations for professional branding and job transition.',
    topPx: 551,
    heightPx: 34,
  },
  {
    id: 'cs-8',
    clientName: 'Lakshmi Iyer',
    clientInitials: 'LI',
    clientPhone: '+91 99001 77889',
    clientEmail: 'lakshmi.iyer@gmail.com',
    category: 'Health',
    day: 'FRI',
    date: '30',
    fullDate: '2026-10-30',
    time: '12 PM',
    timeDisplay: 'Fri 30 · 12 PM',
    duration: '45 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Planetary influences and color/gemstone remedies for mental peace and wellness.',
    topPx: 174,
    heightPx: 41,
  },
  {
    id: 'cs-9',
    clientName: 'Arvind Shetty',
    clientInitials: 'AS',
    clientPhone: '+91 98860 11223',
    clientEmail: 'arvind.shetty@gmail.com',
    category: 'Business',
    day: 'SAT',
    date: '31',
    fullDate: '2026-10-31',
    time: '10:30 AM',
    timeDisplay: 'Sat 31 · 10:30 AM',
    duration: '60 min',
    format: 'Video call',
    fee: '₹4,999',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Selecting the most auspicious launch date and brand name vibration.',
    topPx: 87,
    heightPx: 55,
  },
  {
    id: 'cs-10',
    clientName: 'Pooja N',
    clientInitials: 'PN',
    clientPhone: '+91 97400 88990',
    clientEmail: 'pooja.n@gmail.com',
    category: 'Love',
    day: 'SAT',
    date: '31',
    fullDate: '2026-10-31',
    time: '2 PM',
    timeDisplay: 'Sat 31 · 2 PM',
    duration: '45 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Soul urge and personality number alignment for relationship harmony.',
    topPx: 290,
    heightPx: 41,
  },

  // --- Current Active Week (30 Nov – 6 Dec 2026) ---
  {
    id: 'cs-cur-1',
    clientName: 'Ananya Rao',
    clientInitials: 'AR',
    clientPhone: '+91 98765 43210',
    clientEmail: 'ananya.rao@gmail.com',
    category: 'Love',
    day: 'MON',
    date: '30',
    fullDate: '2026-11-30',
    time: '11 AM',
    timeDisplay: 'Mon 30 Nov · 11 AM',
    duration: '45 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: '“I want to understand why my relationships keep repeating the same pattern.”',
    topPx: 116,
    heightPx: 41,
  },
  {
    id: 'cs-cur-2',
    clientName: 'Rahul Mehta',
    clientInitials: 'RM',
    clientPhone: '+91 98230 44556',
    clientEmail: 'rahul.mehta@yahoo.com',
    category: 'Career',
    day: 'MON',
    date: '30',
    fullDate: '2026-11-30',
    time: '6:30 PM',
    timeDisplay: 'Mon 30 Nov · 6:30 PM',
    duration: '30 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Name correction recommendations for professional branding and job transition.',
    topPx: 551,
    heightPx: 34,
  },
  {
    id: 'cs-cur-3',
    clientName: 'Vikram Rao',
    clientInitials: 'VR',
    clientPhone: '+91 97314 99887',
    clientEmail: 'vikram.rao@enterprise.in',
    category: 'Business',
    day: 'TUE',
    date: '1',
    fullDate: '2026-12-01',
    time: '11:30 AM',
    timeDisplay: 'Tue 1 Dec · 11:30 AM',
    duration: '60 min',
    format: 'Video call',
    fee: '₹4,999',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Analysis of corporate name vibration and incorporation dates for new venture.',
    topPx: 145,
    heightPx: 55,
  },
  {
    id: 'cs-cur-4',
    clientName: 'Divya & Karthik',
    clientInitials: 'DK',
    clientPhone: '+91 98450 33211',
    clientEmail: 'divya.karthik@gmail.com',
    category: 'Marriage',
    day: 'WED',
    date: '2',
    fullDate: '2026-12-02',
    time: '3 PM',
    timeDisplay: 'Wed 2 Dec · 3 PM',
    duration: '45 min',
    format: 'Video call',
    fee: '₹3,499',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Couples numerology chart alignment and auspicious wedding month guidance.',
    topPx: 348,
    heightPx: 41,
  },
  {
    id: 'cs-cur-5',
    clientName: 'Live class',
    subtitle: 'Life Path Numbers',
    clientInitials: 'LC',
    category: 'Live class',
    day: 'THU',
    date: '3',
    fullDate: '2026-12-03',
    time: '4 PM',
    timeDisplay: 'Thu 3 Dec · 4 PM – 5 PM',
    duration: '60 min',
    format: 'Video call',
    fee: 'Included',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Interactive group workshop for enrolled students on Life Path number mastery.',
    topPx: 406,
    heightPx: 55,
  },
  {
    id: 'cs-cur-6',
    clientName: 'Lakshmi Iyer',
    clientInitials: 'LI',
    clientPhone: '+91 99001 77889',
    clientEmail: 'lakshmi.iyer@gmail.com',
    category: 'Health',
    day: 'FRI',
    date: '4',
    fullDate: '2026-12-04',
    time: '12 PM',
    timeDisplay: 'Fri 4 Dec · 12 PM',
    duration: '45 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Planetary influences and color/gemstone remedies for mental peace and wellness.',
    topPx: 174,
    heightPx: 41,
  },
  {
    id: 'cs-cur-7',
    clientName: 'Arvind Shetty',
    clientInitials: 'AS',
    clientPhone: '+91 98860 11223',
    clientEmail: 'arvind.shetty@gmail.com',
    category: 'Business',
    day: 'SAT',
    date: '5',
    fullDate: '2026-12-05',
    time: '10:30 AM',
    timeDisplay: 'Sat 5 Dec · 10:30 AM',
    duration: '60 min',
    format: 'Video call',
    fee: '₹4,999',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Selecting the most auspicious launch date and brand name vibration.',
    topPx: 87,
    heightPx: 55,
  },
  {
    id: 'cs-cur-8',
    clientName: 'Pooja N',
    clientInitials: 'PN',
    clientPhone: '+91 97400 88990',
    clientEmail: 'pooja.n@gmail.com',
    category: 'Love',
    day: 'SAT',
    date: '5',
    fullDate: '2026-12-05',
    time: '2 PM',
    timeDisplay: 'Sat 5 Dec · 2 PM',
    duration: '45 min',
    format: 'Video call',
    fee: '₹2,499',
    paymentStatus: 'paid',
    status: 'confirmed',
    question: 'Soul urge and personality number alignment for relationship harmony.',
    topPx: 290,
    heightPx: 41,
  },
];

export const INITIAL_CONSULTATION_REQUESTS: ConsultationRequest[] = [
  {
    id: 'req-1',
    clientName: 'Meera Joshi',
    category: 'Marriage',
    fee: '₹3,499',
    paymentStatus: 'paid',
    timeSlot: 'Wed 2 Dec · 4:00 PM',
    question: '“We have two possible wedding dates and want help choosing.”',
    phone: '+91 98200 44332',
    email: 'meera.joshi@gmail.com',
  },
  {
    id: 'req-2',
    clientName: 'Suresh Kumar',
    category: 'Business',
    fee: '₹4,999',
    paymentStatus: 'paid',
    timeSlot: 'Thu 3 Dec · 11:00 AM',
    question: '“Should I rename my company before raising funds?”',
    phone: '+91 98199 88776',
    email: 'suresh.kumar@growthholdings.com',
  },
];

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

const STORAGE_KEY_SESSIONS = 'divine_admin_consultation_sessions';
const STORAGE_KEY_REQUESTS = 'divine_admin_consultation_requests';
const STORAGE_KEY_PRICES = 'divine_admin_consultation_prices';

export function loadSessionsFromStorage(): ConsultationSession[] {
  if (typeof window === 'undefined') return INITIAL_CONSULTATION_SESSIONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SESSIONS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Map any missing fullDate from legacy seed
        const dateMap: Record<string, string> = {
          '26': '2026-10-26',
          '27': '2026-10-27',
          '28': '2026-10-28',
          '29': '2026-10-29',
          '30': '2026-10-30',
          '31': '2026-10-31',
          '1': '2026-11-01',
        };

        const enriched: ConsultationSession[] = parsed.map((s: ConsultationSession) => {
          if (!s.fullDate && dateMap[s.date]) {
            return { ...s, fullDate: dateMap[s.date] };
          }
          return s;
        });

        // Ensure current week sessions exist in storage too
        const hasCurrentWeek = enriched.some((s) => s.fullDate?.startsWith('2026-11-30') || s.fullDate?.startsWith('2026-12'));
        if (!hasCurrentWeek) {
          const currentWeekSeed = INITIAL_CONSULTATION_SESSIONS.filter((s) => s.id.startsWith('cs-cur-'));
          const combined = [...enriched, ...currentWeekSeed];
          saveSessionsToStorage(combined);
          return combined;
        }

        return enriched;
      }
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
