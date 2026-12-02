export interface TimeRange {
  id: string;
  from: string;
  to: string;
}

export interface DayAvailability {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  enabled: boolean;
  ranges: TimeRange[];
}

export interface BlockedDateRange {
  id: string;
  reason: string;
  displayRange: string;
  from: string;
  to: string;
}

export interface BookingRulesConfig {
  breakBetweenSessions: string;
  minimumNotice: string;
  clientsCanBookUpTo: string;
  mostSessionsInOneDay: string;
  confirmationMode: 'auto' | 'manual';
}

export interface ConsultationTypeDetail {
  id: string;
  category: 'Love' | 'Marriage' | 'Career' | 'Business' | 'Health';
  title: string;
  onWebsite: boolean;
  price: number;
  lengthMin: number;
  description: string;
  color: string;
}

export interface AvailabilitySettings {
  weeklyHours: DayAvailability[];
  blockedDates: BlockedDateRange[];
  bookingRules: BookingRulesConfig;
  consultationTypes: ConsultationTypeDetail[];
}

export const INITIAL_WEEKLY_HOURS: DayAvailability[] = [
  {
    day: 'Monday',
    enabled: true,
    ranges: [
      { id: 'm-1', from: '10:00 AM', to: '1:00 PM' },
      { id: 'm-2', from: '3:00 PM', to: '7:30 PM' },
    ],
  },
  {
    day: 'Tuesday',
    enabled: true,
    ranges: [
      { id: 't-1', from: '10:00 AM', to: '1:00 PM' },
      { id: 't-2', from: '3:00 PM', to: '7:30 PM' },
    ],
  },
  {
    day: 'Wednesday',
    enabled: true,
    ranges: [
      { id: 'w-1', from: '10:00 AM', to: '1:00 PM' },
      { id: 'w-2', from: '3:00 PM', to: '7:30 PM' },
    ],
  },
  {
    day: 'Thursday',
    enabled: true,
    ranges: [
      { id: 'th-1', from: '10:00 AM', to: '1:00 PM' },
      { id: 'th-2', from: '3:00 PM', to: '7:30 PM' },
    ],
  },
  {
    day: 'Friday',
    enabled: true,
    ranges: [
      { id: 'f-1', from: '10:00 AM', to: '1:00 PM' },
      { id: 'f-2', from: '3:00 PM', to: '7:30 PM' },
    ],
  },
  {
    day: 'Saturday',
    enabled: true,
    ranges: [{ id: 's-1', from: '10:00 AM', to: '4:00 PM' }],
  },
  {
    day: 'Sunday',
    enabled: false,
    ranges: [],
  },
];

export const INITIAL_BLOCKED_DATES: BlockedDateRange[] = [
  {
    id: 'blk-1',
    reason: 'Diwali break',
    displayRange: '8 Nov 2026 – 10 Nov 2026',
    from: '2026-11-08',
    to: '2026-11-10',
  },
  {
    id: 'blk-2',
    reason: 'Workshop in Mysuru',
    displayRange: '21 Nov 2026 – 22 Nov 2026',
    from: '2026-11-21',
    to: '2026-11-22',
  },
];

export const INITIAL_BOOKING_RULES: BookingRulesConfig = {
  breakBetweenSessions: '15 minutes',
  minimumNotice: '24 hours',
  clientsCanBookUpTo: '1 month ahead',
  mostSessionsInOneDay: '5',
  confirmationMode: 'manual', // "I'll confirm each request"
};

export const INITIAL_CONSULTATION_TYPES: ConsultationTypeDetail[] = [
  {
    id: 'type-love',
    category: 'Love',
    title: 'Love Consultation',
    onWebsite: true,
    price: 2499,
    lengthMin: 45,
    description:
      'Understand your relationship better with guidance on love, compatibility, and emotional well-being.',
    color: '#f59ac1',
  },
  {
    id: 'type-marriage',
    category: 'Marriage',
    title: 'Marriage Consultation',
    onWebsite: true,
    price: 3499,
    lengthMin: 60,
    description:
      'Receive guidance for marriage, compatibility, family life, and important relationship decisions.',
    color: '#c49bff',
  },
  {
    id: 'type-career',
    category: 'Career',
    title: 'Career Consultation',
    onWebsite: true,
    price: 2499,
    lengthMin: 30,
    description:
      'Get support in making career choices, planning your next move, and achieving your professional goals.',
    color: '#7fb3ff',
  },
  {
    id: 'type-business',
    category: 'Business',
    title: 'Business Consultation',
    onWebsite: true,
    price: 4999,
    lengthMin: 60,
    description:
      'Gain insights for business growth, partnerships, investments, and important business decisions.',
    color: '#f2c94c',
  },
  {
    id: 'type-health',
    category: 'Health',
    title: 'Health Consultation',
    onWebsite: true,
    price: 2499,
    lengthMin: 45,
    description:
      'Receive guidance to better understand your health concerns and overall well-being.',
    color: '#6fdcb0',
  },
];

const STORAGE_KEY_AVAILABILITY = 'divine_admin_availability_settings';

export function loadAvailabilityFromStorage(): AvailabilitySettings {
  if (typeof window === 'undefined') {
    return {
      weeklyHours: INITIAL_WEEKLY_HOURS,
      blockedDates: INITIAL_BLOCKED_DATES,
      bookingRules: INITIAL_BOOKING_RULES,
      consultationTypes: INITIAL_CONSULTATION_TYPES,
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_AVAILABILITY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          weeklyHours: Array.isArray(parsed.weeklyHours)
            ? parsed.weeklyHours
            : INITIAL_WEEKLY_HOURS,
          blockedDates: Array.isArray(parsed.blockedDates)
            ? parsed.blockedDates
            : INITIAL_BLOCKED_DATES,
          bookingRules: parsed.bookingRules || INITIAL_BOOKING_RULES,
          consultationTypes: Array.isArray(parsed.consultationTypes)
            ? parsed.consultationTypes
            : INITIAL_CONSULTATION_TYPES,
        };
      }
    }
  } catch (err) {
    console.warn('[Availability] Failed to load from localStorage:', err);
  }

  return {
    weeklyHours: INITIAL_WEEKLY_HOURS,
    blockedDates: INITIAL_BLOCKED_DATES,
    bookingRules: INITIAL_BOOKING_RULES,
    consultationTypes: INITIAL_CONSULTATION_TYPES,
  };
}

export function saveAvailabilityToStorage(settings: AvailabilitySettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_AVAILABILITY, JSON.stringify(settings));
  } catch (err) {
    console.warn('[Availability] Failed to save to localStorage:', err);
  }
}
