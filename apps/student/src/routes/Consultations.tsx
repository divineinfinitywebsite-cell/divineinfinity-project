import React, { useEffect, useState } from 'react';
import { StudentSidebar } from '../components/StudentSidebar';
import { StudentHeader } from '../components/StudentHeader';
import { StudentFooter } from '../components/StudentFooter';
import { useAuth } from '../hooks/useAuth';
import { openRazorpayCheckout } from '../utils/razorpayCheckout';
import {
  printTaxInvoice,
  computeTaxBreakdown,
  numberToWordsInr,
  formatInrExact,
} from '../utils/invoice';
import { apiFetch } from '../services/api';

interface ConsultationTypeItem {
  id: string;
  title: string;
  description: string;
  durationMins: number;
  baseFee: number;
  gstAmount: number;
  totalPrice: number;
  priceDisplay: string;
  image: string;
  checklist: string[];
}

interface NextSessionState {
  id: string;
  title: string;
  weekday: string;
  day: string;
  month: string;
  isoDate: string;
  timeRange: string;
  format: string;
  statusLabel: string;
  isConfirmed?: boolean;
  isCancelled?: boolean;
  paymentStatus?: 'paid' | 'pending';
  amount?: number;
  checklist: string[];
  meetUrl: string;
}

interface PastSessionItem {
  id: string;
  title: string;
  dateLabel: string;
  timeSlot?: string;
  durationMins: number;
  status: string;
  priceDisplay: string;
  amount?: number;
  paymentStatus?: 'paid' | 'pending' | 'refund_initiated' | 'refunded' | 'failed';
  studentName?: string;
  dob?: string;
  birthTime?: string;
  birthPlace?: string;
  partnerName?: string;
  partnerDob?: string;
  format?: string;
  language?: string;
  summary: {
    keyNumbers: string;
    notes: string;
    actionSteps: string[];
  };
  invoiceId: string;
  invoiceSnapshot?: any;
  rating?: { stars: number; comment?: string; ratedAt?: string } | null;
}

type ConsultationsView =
  | 'overview'
  | 'step_type'
  | 'step_datetime'
  | 'step_details'
  | 'step_review'
  | 'payment_done'
  | 'payment_failed';

const CONSULTATION_CATALOG: ConsultationTypeItem[] = [
  {
    id: 'love',
    title: 'Love Consultation',
    description:
      'Understand your relationship better with guidance on love, compatibility, and emotional well-being.',
    durationMins: 45,
    baseFee: 2118,
    gstAmount: 381,
    totalPrice: 2499,
    priceDisplay: '₹2,499',
    image: '/images/consultations/love.jpg',
    checklist: [
      'Find a quiet place with good internet.',
      'Keep your partner’s full name and date of birth handy.',
      'Write down the two or three questions that matter most.',
    ],
  },
  {
    id: 'marriage',
    title: 'Marriage Consultation',
    description:
      'Guidance for marriage, compatibility, family life, and important relationship decisions.',
    durationMins: 60,
    baseFee: 2965,
    gstAmount: 534,
    totalPrice: 3499,
    priceDisplay: '₹3,499',
    image: '/images/consultations/marriage.jpg',
    checklist: [
      'Find a quiet place with good internet.',
      'Keep birth dates, times, and birthplaces of both partners handy.',
      'Write down key questions around timing and compatibility.',
    ],
  },
  {
    id: 'career',
    title: 'Career Consultation',
    description:
      'Support with career choices, planning your next move, and reaching your professional goals.',
    durationMins: 30,
    baseFee: 2118,
    gstAmount: 381,
    totalPrice: 2499,
    priceDisplay: '₹2,499',
    image: '/images/consultations/career.jpg',
    checklist: [
      'Find a quiet place with good internet.',
      'Have your birth date and current role or business goals ready.',
      'Note down upcoming job changes, interviews, or exam dates.',
    ],
  },
  {
    id: 'business',
    title: 'Business Consultation',
    description:
      'Insights for business growth, partnerships, investments, and important business decisions.',
    durationMins: 60,
    baseFee: 4236,
    gstAmount: 763,
    totalPrice: 4999,
    priceDisplay: '₹4,999',
    image: '/images/consultations/business.jpg',
    checklist: [
      'Find a quiet place with good internet.',
      'Keep your business name, launch date, and partner details ready.',
      'Prepare questions on name vibration, partnerships, and timing.',
    ],
  },
  {
    id: 'health',
    title: 'Health Consultation',
    description:
      'Guidance to better understand your health concerns and overall well-being. Not a substitute for medical advice.',
    durationMins: 45,
    baseFee: 2118,
    gstAmount: 381,
    totalPrice: 2499,
    priceDisplay: '₹2,499',
    image: '/images/consultations/health.jpg',
    checklist: [
      'Find a quiet place with good internet.',
      'Keep your full name and date of birth handy.',
      'Note down lifestyle areas where you are seeking harmony.',
    ],
  },
];

const TIME_SLOTS = [
  '10:00 AM – 10:45 AM IST',
  '11:30 AM – 12:15 PM IST',
  '3:00 PM – 3:45 PM IST',
  '4:00 – 4:45 PM IST',
  '6:30 – 7:15 PM IST',
];

const MORNING_SLOTS = ['10:00 AM'];
const AFTERNOON_SLOTS = ['3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM'];
const EVENING_SLOTS = ['5:00 PM', '5:30 PM', '6:00 PM', '6:30 PM'];
const UNAVAILABLE_NOV_2026_DAYS = new Set([1, 8, 9, 10, 15, 21, 22, 29, 30]);

function formatSlotRange(startTime: string, durationMins: number): string {
  const match = startTime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return `${startTime} IST`;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;

  const totalEndMins = hour * 60 + minute + durationMins;
  const endHour24 = Math.floor(totalEndMins / 60) % 24;
  const endMin = totalEndMins % 60;
  const endPeriod = endHour24 >= 12 ? 'PM' : 'AM';
  const endHour12 = endHour24 % 12 === 0 ? 12 : endHour24 % 12;
  const endStr = `${endHour12}:${String(endMin).padStart(2, '0')} ${endPeriod}`;
  return `${startTime} – ${endStr} IST`;
}

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function timeStrToMin(t: string): number {
  const startPart = String(t).split(/[–-]/)[0]?.trim() || t;
  const periodMatch = String(t).match(/\b(AM|PM)\b/i);
  const normalized = /\b(AM|PM)\b/i.test(startPart)
    ? startPart
    : periodMatch
    ? `${startPart} ${periodMatch[1].toUpperCase()}`
    : startPart;
  const m = normalized.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if (!m) return 0;
  let h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  const period = (m[3] || '').toUpperCase();
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return h * 60 + min;
}

function minToTimeStr(totalMin: number): string {
  let h = Math.floor(totalMin / 60) % 24;
  const min = totalMin % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${String(min).padStart(2, '0')} ${period}`;
}

function parseBreakMins(rule?: string): number {
  if (!rule) return 0;
  const low = rule.toLowerCase();
  if (low.includes('no')) return 0;
  const m = rule.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

function parseMinNoticeMs(rule?: string): number {
  if (!rule) return 24 * 60 * 60 * 1000;
  const low = rule.toLowerCase();
  if (low.includes('same') || low.includes('none') || low.includes('no')) return 0;
  const m = rule.match(/(\d+)/);
  if (!m) return 24 * 60 * 60 * 1000;
  const n = parseInt(m[1], 10);
  if (low.includes('day')) return n * 24 * 3600 * 1000;
  if (low.includes('min')) return n * 60 * 1000;
  return n * 3600 * 1000; // hours
}

function parseMaxAdvanceDays(rule?: string): number {
  if (!rule) return 90;
  const low = rule.toLowerCase();
  const m = rule.match(/(\d+)/);
  const n = m ? parseInt(m[1], 10) : 1;
  if (low.includes('week')) return n * 7;
  if (low.includes('month')) return n * 30;
  if (low.includes('year')) return n * 365;
  return n;
}

function parseMaxSessionsPerDay(rule?: string): number {
  if (!rule) return 999;
  if (rule.toLowerCase().includes('no')) return 999;
  const m = rule.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 999;
}

function getDayAvailabilityFromSettings(
  year: number,
  month: number,
  day: number,
  weeklyHours: any[] | null,
  blockedDates: any[] | null,
  bookingRules: any | null,
  allBookedSlots: Array<{ date: string; timeSlot: string; durationMins: number }>
): { status: 'open' | 'few' | 'unavailable' | 'holiday'; holidayReason?: string } {
  const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const now = new Date();
  const todayIso = toLocalIsoDate(now);
  if (iso < todayIso) return { status: 'unavailable' };

  const maxAdvanceDays = parseMaxAdvanceDays(bookingRules?.clientsCanBookUpTo);
  const maxDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + maxAdvanceDays);
  if (iso > toLocalIsoDate(maxDate)) return { status: 'unavailable' };

  if (Array.isArray(blockedDates)) {
    const matchedHoliday = blockedDates.find((b) => b?.from && b?.to && iso >= b.from && iso <= b.to);
    if (matchedHoliday) {
      return {
        status: 'holiday',
        holidayReason: matchedHoliday.reason || 'Holiday / Blocked Date',
      };
    }
  }

  const maxPerDay = parseMaxSessionsPerDay(bookingRules?.mostSessionsInOneDay);
  const dayBookingsCount = allBookedSlots.filter((b) => b.date === iso).length;
  if (dayBookingsCount >= maxPerDay) return { status: 'unavailable' };

  const dow = new Date(year, month, day).getDay();
  const fullDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dow];

  if (Array.isArray(weeklyHours) && weeklyHours.length > 0) {
    const dayAvail = weeklyHours.find((d) => d.day === fullDayName);
    if (!dayAvail || !dayAvail.enabled || !Array.isArray(dayAvail.ranges) || dayAvail.ranges.length === 0) {
      return { status: 'unavailable' };
    }
    const minNoticeMs = parseMinNoticeMs(bookingRules?.minimumNotice);
    const earliestMs = now.getTime() + minNoticeMs;
    const lastRangeEndMin = Math.max(...dayAvail.ranges.map((r: any) => timeStrToMin(r.to)));
    const dayEndMs = new Date(year, month, day, Math.floor(lastRangeEndMin / 60), lastRangeEndMin % 60).getTime();
    if (dayEndMs <= earliestMs) return { status: 'unavailable' };
    return { status: dayBookingsCount > 2 ? 'few' : 'open' };
  }

  const minNoticeMs = parseMinNoticeMs(bookingRules?.minimumNotice);
  const earliestMs = now.getTime() + minNoticeMs;
  const defaultDayEndMs = new Date(year, month, day, 19, 0).getTime();
  if (defaultDayEndMs <= earliestMs) return { status: 'unavailable' };

  if (dow === 0) return { status: 'unavailable' };
  return { status: dayBookingsCount > 2 ? 'few' : 'open' };
}

function getDobBounds(consultationId: string): { min: string; max: string } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const minDate = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
  let maxDate = today;

  if (consultationId === 'love') {
    maxDate = new Date(today.getFullYear() - 16, today.getMonth(), today.getDate());
  } else if (consultationId === 'marriage') {
    maxDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
  } else if (consultationId === 'health') {
    maxDate = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate());
  }

  return {
    min: toLocalIsoDate(minDate),
    max: toLocalIsoDate(maxDate),
  };
}

function validateConsultationDob(dobStr: string, consultationId: string): string | null {
  if (!dobStr) return null;
  const parts = dobStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return 'Please select an appropriate date of birth.';
  }
  const [y, m, d] = parts;
  const dob = new Date(y, m - 1, d);
  if (dob.getFullYear() !== y || dob.getMonth() !== m - 1 || dob.getDate() !== d) {
    return 'Please select an appropriate date of birth.';
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (dob > today) {
    return 'Date of birth cannot be a future date. Please select an appropriate date of birth.';
  }

  const minDate = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
  if (dob < minDate) {
    return 'Age cannot be more than 120 years. Please select an appropriate date of birth.';
  }

  if (consultationId === 'love') {
    const minLoveDob = new Date(today.getFullYear() - 16, today.getMonth(), today.getDate());
    if (dob > minLoveDob) {
      return 'For Love Consultation, age must be at least 16 years. Please select an appropriate date of birth.';
    }
  } else if (consultationId === 'marriage') {
    const minMarriageDob = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
    if (dob > minMarriageDob) {
      return 'For Marriage Consultation, age must be at least 18 years. Please select an appropriate date of birth.';
    }
  } else if (consultationId === 'health') {
    const minHealthDob = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate());
    if (dob > minHealthDob) {
      return 'For Health Consultation, age must be at least 6 months. Please select an appropriate date of birth.';
    }
  }

  return null;
}

const BOOKING_STEPS = [
  { key: 'step_type', num: 1, label: 'Type' },
  { key: 'step_datetime', num: 2, label: 'Date & time' },
  { key: 'step_details', num: 3, label: 'Your details' },
  { key: 'step_review', num: 4, label: 'Review & pay' },
] as const;

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function parseDateParts(isoDate: string): { weekday: string; day: string; month: string } {
  const dt = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(dt.getTime())) {
    return { weekday: 'MON', day: '2', month: 'NOV' };
  }
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const day = String(dt.getDate());
  const month = dt.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  return { weekday, day, month };
}

function formatReadableDate(isoDate: string): string {
  const { weekday, day, month } = parseDateParts(isoDate);
  const w = weekday.charAt(0) + weekday.slice(1).toLowerCase();
  const m = month.charAt(0) + month.slice(1).toLowerCase();
  return `${w} ${day} ${m}`;
}

function addDaysLabel(isoDate: string): string {
  const dt = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return 'Tue 3 Nov';
  dt.setDate(dt.getDate() - 1);
  const w = dt.toLocaleDateString('en-US', { weekday: 'short' });
  const d = dt.getDate();
  const m = dt.toLocaleDateString('en-US', { month: 'short' });
  return `${w} ${d} ${m}`;
}

function normalizeDobToIso(rawDob?: string): string {
  if (!rawDob) return '';
  const trimmed = rawDob.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const ddmmyyyy = trimmed.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (ddmmyyyy) {
    return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 8) {
    return `${digits.slice(4, 8)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`;
  }
  return '';
}

function parseSessionStartMs(isoDate: string, timeRange: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const startPart = (String(timeRange || '').split(/[–-]/)[0] ?? '').replace(/\./g, '').trim();
  const match = startPart.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  const period = (match[3] ?? 'AM').toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ms = new Date(`${isoDate}T${hh}:${mm}:00+05:30`).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function getStudentAutofillDefaults(
  user: {
    fullName?: string;
    email?: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    birthTime?: string;
    city?: string;
  } | null
): {
  fullName: string;
  phoneNumber: string;
  dob: string;
  birthTime: string;
  city: string;
} {
  let rawProfile: string | null = null;
  let profile: {
    fullName?: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    birthTime?: string;
    city?: string;
    placeOfBirth?: string;
  } = {};

  try {
    if (user?.email) {
      rawProfile = localStorage.getItem(`divine_student_profile_${user.email.toLowerCase()}`);
      if (rawProfile) {
        profile = JSON.parse(rawProfile);
      }
    }
  } catch {
    // ignore storage errors
  }

  const dbOrLocalDob = user?.dateOfBirth || profile.dateOfBirth;
  const dbOrLocalBirthTime = user?.birthTime || profile.birthTime || '';
  const dbOrLocalCity = user?.city || profile.placeOfBirth || profile.city;
  const dbOrLocalPhone = user?.phoneNumber || profile.phoneNumber || '';
  const hasAnyStoredSource = Boolean(
    rawProfile || user?.dateOfBirth || user?.birthTime || user?.city || user?.phoneNumber
  );

  return {
    fullName: user?.fullName || profile.fullName || 'Priya Sharma',
    phoneNumber: dbOrLocalPhone,
    dob: normalizeDobToIso(dbOrLocalDob) || (!hasAnyStoredSource ? '1995-05-14' : ''),
    birthTime: dbOrLocalBirthTime,
    city: dbOrLocalCity || (!hasAnyStoredSource ? 'Bengaluru' : ''),
  };
}

export const Consultations: React.FC = () => {
  const { user } = useAuth();
  const storageKey = `divine_student_next_consultation_${(user?.email || 'guest').toLowerCase()}`;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState<ConsultationsView>('overview');

  const [nextSession, setNextSession] = useState<NextSessionState | null>(null);
  const [upcomingSessions, setUpcomingSessions] = useState<NextSessionState[]>([]);
  const [actionSession, setActionSession] = useState<NextSessionState | null>(null);
  const [pastSessions, setPastSessions] = useState<PastSessionItem[]>([]);
  const [pastPage, setPastPage] = useState(1);
  const [pendingAdminRow, setPendingAdminRow] = useState<any | null>(null);
  const [expiredAdminRows, setExpiredAdminRows] = useState<any[]>([]);
  const [declineTargetRow, setDeclineTargetRow] = useState<any | null>(null);
  const [editingConsultationId, setEditingConsultationId] = useState<string | null>(null);
  const autoPayTriggeredRef = React.useRef<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const loadConsultations = async () => {
      try {
        const rows = await apiFetch<any[]>('/consultations/my');
        if (!active || !Array.isArray(rows)) return;

        const payParamId = new URLSearchParams(window.location.search).get('pay');
        const payRow = payParamId ? rows.find((r) => r.id === payParamId) : null;

        const mapRowToSession = (row: any): NextSessionState => {
          const rawDate = row.date || row.scheduledAt || row.createdAt || Date.now();
          const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(String(rawDate))
            ? String(rawDate)
            : new Date(rawDate).toISOString().split('T')[0];
          const { weekday, day, month } = parseDateParts(isoDate);
          const catalogItem = CONSULTATION_CATALOG.find(
            (c) => c.title.toLowerCase() === String(row.type || row.topic || '').toLowerCase()
          );
          return {
            id: row.id,
            title: row.type || row.topic || 'Numerology Consultation',
            weekday,
            day,
            month,
            isoDate,
            timeRange: row.timeSlot || '4:00 – 4:45 PM IST',
            format: row.format || 'Google Meet video call',
            statusLabel:
              row.status === 'confirmed'
                ? 'Confirmed by Teejaswinni'
                : row.status === 'cancelled'
                ? 'Cancelled'
                : 'Pending confirmation',
            isConfirmed: row.status === 'confirmed',
            isCancelled: row.status === 'cancelled',
            paymentStatus: row.paymentStatus === 'pending' ? 'pending' : 'paid',
            amount: Number(row.amount || catalogItem?.totalPrice || 2499),
            checklist: catalogItem?.checklist || [
              'Find a quiet place with good internet.',
              'Keep your full name and date of birth handy.',
              'Write down the two or three questions that matter most.',
            ],
            meetUrl: row.meetUrl || 'https://meet.google.com/new',
          };
        };

        const now = Date.now();
        const isUnpaidExpired = (r: any) => {
          if (r.status === 'expired') return true;
          if (r.paymentStatus === 'pending' && r.status !== 'cancelled') {
            const startMs = parseSessionStartMs(String(r.date || ''), String(r.timeSlot || ''));
            return startMs !== null && now >= startMs;
          }
          return false;
        };

        const expiredList = rows.filter(isUnpaidExpired);
        setExpiredAdminRows(expiredList);

        const activeRows = rows.filter(
          (r) => (r.status === 'confirmed' || r.status === 'pending') && !isUnpaidExpired(r)
        );

        const mappedList = activeRows
          .map(mapRowToSession)
          .sort((a, b) => {
            const aMs = parseSessionStartMs(a.isoDate, a.timeRange) ?? Number.MAX_SAFE_INTEGER;
            const bMs = parseSessionStartMs(b.isoDate, b.timeRange) ?? Number.MAX_SAFE_INTEGER;
            return aMs - bMs;
          });

        setUpcomingSessions(mappedList);
        setNextSession(mappedList[0] || null);

        const pendingRow =
          payRow && payRow.paymentStatus === 'pending' && payRow.status !== 'cancelled' && !isUnpaidExpired(payRow)
            ? payRow
            : rows.find((r) => r.paymentStatus === 'pending' && r.status !== 'cancelled' && !isUnpaidExpired(r)) || null;
        setPendingAdminRow(pendingRow);

        const pastRows = rows.filter((r) => r.status === 'completed' || r.status === 'cancelled');
        setPastSessions(
          pastRows.map((r) => {
            const dt = new Date(r.scheduledAt || r.createdAt || Date.now());
            const dateLabel = dt.toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            let parsedSummary: { keyNumbers?: string; notes?: string; actionSteps?: string[] } | null = null;
            if (r.summaryWritten) {
              try {
                const obj = JSON.parse(String(r.summaryWritten));
                if (obj && typeof obj === 'object') parsedSummary = obj;
              } catch {
                parsedSummary = { notes: String(r.summaryWritten) };
              }
            }
            return {
              id: r.id,
              title: r.type || r.topic || 'Numerology Consultation',
              dateLabel,
              timeSlot: r.timeSlot || '',
              durationMins: r.durationMins || 45,
              status: r.status === 'cancelled' ? ('Cancelled' as any) : ('Completed' as const),
              studentName: r.studentName || user?.fullName || '',
              dob: r.dob || '',
              birthTime: r.birthTime || '',
              birthPlace: r.birthPlace || '',
              partnerName: r.partnerName || '',
              partnerDob: r.partnerDob || '',
              format: r.format || 'Google Meet video call',
              language: r.language || 'English',
              priceDisplay: r.amount ? `₹${Number(r.amount).toLocaleString('en-IN')}` : '₹2,499',
              amount: Number(r.amount || 2499),
              paymentStatus:
                r.paymentStatus === 'pending'
                  ? 'pending'
                  : r.paymentStatus === 'refund_initiated'
                  ? 'refund_initiated'
                  : r.paymentStatus === 'refunded'
                  ? 'refunded'
                  : r.paymentStatus === 'failed'
                  ? 'failed'
                  : 'paid',
              invoiceId: r.invoiceSnapshot?.invoiceNo || r.receiptId || `INV-${String(r.id).slice(-6).toUpperCase()}`,
              invoiceSnapshot: r.invoiceSnapshot || null,
              rating: r.invoiceSnapshot?._meta?.rating || null,
              summary: {
                keyNumbers: parsedSummary?.keyNumbers || 'Personal Numerology Consultation',
                notes: parsedSummary?.notes || r.summaryNotes || r.notes || 'Session completed with Teejaswinni.',
                actionSteps:
                  Array.isArray(parsedSummary?.actionSteps) && parsedSummary.actionSteps.length > 0
                    ? parsedSummary.actionSteps
                    : ['Follow the personalized numerology guidance discussed in your session.'],
              },
            };
          })
        );
      } catch (err) {
        console.error('Failed to fetch student consultations:', err);
      }
    };
    loadConsultations();
    const pollTimer = setInterval(loadConsultations, 8000);
    const onVis = () => {
      if (document.visibilityState === 'visible') loadConsultations();
    };
    window.addEventListener('focus', loadConsultations);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      active = false;
      clearInterval(pollTimer);
      window.removeEventListener('focus', loadConsultations);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [user?.email]);

  // Admin-configured Availability & Prices synced from PostgreSQL
  const [adminSettings, setAdminSettings] = useState<{
    weeklyHours: any[] | null;
    blockedDates: any[] | null;
    bookingRules: any | null;
    categoryPrices: any[] | null;
  }>({ weeklyHours: null, blockedDates: null, bookingRules: null, categoryPrices: null });

  const [allBookedSlots, setAllBookedSlots] = useState<Array<{ date: string; timeSlot: string; durationMins: number }>>([]);

  useEffect(() => {
    let active = true;
    const fetchSettings = () => {
      apiFetch<any>('/consultations/settings')
        .then((s) => {
          if (!active || !s) return;
          setAdminSettings({
            weeklyHours: Array.isArray(s.weeklyHours) ? s.weeklyHours : null,
            blockedDates: Array.isArray(s.blockedDates) ? s.blockedDates : null,
            bookingRules: s.bookingRules || null,
            categoryPrices: Array.isArray(s.categoryPrices) ? s.categoryPrices : null,
          });
        })
        .catch((err) => console.error('Failed to load consultation settings:', err));
    };
    fetchSettings();
    window.addEventListener('focus', fetchSettings);
    const onVis = () => {
      if (document.visibilityState === 'visible') fetchSettings();
    };
    document.addEventListener('visibilitychange', onVis);
    const interval = setInterval(fetchSettings, view === 'step_datetime' ? 5000 : 8000);
    return () => {
      active = false;
      window.removeEventListener('focus', fetchSettings);
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(interval);
    };
  }, [view]);

  const dynamicCatalog = React.useMemo<ConsultationTypeItem[]>(() => {
    if (!adminSettings.categoryPrices || adminSettings.categoryPrices.length === 0) {
      return CONSULTATION_CATALOG;
    }
    return CONSULTATION_CATALOG.map((item) => {
      const match = adminSettings.categoryPrices!.find((p: any) => {
        const cat = String(p.category || '').toLowerCase();
        return cat && item.title.toLowerCase().includes(cat);
      });
      if (!match) return item;
      if (match.onWebsite === false || match.active === false) {
        return { ...item, hidden: true } as ConsultationTypeItem & { hidden?: boolean };
      }
      const totalPrice = Number(match.price ?? item.totalPrice);
      const baseFee = Math.round(totalPrice / 1.18);
      const gstAmount = totalPrice - baseFee;
      const durationMins = Number(match.lengthMin ?? match.durationMin ?? item.durationMins);
      return {
        ...item,
        description: match.description ? String(match.description) : item.description,
        durationMins,
        baseFee,
        gstAmount,
        totalPrice,
        priceDisplay: `₹${totalPrice.toLocaleString('en-IN')}`,
      };
    }).filter((item: any) => !item.hidden);
  }, [adminSettings.categoryPrices]);

  // Multi-step booking state (Choose Type -> Date & Time -> Your Details -> Review & Pay -> Payment Done)
  const todayIso = toLocalIsoDate(new Date());
  const [selectedType, setSelectedType] = useState<ConsultationTypeItem>(CONSULTATION_CATALOG[0]);
  const [bookDate, setBookDate] = useState(todayIso);
  const bookedSlotsForDate = React.useMemo(
    () => allBookedSlots.filter((b) => b.date === bookDate),
    [allBookedSlots, bookDate]
  );
  const [calendarYear, setCalendarYear] = useState(() => new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().getMonth());
  const [hasPickedDateTime, setHasPickedDateTime] = useState(false);
  const [selectedStartSlot, setSelectedStartSlot] = useState('3:00 PM');

  useEffect(() => {
    let active = true;
    apiFetch<Array<{ date: string; timeSlot: string; durationMins: number }>>('/consultations/booked-slots')
      .then((rows) => {
        if (!active || !Array.isArray(rows)) return;
        setAllBookedSlots(rows);
      })
      .catch(() => setAllBookedSlots([]));
    return () => {
      active = false;
    };
  }, [bookDate, view]);
  const [bookFormat, setBookFormat] = useState<'Google Meet video call' | 'Phone call'>(
    'Google Meet video call'
  );
  const bookSlot = formatSlotRange(selectedStartSlot, selectedType.durationMins);
  const [bookingFor, setBookingFor] = useState<'Myself' | 'Someone else'>('Myself');
  const [studentNameInput, setStudentNameInput] = useState(
    () => getStudentAutofillDefaults(user).fullName
  );
  const [dobInput, setDobInput] = useState(() => getStudentAutofillDefaults(user).dob);
  const [dobFocused, setDobFocused] = useState(false);
  const [birthTimeInput, setBirthTimeInput] = useState(
    () => getStudentAutofillDefaults(user).birthTime
  );
  const [birthTimeFocused, setBirthTimeFocused] = useState(false);
  const [birthPlaceInput, setBirthPlaceInput] = useState(
    () => getStudentAutofillDefaults(user).city
  );
  const [phoneNumberInput, setPhoneNumberInput] = useState(
    () => getStudentAutofillDefaults(user).phoneNumber
  );
  const [partnerNameInput, setPartnerNameInput] = useState('');
  const [partnerDobInput, setPartnerDobInput] = useState('');
  const [partnerDobFocused, setPartnerDobFocused] = useState(false);
  const [bookNotes, setBookNotes] = useState('');
  const [bookingLanguage, setBookingLanguage] = useState<'English' | 'Kannada' | 'Hindi'>('English');

  // Payment Done Page state
  const [paymentDoneData, setPaymentDoneData] = useState<{
    title: string;
    dateTimeDisplay: string;
    isoDate: string;
    receiptId: string;
    email: string;
  }>({
    title: 'Love Consultation',
    dateTimeDisplay: 'Mon 2 Nov, 3:00 PM – 3:45 PM IST',
    isoDate: '2026-11-02',
    receiptId: 'INV-2063',
    email: user?.email || 'priya.sharma@gmail.com',
  });

  const [paymentFailedData, setPaymentFailedData] = useState<{
    title: string;
    dateTimeDisplay: string;
    amountDisplay: string;
    errorMessage: string;
    retrySession?: NextSessionState | null;
  }>({
    title: 'Love Consultation',
    dateTimeDisplay: '',
    amountDisplay: '₹2,499',
    errorMessage: 'Your payment could not be completed. Please try again.',
    retrySession: null,
  });

  // Modals for Next Session & Past Sessions
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('2026-11-04');
  const [rescheduleSlot, setRescheduleSlot] = useState(TIME_SLOTS[0]);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showJoinInfoModal, setShowJoinInfoModal] = useState(false);
  const [activeSummary, setActiveSummary] = useState<PastSessionItem | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<PastSessionItem | null>(null);
  const [ratingTarget, setRatingTarget] = useState<PastSessionItem | null>(null);
  const [ratingStars, setRatingStars] = useState<number>(0);
  const [ratingComment, setRatingComment] = useState<string>('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const autoRateTriggeredRef = React.useRef<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string, duration = 1500) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, duration);
  };

  const dobBounds = getDobBounds(selectedType.id);
  const dobError = validateConsultationDob(dobInput, selectedType.id);
  const partnerDobError =
    selectedType.id === 'love' || selectedType.id === 'marriage'
      ? validateConsultationDob(partnerDobInput, selectedType.id)
      : null;

  // Toggles Myself <-> Someone else with editable student autofill
  const handleBookingForChange = (option: 'Myself' | 'Someone else') => {
    setBookingFor(option);
    if (option === 'Someone else') {
      setStudentNameInput('');
      setDobInput('');
      setDobFocused(false);
      setBirthTimeInput('');
      setBirthTimeFocused(false);
      setBirthPlaceInput('');
      setPhoneNumberInput('');
    } else {
      const defaults = getStudentAutofillDefaults(user);
      setStudentNameInput(defaults.fullName);
      setDobInput(defaults.dob);
      setBirthTimeInput(defaults.birthTime);
      setBirthPlaceInput(defaults.city);
      setPhoneNumberInput(defaults.phoneNumber);
    }
  };

  const findFirstAvailableDate = (durationMins: number): { dateIso: string; year: number; month: number; firstSlot: string } => {
    const now = new Date();
    const minNoticeMs = parseMinNoticeMs(adminSettings.bookingRules?.minimumNotice);
    const earliestAllowedMs = now.getTime() + minNoticeMs;
    const maxAdvanceDays = parseMaxAdvanceDays(adminSettings.bookingRules?.clientsCanBookUpTo);
    const breakMins = parseBreakMins(adminSettings.bookingRules?.breakBetweenSessions);
    const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    for (let offset = 0; offset <= Math.min(maxAdvanceDays, 90); offset++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      const avail = getDayAvailabilityFromSettings(
        d.getFullYear(),
        d.getMonth(),
        d.getDate(),
        adminSettings.weeklyHours,
        adminSettings.blockedDates,
        adminSettings.bookingRules,
        allBookedSlots
      );
      if (avail.status === 'unavailable' || avail.status === 'holiday') continue;

      const iso = toLocalIsoDate(d);
      const dayAvail = adminSettings.weeklyHours?.find((w: any) => w.day === DAY_NAMES[d.getDay()]);
      const dayBookings = allBookedSlots.filter((b) => b.date === iso);

      let candidateMins: number[] = [];
      if (dayAvail && Array.isArray(dayAvail.ranges) && dayAvail.ranges.length > 0) {
        for (const r of dayAvail.ranges) {
          const rStart = timeStrToMin(r.from);
          const rEnd = timeStrToMin(r.to);
          for (let m = rStart; m + durationMins <= rEnd; m += 15) {
            if (!candidateMins.includes(m)) candidateMins.push(m);
          }
        }
        candidateMins.sort((a, b) => a - b);
      } else {
        candidateMins = [...MORNING_SLOTS, ...AFTERNOON_SLOTS, ...EVENING_SLOTS].map(timeStrToMin);
      }

      const firstValidMin = candidateMins.find((m) => {
        const slotStartMs = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60).getTime();
        if (slotStartMs <= earliestAllowedMs) return false;
        const slotEndWithBreak = m + durationMins + breakMins;
        return !dayBookings.some((b) => {
          const bStart = timeStrToMin(b.timeSlot);
          const bEndWithBreak = bStart + (b.durationMins || 45) + breakMins;
          return m < bEndWithBreak && slotEndWithBreak > bStart;
        });
      });

      if (firstValidMin !== undefined) {
        return {
          dateIso: iso,
          year: d.getFullYear(),
          month: d.getMonth(),
          firstSlot: minToTimeStr(firstValidMin),
        };
      }
    }

    return {
      dateIso: toLocalIsoDate(now),
      year: now.getFullYear(),
      month: now.getMonth(),
      firstSlot: '',
    };
  };

  const openReviewForAdminBooking = (row: any) => {
    const defaults = getStudentAutofillDefaults(user);
    const matchedCat =
      dynamicCatalog.find((c) => c.title.toLowerCase() === String(row.type || '').toLowerCase()) ||
      dynamicCatalog[0] ||
      CONSULTATION_CATALOG[0];
    const isoDate =
      row.date && /^\d{4}-\d{2}-\d{2}$/.test(String(row.date))
        ? String(row.date)
        : toLocalIsoDate(new Date());
    const dObj = new Date(`${isoDate}T12:00:00`);
    const startPart = String(row.timeSlot || '11:00 AM').split(/[–-]/)[0]?.trim() || '11:00 AM';
    const periodMatch = String(row.timeSlot || '').match(/\b(AM|PM)\b/i);
    const normSlot = /\b(AM|PM)\b/i.test(startPart)
      ? startPart
      : periodMatch
      ? `${startPart} ${periodMatch[1].toUpperCase()}`
      : startPart;

    setEditingConsultationId(row.id);
    setSelectedType(matchedCat);
    setCalendarYear(Number.isNaN(dObj.getTime()) ? new Date().getFullYear() : dObj.getFullYear());
    setCalendarMonth(Number.isNaN(dObj.getTime()) ? new Date().getMonth() : dObj.getMonth());
    setBookDate(isoDate);
    setSelectedStartSlot(normSlot);
    setHasPickedDateTime(true);
    setBookFormat(row.format === 'Phone call' ? 'Phone call' : 'Google Meet video call');
    setBookingLanguage(
      row.language === 'Kannada' || row.language === 'Hindi' ? row.language : 'English'
    );
    setBookingFor(row.bookingFor === 'Someone else' ? 'Someone else' : 'Myself');
    setStudentNameInput(row.studentName || defaults.fullName);
    setDobInput(row.dob || defaults.dob);
    setBirthTimeInput(row.birthTime || defaults.birthTime || '');
    setBirthPlaceInput(row.birthPlace || defaults.city);
    setPhoneNumberInput(row.studentPhone || row.phoneNumber || row.user?.phoneNumber || defaults.phoneNumber);
    setPartnerNameInput(row.partnerName || '');
    setPartnerDobInput(row.partnerDob || '');
    setBookNotes(row.notes || '');
    setView('step_review');
  };

  // Opens Step 1: Choose Type Page
  const startBookingFlow = (item?: ConsultationTypeItem) => {
    setEditingConsultationId(null);
    const defaults = getStudentAutofillDefaults(user);
    const chosenType = item || dynamicCatalog[0] || CONSULTATION_CATALOG[0];
    const firstAvail = findFirstAvailableDate(chosenType.durationMins);
    setSelectedType(chosenType);
    setHasPickedDateTime(false);
    setCalendarYear(firstAvail.year);
    setCalendarMonth(firstAvail.month);
    setBookDate('');
    setSelectedStartSlot('');
    setBookFormat('Google Meet video call');
    setBookingFor('Myself');
    setStudentNameInput(defaults.fullName);
    setDobInput(defaults.dob);
    setDobFocused(false);
    setBirthTimeInput(defaults.birthTime);
    setBirthTimeFocused(false);
    setBirthPlaceInput(defaults.city);
    setPhoneNumberInput(defaults.phoneNumber);
    setPartnerNameInput('');
    setPartnerDobInput('');
    setPartnerDobFocused(false);
    setBookNotes('');
    setBookingLanguage('English');
    setView('step_type');
  };

  // Completes booking -> pre-flight validates -> launches Razorpay -> persists to DB + opens Payment Done Page
  const handleCompletePayment = async () => {
    const isAutoConfirm = adminSettings.bookingRules?.confirmationMode === 'auto';
    const bookingStatus = isAutoConfirm ? 'confirmed' : 'pending';
    const finishBooking = async (receiptId: string) => {
      const { weekday, day, month } = parseDateParts(bookDate);
      const dateTimeDisplay = `${formatReadableDate(bookDate)}, ${bookSlot}`;
      let createdId = editingConsultationId || `sess-${Date.now()}`;
      const finalStatus = editingConsultationId ? 'confirmed' : bookingStatus;
      try {
        const payload = {
          topic: selectedType.title,
          type: selectedType.title,
          durationMins: selectedType.durationMins,
          date: bookDate,
          timeSlot: bookSlot,
          format: bookFormat,
          language: bookingLanguage,
          bookingFor,
          studentName: studentNameInput || user?.fullName || 'Student',
          studentPhone: phoneNumberInput.trim(),
          dob: dobInput,
          birthTime: birthTimeInput,
          birthPlace: birthPlaceInput,
          partnerName: partnerNameInput,
          partnerDob: partnerDobInput,
          notes: bookNotes,
          amount: selectedType.totalPrice,
          receiptId,
          paymentStatus: 'paid',
          paymentMethod: 'Razorpay',
          status: finalStatus,
        };
        if (editingConsultationId) {
          await apiFetch<any>(`/consultations/${editingConsultationId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          });
        } else {
          const created = await apiFetch<any>('/consultations', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          if (created?.id) createdId = created.id;
        }
      } catch (err: any) {
        console.error('Failed to persist consultation booking:', err);
        setPaymentFailedData({
          title: selectedType.title,
          dateTimeDisplay,
          amountDisplay: selectedType.priceDisplay,
          errorMessage: err?.message || 'Could not confirm your booking. Please try again.',
          retrySession: null,
        });
        setView('payment_failed');
        return;
      }
      const wasAdminBooked = Boolean(editingConsultationId);
      setEditingConsultationId(null);
      setPendingAdminRow(null);
      window.dispatchEvent(new Event('consultation-updated'));
      const newSessionObj: NextSessionState = {
        id: createdId,
        title: selectedType.title,
        weekday,
        day,
        month,
        isoDate: bookDate,
        timeRange: bookSlot,
        format: bookFormat,
        statusLabel: wasAdminBooked || isAutoConfirm ? 'Confirmed by Teejaswinni' : 'Pending confirmation',
        isConfirmed: wasAdminBooked || isAutoConfirm,
        isCancelled: false,
        checklist: selectedType.checklist,
        meetUrl: 'https://meet.google.com/new',
      };
      setUpcomingSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== createdId && !s.isCancelled);
        const merged = [...filtered, newSessionObj].sort((a, b) => {
          const aMs = parseSessionStartMs(a.isoDate, a.timeRange) ?? Number.MAX_SAFE_INTEGER;
          const bMs = parseSessionStartMs(b.isoDate, b.timeRange) ?? Number.MAX_SAFE_INTEGER;
          return aMs - bMs;
        });
        setNextSession(merged[0] || newSessionObj);
        return merged;
      });
      setPaymentDoneData({
        title: selectedType.title,
        dateTimeDisplay,
        isoDate: bookDate,
        receiptId,
        email: user?.email || '',
      });
      setView('payment_done');
    };

    try {
      await apiFetch('/consultations/validate-before-payment', {
        method: 'POST',
        body: JSON.stringify({
          id: editingConsultationId || undefined,
          type: selectedType.title,
          durationMins: selectedType.durationMins,
          date: bookDate,
          timeSlot: bookSlot,
          dob: dobInput,
          partnerDob: partnerDobInput,
          studentPhone: phoneNumberInput.trim(),
        }),
      });
    } catch (err: any) {
      showToast(err?.message || 'Selected slot is no longer available. Please choose another time.', 3000);
      return;
    }

    openRazorpayCheckout({
      amount: selectedType.totalPrice,
      title: selectedType.title,
      description: `${selectedType.durationMins} min consultation`,
      studentName: studentNameInput || user?.fullName || 'Student',
      studentEmail: user?.email || '',
      studentPhone: user?.phoneNumber || '',
      onSuccess: ({ paymentId }) => {
        void finishBooking(paymentId || `INV-${Math.floor(2000 + Math.random() * 7999)}`);
      },
      onFailure: (msg) => {
        apiFetch('/consultations/release-hold', { method: 'POST' }).catch(() => {});
        if (msg && msg !== 'Payment window closed.') {
          setPaymentFailedData({
            title: selectedType.title,
            dateTimeDisplay: `${formatReadableDate(bookDate)}, ${bookSlot}`,
            amountDisplay: selectedType.priceDisplay,
            errorMessage: msg,
            retrySession: null,
          });
          setView('payment_failed');
        }
      },
    });
  };

  const handlePayPendingSession = async (sessionToPay: NextSessionState) => {
    const payAmount = sessionToPay.amount || 2499;
    const dateTimeLabel = `${sessionToPay.weekday} ${sessionToPay.day} ${sessionToPay.month}, ${sessionToPay.timeRange}`;
    try {
      await apiFetch('/consultations/validate-before-payment', {
        method: 'POST',
        body: JSON.stringify({
          id: sessionToPay.id,
          type: sessionToPay.title,
          date: sessionToPay.isoDate,
          timeSlot: sessionToPay.timeRange,
        }),
      });
    } catch (err: any) {
      showToast(err?.message || 'Selected slot is no longer available. Please choose another time.', 3000);
      return;
    }

    openRazorpayCheckout({
      amount: payAmount,
      title: sessionToPay.title,
      description: `Consultation payment (${sessionToPay.weekday} ${sessionToPay.day} ${sessionToPay.month})`,
      studentName: user?.fullName || 'Student',
      studentEmail: user?.email || '',
      studentPhone: user?.phoneNumber || '',
      onSuccess: async ({ paymentId }) => {
        try {
          await apiFetch(`/consultations/${sessionToPay.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              paymentStatus: 'paid',
              paymentMethod: 'Razorpay',
              status: 'confirmed',
              receiptId: paymentId,
            }),
          });
        } catch (err: any) {
          console.error('Failed to update consultation payment status:', err);
          setPaymentFailedData({
            title: sessionToPay.title,
            dateTimeDisplay: dateTimeLabel,
            amountDisplay: `₹${payAmount.toLocaleString('en-IN')}`,
            errorMessage: err?.message || 'Could not record your payment. Please try again.',
            retrySession: sessionToPay,
          });
          setView('payment_failed');
          return;
        }
        setNextSession((prev) =>
          prev && prev.id === sessionToPay.id
            ? { ...prev, paymentStatus: 'paid', isConfirmed: true, statusLabel: 'Confirmed by Teejaswinni' }
            : prev
        );
        setUpcomingSessions((prev) =>
          prev.map((s) =>
            s.id === sessionToPay.id
              ? { ...s, paymentStatus: 'paid', isConfirmed: true, statusLabel: 'Confirmed by Teejaswinni' }
              : s
          )
        );
        setPendingAdminRow((prev: any) => (prev?.id === sessionToPay.id ? null : prev));
        window.dispatchEvent(new Event('consultation-updated'));
        showToast('Payment completed! Your consultation is confirmed.');
      },
      onFailure: (msg) => {
        apiFetch('/consultations/release-hold', { method: 'POST' }).catch(() => {});
        if (msg && msg !== 'Payment window closed.') {
          setPaymentFailedData({
            title: sessionToPay.title,
            dateTimeDisplay: dateTimeLabel,
            amountDisplay: `₹${payAmount.toLocaleString('en-IN')}`,
            errorMessage: msg,
            retrySession: sessionToPay,
          });
          setView('payment_failed');
        }
      },
    });
  };

  useEffect(() => {
    const payParamId = new URLSearchParams(window.location.search).get('pay');
    if (
      payParamId &&
      pendingAdminRow &&
      pendingAdminRow.id === payParamId &&
      autoPayTriggeredRef.current !== payParamId
    ) {
      const startMs = parseSessionStartMs(String(pendingAdminRow.date || ''), String(pendingAdminRow.timeSlot || ''));
      if (startMs === null || Date.now() < startMs) {
        autoPayTriggeredRef.current = payParamId;
        openReviewForAdminBooking(pendingAdminRow);
      }
    }
  }, [pendingAdminRow]);

  useEffect(() => {
    const rateParamId = new URLSearchParams(window.location.search).get('rate');
    if (rateParamId && autoRateTriggeredRef.current !== rateParamId) {
      const match = pastSessions.find(
        (s) => s.id === rateParamId && String(s.status) !== 'Cancelled' && !s.rating
      );
      if (match) {
        autoRateTriggeredRef.current = rateParamId;
        setRatingTarget(match);
        setRatingStars(0);
        setRatingComment('');
      }
    }
  }, [pastSessions]);

  const handleDismissExpiredRow = async (rowId: string) => {
    try {
      await apiFetch(`/consultations/${rowId}`, { method: 'DELETE' });
    } catch {
      // Ignore if already deleted
    }
    setExpiredAdminRows((prev) => prev.filter((r) => r.id !== rowId));
    setPendingAdminRow((prev: any) => (prev?.id === rowId ? null : prev));
    if (editingConsultationId === rowId) {
      setEditingConsultationId(null);
      setView('overview');
    }
    window.dispatchEvent(new Event('consultation-updated'));
  };

  const handleConfirmDecline = async () => {
    if (!declineTargetRow) return;
    const targetId = declineTargetRow.id;
    try {
      await apiFetch(`/consultations/${targetId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
    } catch (err: any) {
      console.error('Failed to decline consultation:', err);
      showToast(err?.message || 'Could not decline consultation. Please try again.', 3500);
      return;
    }
    setUpcomingSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== targetId);
      setNextSession(remaining[0] || null);
      return remaining;
    });
    setPendingAdminRow((prev: any) => (prev?.id === targetId ? null : prev));
    if (editingConsultationId === targetId) {
      setEditingConsultationId(null);
      setView('overview');
    }
    setDeclineTargetRow(null);
    window.dispatchEvent(new Event('consultation-updated'));
    showToast('Consultation declined.');
  };

  const handleConfirmReschedule = async (e: React.FormEvent, slotOverride?: string) => {
    e.preventDefault();
    const target = actionSession || nextSession;
    if (!target) return;
    const chosenSlot = slotOverride || rescheduleSlot;
    const { weekday, day, month } = parseDateParts(rescheduleDate);
    let savedTimeSlot = chosenSlot;
    try {
      const updated = await apiFetch<any>(`/consultations/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          date: rescheduleDate,
          timeSlot: chosenSlot,
          status: target.isConfirmed ? 'confirmed' : 'pending',
        }),
      });
      if (updated?.timeSlot) savedTimeSlot = updated.timeSlot;
    } catch (err: any) {
      console.error('Failed to reschedule consultation in DB:', err);
      showToast(err?.message || 'Could not reschedule consultation. Please choose another slot.', 3500);
      return;
    }
    const updateOne = (s: NextSessionState): NextSessionState =>
      s.id === target.id
        ? {
            ...s,
            weekday,
            day,
            month,
            isoDate: rescheduleDate,
            timeRange: savedTimeSlot,
            isCancelled: false,
          }
        : s;
    setUpcomingSessions((prev) => {
      const nextList = prev.map(updateOne).sort((a, b) => {
        const aMs = parseSessionStartMs(a.isoDate, a.timeRange) ?? Number.MAX_SAFE_INTEGER;
        const bMs = parseSessionStartMs(b.isoDate, b.timeRange) ?? Number.MAX_SAFE_INTEGER;
        return aMs - bMs;
      });
      setNextSession(nextList[0] || null);
      return nextList;
    });
    setActionSession(null);
    setShowRescheduleModal(false);
    window.dispatchEvent(new Event('consultation-updated'));
    showToast(`Session rescheduled to ${weekday} ${day} ${month}, ${savedTimeSlot}.`);
  };

  const handleConfirmCancel = async () => {
    const target = actionSession || nextSession;
    if (!target) return;
    try {
      await apiFetch(`/consultations/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
    } catch (err: any) {
      console.error('Failed to cancel consultation in DB:', err);
      showToast(err?.message || 'Could not cancel consultation. Please try again.', 3500);
      return;
    }
    setUpcomingSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== target.id);
      setNextSession(remaining[0] || null);
      return remaining;
    });
    setActionSession(null);
    setShowCancelModal(false);
    showToast('Your consultation has been cancelled.');
  };

  const handleAddToCalendar = (titleText: string, isoDate: string, detailsText: string) => {
    const title = encodeURIComponent(`${titleText} with Teejaswinni`);
    const details = encodeURIComponent(detailsText);
    const timeMatch = detailsText.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
    const startMs = timeMatch ? parseSessionStartMs(isoDate, timeMatch[1]) : null;
    const fmtUtc = (ms: number) =>
      new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const datesParam =
      startMs !== null
        ? `${fmtUtc(startMs)}/${fmtUtc(startMs + 45 * 60 * 1000)}`
        : `${isoDate.replace(/-/g, '')}T093000Z/${isoDate.replace(/-/g, '')}T101500Z`;
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&dates=${datesParam}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const filteredCatalog = dynamicCatalog.filter((item) =>
    item.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const freeChangeCutoff = nextSession ? `${addDaysLabel(nextSession.isoDate)}, 4 PM` : '';
  const activeStepIndex = BOOKING_STEPS.findIndex((s) => s.key === view);
  const isBookingWizard = activeStepIndex !== -1;

  const isRowPastStart = (row: any) => {
    const startMs = parseSessionStartMs(String(row?.date || ''), String(row?.timeSlot || ''));
    return startMs !== null && nowTick >= startMs;
  };
  const livePendingAdminRow =
    pendingAdminRow && !isRowPastStart(pendingAdminRow) ? pendingAdminRow : null;
  const liveExpiredAdminRows = [
    ...expiredAdminRows,
    ...(pendingAdminRow &&
    isRowPastStart(pendingAdminRow) &&
    !expiredAdminRows.some((e) => e.id === pendingAdminRow.id)
      ? [pendingAdminRow]
      : []),
  ];
  const liveUpcomingSessions = upcomingSessions.filter((s) => {
    if (s.paymentStatus === 'pending') {
      const startMs = parseSessionStartMs(s.isoDate, s.timeRange);
      if (startMs !== null && nowTick >= startMs) return false;
    }
    return true;
  });
  const editingSlotStartMs = editingConsultationId ? parseSessionStartMs(bookDate, bookSlot) : null;
  const isEditingSlotExpired =
    Boolean(editingConsultationId) && editingSlotStartMs !== null && nowTick >= editingSlotStartMs;

  return (
    <div
      className="min-h-screen bg-[#fdf8ef] text-[#3d2352] flex flex-col overflow-x-hidden"
      style={{ fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif' }}
    >
      <div className="flex-1 flex p-[clamp(10px,4.1px_+_1.38vw,24px)] gap-[clamp(14px,10.6px_+_0.79vw,22px)] relative min-w-0">
        {/* 1. Left Sidebar Navigation (Logo 2 in top-left) */}
        <StudentSidebar
          isMobileOpen={mobileMenuOpen}
          onToggleMobile={() => setMobileMenuOpen(false)}
        />

        {/* 2. Main Consultations Column */}
        <main className="flex-1 flex flex-col gap-[clamp(14px,11.5px_+_0.59vw,20px)] min-w-0 max-w-[1130px] w-full mx-auto pb-[clamp(20px,15px_+_1.18vw,32px)]">
        {/* Top Bar Header */}
        <StudentHeader
          title="Consultations"
          onToggleMobileMenu={() => setMobileMenuOpen(true)}
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] px-5 py-2.5 rounded-full bg-[#22133d]/90 text-white text-[13.5px] font-bold shadow-lg backdrop-blur-xs pointer-events-none max-w-[calc(100vw-32px)] text-center"
          >
            {toastMessage}
          </div>
        )}

        {/* VIEW A: PAYMENT DONE PAGE (Preserved from server/src/html-code.md) */}
        {view === 'payment_done' ? (
          <section className="mx-auto max-w-[720px] w-full bg-[#fffdf8] border border-[#efe4d2] rounded-[clamp(14px,13.1px_+_0.2vw,16px)] py-[clamp(24px,19.8px_+_0.98vw,34px)] px-[clamp(16px,10.1px_+_1.38vw,30px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col items-center text-center gap-[clamp(12px,11.1px_+_0.2vw,14px)]">
            <span className="w-[clamp(56px,49.3px_+_1.58vw,72px)] h-[clamp(56px,49.3px_+_1.58vw,72px)] rounded-full bg-[#e7f6ec] text-[#1f9254] flex items-center justify-center shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[clamp(26px,22.6px_+_0.79vw,34px)] h-[clamp(26px,22.6px_+_0.79vw,34px)]"
              >
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </span>

            <h2 className="font-lato font-black text-[clamp(21px,18.07px_+_0.69vw,28px)] leading-[1.2] text-[#3d2352] m-0">
              Payment received. Your request is in!
            </h2>

            <p className="max-w-[520px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] leading-[1.6] text-[#5d4d6e] m-0">
              Teejaswinni will confirm your{' '}
              <strong className="font-bold text-[#5d4d6e]">{paymentDoneData.title}</strong> for{' '}
              <strong className="font-bold text-[#5d4d6e]">
                {paymentDoneData.dateTimeDisplay}
              </strong>{' '}
              within 24 hours. You’ll get an email with the meeting link as soon as she does.
            </p>

            <ol className="w-full max-w-[520px] flex flex-col gap-[10px] list-none p-0 mt-[4px] mb-0 text-left">
              <li className="bg-[#faf5ec] rounded-[12px] py-[12px] px-[14px] flex items-start gap-[12px]">
                <span className="w-[26px] h-[26px] rounded-full bg-[#7a5aa6] text-white text-[13px] font-black flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="text-[14.5px] leading-[21.75px] text-[#4a3a5a]">
                  Teejaswinni reviews your details and confirms the time.
                </span>
              </li>

              <li className="bg-[#faf5ec] rounded-[12px] py-[12px] px-[14px] flex items-start gap-[12px]">
                <span className="w-[26px] h-[26px] rounded-full bg-[#7a5aa6] text-white text-[13px] font-black flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="text-[14.5px] leading-[21.75px] text-[#4a3a5a]">
                  You get an email with the Google Meet link and a calendar invite.
                </span>
              </li>

              <li className="bg-[#faf5ec] rounded-[12px] py-[12px] px-[14px] flex items-start gap-[12px]">
                <span className="w-[26px] h-[26px] rounded-full bg-[#7a5aa6] text-white text-[13px] font-black flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="text-[14.5px] leading-[21.75px] text-[#4a3a5a]">
                  Join from Consultations 10 minutes before. Your summary appears there afterwards.
                </span>
              </li>
            </ol>

            <div className="flex flex-wrap items-center justify-center gap-[10px]">
              <button
                type="button"
                onClick={() => setView('overview')}
                className="h-[44px] px-[20px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15px] inline-flex items-center justify-center border-0 cursor-pointer transition-colors"
              >
                View my consultations
              </button>
            </div>

            <p className="text-[13px] leading-[15.2px] text-[#8a7e96] m-0">
              Receipt {paymentDoneData.receiptId} has been emailed to {paymentDoneData.email}.
            </p>
          </section>
        ) : view === 'payment_failed' ? (
          <section className="mx-auto max-w-[720px] w-full bg-[#fffdf8] border border-[#efe4d2] rounded-[clamp(14px,13.1px_+_0.2vw,16px)] py-[clamp(24px,19.8px_+_0.98vw,34px)] px-[clamp(16px,10.1px_+_1.38vw,30px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col items-center text-center gap-[clamp(12px,11.1px_+_0.2vw,14px)]">
            <span className="w-[clamp(56px,49.3px_+_1.58vw,72px)] h-[clamp(56px,49.3px_+_1.58vw,72px)] rounded-full bg-[#fdeceb] text-[#b42318] flex items-center justify-center shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5" />
                <circle cx="12" cy="16" r="0.8" fill="currentColor" stroke="none" />
              </svg>
            </span>

            <h2 className="font-lato font-black text-[clamp(22px,18.6px_+_0.79vw,30px)] leading-[1.2] text-[#3d2352] m-0">
              Payment failed. Booking not confirmed.
            </h2>

            <p className="max-w-[520px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] leading-[1.6] text-[#5d4d6e] m-0">
              We couldn’t process your payment of{' '}
              <strong className="font-bold text-[#3d2352]">{paymentFailedData.amountDisplay}</strong> for{' '}
              <strong className="font-bold text-[#5d4d6e]">{paymentFailedData.title}</strong>
              {paymentFailedData.dateTimeDisplay ? (
                <>
                  {' '}
                  on{' '}
                  <strong className="font-bold text-[#5d4d6e]">
                    {paymentFailedData.dateTimeDisplay}
                  </strong>
                </>
              ) : null}
              .
            </p>

            <div className="w-full max-w-[520px] rounded-[12px] bg-[#fdeceb] border border-[#b42318]/15 px-4 py-2.5 text-[13.5px] font-semibold text-[#b42318]">
              {paymentFailedData.errorMessage}
            </div>

            <ol className="w-full max-w-[520px] flex flex-col gap-[10px] list-none p-0 mt-[4px] mb-0 text-left">
              <li className="bg-[#faf5ec] rounded-[12px] py-[12px] px-[14px] flex items-start gap-[12px]">
                <span className="w-[26px] h-[26px] rounded-full bg-[#7a5aa6] text-white text-[13px] font-black flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="text-[14.5px] leading-[21.75px] text-[#4a3a5a]">
                  Check your UPI, card details, or bank balance and try again.
                </span>
              </li>

              <li className="bg-[#faf5ec] rounded-[12px] py-[12px] px-[14px] flex items-start gap-[12px]">
                <span className="w-[26px] h-[26px] rounded-full bg-[#7a5aa6] text-white text-[13px] font-black flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="text-[14.5px] leading-[21.75px] text-[#4a3a5a]">
                  Your consultation details are still saved so you don’t have to re-enter them.
                </span>
              </li>

              <li className="bg-[#faf5ec] rounded-[12px] py-[12px] px-[14px] flex items-start gap-[12px]">
                <span className="w-[26px] h-[26px] rounded-full bg-[#7a5aa6] text-white text-[13px] font-black flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="text-[14.5px] leading-[21.75px] text-[#4a3a5a]">
                  If any amount was debited, it is automatically refunded within 5–7 business days.
                </span>
              </li>
            </ol>

            <div className="flex flex-wrap items-center justify-center gap-[10px]">
              <button
                type="button"
                onClick={() => {
                  if (paymentFailedData.retrySession) {
                    handlePayPendingSession(paymentFailedData.retrySession);
                  } else {
                    handleCompletePayment();
                  }
                }}
                className="h-[44px] px-[20px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15px] inline-flex items-center justify-center border-0 cursor-pointer transition-colors"
              >
                Try payment again
              </button>

              <button
                type="button"
                onClick={() =>
                  setView(paymentFailedData.retrySession ? 'overview' : 'step_review')
                }
                className="h-[44px] px-[18px] rounded-full bg-transparent border border-[#7a5aa6] text-[#7a5aa6] hover:bg-[#f3ebf8]/50 font-bold text-[15px] inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                {paymentFailedData.retrySession ? 'View my consultations' : 'Back to review'}
              </button>
            </div>
          </section>
        ) : isBookingWizard ? (
          /* VIEW B: 4-STEP CONSULTATION BOOKING WIZARD (Step 1 = Exact Choose Type Page from html-code.md) */
          <div className="flex flex-col gap-[18px] w-full">
            {/* Top Back Link + 4-Step Progress Stepper */}
            <div className="flex flex-wrap items-center justify-between gap-[12px] min-h-[28px]">
              <button
                type="button"
                onClick={() => {
                  if (view === 'step_type') setView('overview');
                  else if (view === 'step_datetime') setView('step_type');
                  else if (view === 'step_details') setView('step_datetime');
                  else if (view === 'step_review') setView('step_details');
                }}
                className="inline-flex items-center gap-[4px] text-[14px] font-bold text-[#3d2352] hover:text-[#7a5aa6] bg-transparent border-0 p-0 cursor-pointer transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <path d="M15 6l-6 6 6 6" />
                </svg>
                <span>{view === 'step_type' ? 'Consultations' : 'Back'}</span>
              </button>

              <ol className="flex flex-wrap items-center gap-x-[clamp(4px,2.3px_+_0.4vw,8px)] gap-y-[8px] list-none p-0 m-0">
                {BOOKING_STEPS.map((st, idx) => {
                  const isDone = idx < activeStepIndex;
                  const isActive = idx === activeStepIndex;
                  return (
                    <li
                      key={st.key}
                      className={`flex items-center gap-[clamp(4px,2.3px_+_0.4vw,8px)] text-[clamp(11.5px,10.66px_+_0.2vw,13.5px)] font-bold ${
                        isActive || isDone ? 'text-[#3d2352]' : 'text-[#a99bb5]'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={idx > activeStepIndex}
                        onClick={() => idx < activeStepIndex && setView(st.key)}
                        className={`w-[clamp(24px,22.3px_+_0.4vw,28px)] h-[clamp(24px,22.3px_+_0.4vw,28px)] rounded-full flex items-center justify-center text-[clamp(11.5px,10.87px_+_0.15vw,13px)] font-black border-0 shrink-0 ${
                          isDone
                            ? 'bg-[#3fae6b] text-white cursor-pointer'
                            : isActive
                              ? 'bg-[#7a5aa6] text-white cursor-default'
                              : 'bg-[#efe6f4] text-[#a99bb5] cursor-default'
                        }`}
                      >
                        {isDone ? '✓' : st.num}
                      </button>
                      <span>{st.label}</span>
                      {idx < BOOKING_STEPS.length - 1 && (
                        <span
                          className={`w-[clamp(8px,2.1px_+_1.38vw,22px)] h-[2px] block shrink-0 ${
                            isDone ? 'bg-[#3fae6b]' : 'bg-[#e6dbe9]'
                          }`}
                        />
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* 2-Column Booking Content + YOUR BOOKING Summary Aside */}
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_clamp(270px,190px_+_10.4vw,340px)] gap-[clamp(16px,13.5px_+_0.59vw,22px)] items-start">
              {/* Left Step Panel */}
              <div className="min-w-0">
                {view === 'step_type' && (
                  /* STEP 1: CHOOSE TYPE PAGE (Exact match to server/src/html-code.md) */
                  <div className="flex flex-col gap-[clamp(12px,10.3px_+_0.4vw,16px)]">
                    <h2 className="font-lato font-black text-[clamp(20px,18.3px_+_0.4vw,24px)] leading-[1.2] text-[#3d2352] m-0">
                      What would you like guidance on?
                    </h2>

                    <div className="flex flex-col gap-[10px]">
                      {dynamicCatalog.map((item) => {
                        const isSelected = selectedType.id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedType(item)}
                            className={`w-full rounded-[16px] p-[clamp(10px,9.1px_+_0.2vw,12px)] flex items-center gap-[clamp(10px,8.3px_+_0.4vw,14px)] text-left border-[1.6px] cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#faf5ff] border-[#7a5aa6]'
                                : 'bg-[#fffdf8] border-[#efe4d2] hover:border-[#7a5aa6]/40'
                            }`}
                          >
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-[clamp(58px,42.1px_+_3.74vw,96px)] h-[clamp(52px,44.5px_+_1.77vw,70px)] rounded-[10px] object-cover shrink-0 block"
                            />

                            <span className="flex-1 min-w-0 block">
                              <span className="block font-lato font-black text-[clamp(14.5px,13.87px_+_0.15vw,16px)] leading-[1.2] text-[#3d2352]">
                                {item.title}
                              </span>
                              <span className="block text-[clamp(12.5px,12.08px_+_0.1vw,13.5px)] leading-[1.45] text-[#5d4d6e] mt-[3px]">
                                {item.description}
                              </span>
                            </span>

                            <span className="shrink-0 text-right block">
                              <span className="block text-[clamp(15px,14.16px_+_0.2vw,17px)] font-black leading-[1.3] text-[#3d2352]">
                                {item.priceDisplay}
                              </span>
                              <span className="block text-[clamp(11.5px,11.08px_+_0.1vw,12.5px)] leading-[14.4px] text-[#8a7e96]">
                                {item.durationMins} min
                              </span>
                            </span>

                            <span
                              aria-hidden="true"
                              className={`w-[clamp(18px,17.2px_+_0.2vw,20px)] h-[clamp(18px,17.2px_+_0.2vw,20px)] rounded-full shrink-0 block transition-colors ${
                                isSelected
                                  ? 'border-[5.6px] border-[#7a5aa6] bg-white'
                                  : 'border-[1.6px] border-[#c9b8d8] bg-transparent'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <p className="text-[13px] leading-[15.2px] text-[#8a7e96] m-0">
                      Not sure which to pick? Choose the area your main question is about.
                      Teejaswinni will cover related topics in the same session.
                    </p>
                  </div>
                )}

                {view === 'step_datetime' && (() => {
                  const firstDayOffset = (new Date(calendarYear, calendarMonth, 1).getDay() + 6) % 7;
                  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
                  const monthLabel = new Date(calendarYear, calendarMonth, 1).toLocaleDateString(
                    'en-US',
                    { month: 'long', year: 'numeric' }
                  );
                  const selectedDateObj = new Date(`${bookDate}T12:00:00`);
                  const fullSelectedDateHeading = Number.isNaN(selectedDateObj.getTime())
                    ? 'Monday 2 November'
                    : selectedDateObj.toLocaleDateString('en-GB', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                      });

                  const now = new Date();
                  const canGoPrev =
                    calendarYear > now.getFullYear() ||
                    (calendarYear === now.getFullYear() && calendarMonth > now.getMonth());
                  const maxDate = new Date(now.getFullYear(), now.getMonth() + 6, 1);
                  const canGoNext =
                    calendarYear < maxDate.getFullYear() ||
                    (calendarYear === maxDate.getFullYear() && calendarMonth < maxDate.getMonth());

                  const handlePrevMonth = () => {
                    if (!canGoPrev) return;
                    if (calendarMonth === 0) {
                      setCalendarYear((y) => y - 1);
                      setCalendarMonth(11);
                    } else {
                      setCalendarMonth((m) => m - 1);
                    }
                  };

                  const handleNextMonth = () => {
                    if (!canGoNext) return;
                    if (calendarMonth === 11) {
                      setCalendarYear((y) => y + 1);
                      setCalendarMonth(0);
                    } else {
                      setCalendarMonth((m) => m + 1);
                    }
                  };

                  return (
                    /* STEP 2: PICK A DATE AND TIME (Exact match to server/src/html-code.md) */
                    <div className="flex flex-col gap-[clamp(12px,10.3px_+_0.4vw,16px)]">
                      <h2 className="font-lato font-black text-[clamp(20px,18.3px_+_0.4vw,24px)] leading-[1.2] text-[#3d2352] m-0">
                        Pick a date and time
                      </h2>

                      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,285px),1fr))] gap-[clamp(14px,11.5px_+_0.59vw,20px)] items-start">
                        {/* Left Calendar Card */}
                        <div className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(12px,10.3px_+_0.4vw,16px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[clamp(10px,9.1px_+_0.2vw,12px)]">
                          {/* Month Navigation Header */}
                          <div className="flex items-center justify-between h-[36px]">
                            <button
                              type="button"
                              onClick={handlePrevMonth}
                              disabled={!canGoPrev}
                              aria-label="Previous month"
                              className="w-[36px] h-[36px] rounded-full bg-white border border-[#efe4d2] flex items-center justify-center text-[#3d2352] cursor-pointer disabled:opacity-35 disabled:cursor-default transition-opacity"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M15 6l-6 6 6 6" />
                              </svg>
                            </button>

                            <strong className="font-lato font-bold text-[16px] leading-[19.2px] text-[#3d2352]">
                              {monthLabel}
                            </strong>

                            <button
                              type="button"
                              onClick={handleNextMonth}
                              disabled={!canGoNext}
                              aria-label="Next month"
                              className="w-[36px] h-[36px] rounded-full bg-white border border-[#efe4d2] flex items-center justify-center text-[#3d2352] cursor-pointer disabled:opacity-35 disabled:cursor-default transition-opacity"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="m9 6 6 6-6 6" />
                              </svg>
                            </button>
                          </div>

                          {/* Weekday Labels */}
                          <div className="grid grid-cols-7 gap-[4px] text-center text-[12px] font-bold leading-[14.4px] text-[#8a7e96]">
                            <span>Mon</span>
                            <span>Tue</span>
                            <span>Wed</span>
                            <span>Thu</span>
                            <span>Fri</span>
                            <span>Sat</span>
                            <span>Sun</span>
                          </div>

                          {/* Calendar Days Grid */}
                          <div className="grid grid-cols-7 gap-[4px]">
                            {Array.from({ length: firstDayOffset }).map((_, emptyIdx) => (
                              <span
                                key={`empty-${emptyIdx}`}
                                className="h-[clamp(38px,34.6px_+_0.79vw,46px)]"
                              />
                            ))}

                            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((dayNum) => {
                              const iso = `${calendarYear}-${String(calendarMonth + 1).padStart(
                                2,
                                '0'
                              )}-${String(dayNum).padStart(2, '0')}`;
                              const dayInfo = getDayAvailabilityFromSettings(
                                calendarYear,
                                calendarMonth,
                                dayNum,
                                adminSettings.weeklyHours,
                                adminSettings.blockedDates,
                                adminSettings.bookingRules,
                                allBookedSlots
                              );
                              const status = dayInfo.status;
                              const isSelected = bookDate === iso;
                              const isHoliday = status === 'holiday';
                              const isUnavailable = status === 'unavailable' || isHoliday;

                              return (
                                <button
                                  key={iso}
                                  type="button"
                                  disabled={isUnavailable}
                                  title={isHoliday ? `Holiday: ${dayInfo.holidayReason}` : undefined}
                                  onClick={() => {
                                    setBookDate(iso);
                                    setHasPickedDateTime(true);
                                  }}
                                  className={`h-[clamp(38px,34.6px_+_0.79vw,46px)] rounded-[clamp(9px,7.7px_+_0.3vw,12px)] border flex flex-col items-center justify-center gap-[3px] font-lato text-[clamp(13px,12.37px_+_0.15vw,14.5px)] transition-colors ${
                                    isSelected
                                      ? 'bg-[#7a5aa6] border-[#7a5aa6] text-white font-black cursor-pointer'
                                      : isUnavailable
                                        ? 'bg-transparent border-transparent text-[#c7bccf] font-bold cursor-not-allowed'
                                        : 'bg-[#f7f1e7] border-transparent text-[#3d2352] font-bold hover:border-[#7a5aa6]/40 cursor-pointer'
                                  }`}
                                >
                                  <span>{dayNum}</span>
                                  {!isUnavailable && (
                                    <span
                                      className={`w-[5px] h-[5px] rounded-full block ${
                                        isSelected
                                          ? 'bg-white'
                                          : status === 'few'
                                            ? 'bg-[#e0a23b]'
                                            : 'bg-[#3fae6b]'
                                      }`}
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {/* Availability Legend */}
                          <div className="flex flex-wrap items-center gap-[14px] text-[12px] leading-[14.4px] text-[#8a7e96]">
                            <span className="inline-flex items-center gap-[6px]">
                              <span className="w-[6px] h-[6px] rounded-full bg-[#3fae6b] block" />
                              <span>Open slots</span>
                            </span>
                            <span className="inline-flex items-center gap-[6px]">
                              <span className="w-[6px] h-[6px] rounded-full bg-[#e0a23b] block" />
                              <span>Few left</span>
                            </span>
                            <span>Grey: unavailable</span>
                          </div>
                        </div>

                        {/* Right Time Slots Card */}
                        <div className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(12px,10.3px_+_0.4vw,16px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[clamp(10px,9.1px_+_0.2vw,12px)]">
                          <p className="font-lato font-black text-[clamp(14.5px,13.87px_+_0.15vw,16px)] leading-[19.2px] text-[#3d2352] m-0">
                            {fullSelectedDateHeading}
                          </p>
                          <p className="text-[12.5px] leading-[14.4px] text-[#8a7e96] -mt-[6px] mb-0">
                            Times in India time (IST) · {selectedType.durationMins}-minute session
                          </p>

                          {(() => {
                            const selDate = new Date(`${bookDate}T12:00:00`);
                            const dow = Number.isNaN(selDate.getTime()) ? new Date().getDay() : selDate.getDay();
                            const fullDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dow];
                            const dayAvail = adminSettings.weeklyHours?.find((d: any) => d.day === fullDayName);
                            const isBlockedDay =
                              bookDate < todayIso ||
                              Boolean(adminSettings.blockedDates?.some((b: any) => bookDate >= b.from && bookDate <= b.to)) ||
                              (adminSettings.weeklyHours && (!dayAvail || !dayAvail.enabled || !dayAvail.ranges?.length));

                            if (isBlockedDay) {
                              return (
                                <p className="text-[13px] text-[#8a7e96] py-4 m-0">
                                  No slots available on this date. Please select another open date on the calendar.
                                </p>
                              );
                            }

                            const nowObj = new Date();
                            const breakMins = parseBreakMins(adminSettings.bookingRules?.breakBetweenSessions);
                            const minNoticeMs = parseMinNoticeMs(adminSettings.bookingRules?.minimumNotice);
                            const earliestAllowedMs = nowObj.getTime() + minNoticeMs;
                            const maxSessionsPerDay = parseMaxSessionsPerDay(adminSettings.bookingRules?.mostSessionsInOneDay);

                            if (bookedSlotsForDate.length >= maxSessionsPerDay) {
                              return (
                                <p className="text-[13px] text-[#8a7e96] py-4 m-0">
                                  Maximum daily sessions ({maxSessionsPerDay}) reached for this date. Please select another day.
                                </p>
                              );
                            }

                            let candidateMins: number[] = [];
                            if (dayAvail && Array.isArray(dayAvail.ranges) && dayAvail.ranges.length > 0) {
                              for (const r of dayAvail.ranges) {
                                const rStart = timeStrToMin(r.from);
                                const rEnd = timeStrToMin(r.to);
                                for (let m = rStart; m + selectedType.durationMins <= rEnd; m += 15) {
                                  if (!candidateMins.includes(m)) candidateMins.push(m);
                                }
                              }
                              candidateMins.sort((a, b) => a - b);
                            } else {
                              candidateMins = [...MORNING_SLOTS, ...AFTERNOON_SLOTS, ...EVENING_SLOTS].map(timeStrToMin);
                            }

                            const [bYear, bMonth, bDay] = bookDate.split('-').map(Number);
                            const activeSlots = candidateMins.filter((m) => {
                              const slotStartMs = new Date(
                                bYear,
                                (bMonth || 1) - 1,
                                bDay || 1,
                                Math.floor(m / 60),
                                m % 60,
                                0,
                                0
                              ).getTime();
                              if (slotStartMs <= earliestAllowedMs) return false;

                              const slotEndWithBreak = m + selectedType.durationMins + breakMins;
                              const overlapsBooked = bookedSlotsForDate.some((b) => {
                                const bStart = timeStrToMin(b.timeSlot);
                                const bEndWithBreak = bStart + (b.durationMins || 45) + breakMins;
                                return m < bEndWithBreak && slotEndWithBreak > bStart;
                              });
                              return !overlapsBooked;
                            });

                            const morning = activeSlots.filter((m) => m < 12 * 60).map(minToTimeStr);
                            const afternoon = activeSlots.filter((m) => m >= 12 * 60 && m < 17 * 60).map(minToTimeStr);
                            const evening = activeSlots.filter((m) => m >= 17 * 60).map(minToTimeStr);
                            const groups = [
                              { label: 'Morning', slots: morning },
                              { label: 'Afternoon', slots: afternoon },
                              { label: 'Evening', slots: evening },
                            ].filter((g) => g.slots.length > 0);

                            if (groups.length === 0) {
                              return (
                                <p className="text-[13px] text-[#8a7e96] py-4 m-0">
                                  All slots for this date are either booked or have already passed. Please choose another date.
                                </p>
                              );
                            }

                            return groups.map((group) => (
                              <div key={group.label}>
                                <p className="text-[13px] font-bold leading-[15.2px] text-[#8a7e96] mt-0 mb-[8px]">
                                  {group.label}
                                </p>
                                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,82px),1fr))] gap-[8px]">
                                  {group.slots.map((slot) => {
                                    const isSelected = selectedStartSlot === slot;
                                    return (
                                      <button
                                        key={slot}
                                        type="button"
                                        onClick={() => {
                                          setSelectedStartSlot(slot);
                                          setHasPickedDateTime(true);
                                        }}
                                        className={`h-[clamp(38px,36.3px_+_0.4vw,42px)] rounded-[10px] border font-lato text-[clamp(12.5px,11.87px_+_0.15vw,14px)] font-bold flex items-center justify-center transition-colors cursor-pointer ${
                                          isSelected
                                            ? 'bg-[#7a5aa6] border-[#7a5aa6] text-white'
                                            : 'bg-white border-[#e2d3c0] text-[#3d2352] hover:border-[#7a5aa6]/50'
                                        }`}
                                      >
                                        {slot}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ));
                          })()}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {view === 'step_details' && (
                  /* STEP 3: YOUR DETAILS (Exact match to server/src/html-code.md) */
                  <div className="flex flex-col gap-[clamp(12px,10.3px_+_0.4vw,16px)]">
                    <div className="flex flex-col gap-[clamp(6px,5.1px_+_0.2vw,8px)]">
                      <h2 className="font-lato font-black text-[clamp(20px,18.3px_+_0.4vw,24px)] leading-[1.2] text-[#3d2352] m-0">
                        Your details for the reading
                      </h2>
                      <p className="text-[clamp(13.5px,13.08px_+_0.1vw,14.5px)] leading-[1.45] text-[#5d4d6e] m-0">
                        Teejaswinni prepares your chart before the call, so accurate details help her use every minute well.
                      </p>
                    </div>

                    <div className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(14px,12.3px_+_0.4vw,18px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[clamp(12px,10.3px_+_0.4vw,16px)]">
                      {/* This consultation is for */}
                      <div>
                        <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                          This consultation is for
                        </label>
                        <div className="flex flex-wrap gap-[clamp(8px,7.1px_+_0.2vw,10px)]">
                          {(['Myself', 'Someone else'] as const).map((option) => {
                            const isActive = bookingFor === option;
                            return (
                              <button
                                key={option}
                                type="button"
                                onClick={() => handleBookingForChange(option)}
                                className={`h-[clamp(36px,34.3px_+_0.4vw,40px)] px-[clamp(14px,12.3px_+_0.4vw,18px)] rounded-full border font-lato text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold flex items-center justify-center transition-colors cursor-pointer ${
                                  isActive
                                    ? 'bg-[#7a5aa6] border-[#7a5aa6] text-white'
                                    : 'bg-white border-[#e2d3c0] text-[#3d2352] hover:border-[#7a5aa6]/50'
                                }`}
                              >
                                {option}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Row 1: Full name at birth & Date of birth */}
                      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-[clamp(10px,8.3px_+_0.4vw,14px)]">
                        <div>
                          <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                            Full name at birth
                          </label>
                          <input
                            type="text"
                            value={studentNameInput}
                            onChange={(e) => setStudentNameInput(e.target.value)}
                            placeholder="e.g. Priya Sharma"
                            className="w-full h-[clamp(42px,39.5px_+_0.59vw,48px)] rounded-[12px] bg-white border border-[#e6d9c6] px-[14px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                          />
                          <p className="text-[clamp(11.5px,11.08px_+_0.1vw,12.5px)] text-[#8a7e96] mt-[6px] mb-0">
                            Used for name numbers. Include middle names.
                          </p>
                        </div>

                        <div>
                          <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                            Date of birth
                          </label>
                          <input
                            type={dobInput || dobFocused ? 'date' : 'text'}
                            value={dobInput}
                            min={dobBounds.min}
                            max={dobBounds.max}
                            onFocus={() => setDobFocused(true)}
                            onBlur={() => setDobFocused(false)}
                            onChange={(e) => setDobInput(e.target.value)}
                            placeholder="DD/MM/YYYY"
                            className={`w-full h-[clamp(42px,39.5px_+_0.59vw,48px)] rounded-[12px] bg-white border px-[14px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] text-[#3d2352] placeholder:text-[#8a7e96] outline-none ${
                              dobError ? 'border-[#b42318] focus:border-[#b42318]' : 'border-[#e6d9c6] focus:border-[#7a5aa6]'
                            }`}
                          />
                          {dobError && (
                            <p className="text-[12px] text-[#b42318] font-medium mt-[6px] mb-0">
                              {dobError}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Row 2: Time of birth & Place of birth */}
                      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-[clamp(10px,8.3px_+_0.4vw,14px)]">
                        <div>
                          <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                            Time of birth (optional)
                          </label>
                          <input
                            type={birthTimeInput || birthTimeFocused ? 'time' : 'text'}
                            value={birthTimeInput}
                            onFocus={() => setBirthTimeFocused(true)}
                            onBlur={() => setBirthTimeFocused(false)}
                            onChange={(e) => setBirthTimeInput(e.target.value)}
                            placeholder="e.g. 07:30 AM"
                            className="w-full h-[clamp(42px,39.5px_+_0.59vw,48px)] rounded-[12px] bg-white border border-[#e6d9c6] px-[14px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                          />
                          <p className="text-[clamp(11.5px,11.08px_+_0.1vw,12.5px)] text-[#8a7e96] mt-[6px] mb-0">
                            For astrology. Skip it if you don’t know.
                          </p>
                        </div>

                        <div>
                          <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                            Place of birth
                          </label>
                          <input
                            type="text"
                            value={birthPlaceInput}
                            onChange={(e) => setBirthPlaceInput(e.target.value)}
                            placeholder="e.g. Bengaluru, Karnataka"
                            className="w-full h-[clamp(42px,39.5px_+_0.59vw,48px)] rounded-[12px] bg-white border border-[#e6d9c6] px-[14px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                          />
                        </div>
                      </div>

                      {/* Row 3: Phone number */}
                      <div>
                        <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                          Phone number
                        </label>
                        <input
                          type="tel"
                          value={phoneNumberInput}
                          onChange={(e) => setPhoneNumberInput(e.target.value)}
                          placeholder="e.g. +91 98765 43210"
                          className="w-full h-[clamp(42px,39.5px_+_0.59vw,48px)] rounded-[12px] bg-white border border-[#e6d9c6] px-[14px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                        />
                        <p className="text-[clamp(11.5px,11.08px_+_0.1vw,12.5px)] text-[#8a7e96] mt-[6px] mb-0">
                          Used for WhatsApp reminders and call updates.
                        </p>
                      </div>

                      {/* Partner Details Pink Box (Love / Marriage Consultations) */}
                      {(selectedType.id === 'love' || selectedType.id === 'marriage') && (
                        <div className="bg-[#fdf3f8] rounded-[14px] p-[clamp(12px,11.1px_+_0.2vw,14px)] flex flex-col gap-[12px]">
                          <p className="font-lato font-black text-[clamp(13.5px,13.08px_+_0.1vw,14.5px)] leading-[18px] text-[#3d2352] m-0">
                            Your partner’s details
                          </p>

                          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-[clamp(10px,8.3px_+_0.4vw,14px)]">
                            <div>
                              <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                                Partner’s full name (optional)
                              </label>
                              <input
                                type="text"
                                value={partnerNameInput}
                                onChange={(e) => setPartnerNameInput(e.target.value)}
                                placeholder="e.g. Aarav Verma"
                                className="w-full h-[clamp(42px,39.5px_+_0.59vw,48px)] rounded-[12px] bg-white border border-[#e6d9c6] px-[14px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                              />
                            </div>

                            <div>
                              <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                                Partner’s date of birth (optional)
                              </label>
                              <input
                                type={partnerDobInput || partnerDobFocused ? 'date' : 'text'}
                                value={partnerDobInput}
                                min={dobBounds.min}
                                max={dobBounds.max}
                                onFocus={() => setPartnerDobFocused(true)}
                                onBlur={() => setPartnerDobFocused(false)}
                                onChange={(e) => setPartnerDobInput(e.target.value)}
                                placeholder="DD/MM/YYYY"
                                className={`w-full h-[clamp(42px,39.5px_+_0.59vw,48px)] rounded-[12px] bg-white border px-[14px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] text-[#3d2352] placeholder:text-[#8a7e96] outline-none ${
                                  partnerDobError
                                    ? 'border-[#b42318] focus:border-[#b42318]'
                                    : 'border-[#e6d9c6] focus:border-[#7a5aa6]'
                                }`}
                              />
                              {partnerDobError && (
                                <p className="text-[12px] text-[#b42318] font-medium mt-[6px] mb-0">
                                  {partnerDobError}
                                </p>
                              )}
                            </div>
                          </div>

                          <p className="text-[clamp(11.5px,11.08px_+_0.1vw,12.5px)] text-[#8a7e96] m-0">
                            Optional, but compatibility readings are much richer with them.
                          </p>
                        </div>
                      )}

                      {/* Guidance / Questions Textarea */}
                      <div>
                        <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                          What would you like guidance on?
                        </label>
                        <textarea
                          value={bookNotes}
                          maxLength={600}
                          onChange={(e) => setBookNotes(e.target.value)}
                          placeholder="Share the questions or situations you’d like Teejaswinni to focus on..."
                          className="w-full min-h-[clamp(100px,90.9px_+_2.14vw,121.7px)] rounded-[12px] bg-white border border-[#e6d9c6] px-[clamp(12px,10.3px_+_0.4vw,16px)] py-[clamp(10px,9.1px_+_0.2vw,12px)] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] leading-[1.55] text-[#3d2352] outline-none focus:border-[#7a5aa6] resize-y"
                        />
                        <p className="text-[12.5px] text-[#8a7e96] text-right mt-[6px] mb-0">
                          {bookNotes.length}/600
                        </p>
                      </div>

                      {/* Row 3: Call Format & Language */}
                      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-[clamp(10px,8.3px_+_0.4vw,14px)]">
                        <div>
                          <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                            How would you like to talk?
                          </label>
                          <div className="flex flex-wrap gap-[clamp(8px,7.1px_+_0.2vw,10px)]">
                            {(
                              [
                                { label: 'Video call', format: 'Google Meet video call' },
                                { label: 'Phone call', format: 'Phone call' },
                              ] as const
                            ).map((item) => {
                              const isActive = bookFormat === item.format;
                              return (
                                <button
                                  key={item.label}
                                  type="button"
                                  onClick={() => setBookFormat(item.format)}
                                  className={`h-[clamp(36px,34.3px_+_0.4vw,40px)] px-[clamp(14px,12.3px_+_0.4vw,18px)] rounded-full border font-lato text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold flex items-center justify-center transition-colors cursor-pointer ${
                                    isActive
                                      ? 'bg-[#7a5aa6] border-[#7a5aa6] text-white'
                                      : 'bg-white border-[#e2d3c0] text-[#3d2352] hover:border-[#7a5aa6]/50'
                                  }`}
                                >
                                  {item.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold text-[#3d2352] mb-[8px]">
                            Language
                          </label>
                          <div className="flex flex-wrap gap-[clamp(8px,7.1px_+_0.2vw,10px)]">
                            {(['English', 'Kannada', 'Hindi'] as const).map((lang) => {
                              const isActive = bookingLanguage === lang;
                              return (
                                <button
                                  key={lang}
                                  type="button"
                                  onClick={() => setBookingLanguage(lang)}
                                  className={`h-[clamp(36px,34.3px_+_0.4vw,40px)] px-[clamp(14px,12.3px_+_0.4vw,18px)] rounded-full border font-lato text-[clamp(13px,12.58px_+_0.1vw,14px)] font-bold flex items-center justify-center transition-colors cursor-pointer ${
                                    isActive
                                      ? 'bg-[#7a5aa6] border-[#7a5aa6] text-white'
                                      : 'bg-white border-[#e2d3c0] text-[#3d2352] hover:border-[#7a5aa6]/50'
                                  }`}
                                >
                                  {lang}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {view === 'step_review' && (
                  /* STEP 4: REVIEW & PAY */
                  <div className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(14px,10.6px_+_0.79vw,22px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[clamp(12px,10.3px_+_0.4vw,16px)]">
                    <h2 className="font-lato font-black text-[clamp(20px,18.3px_+_0.4vw,24px)] leading-[1.2] text-[#3d2352] m-0">
                      Review your booking &amp; pay
                    </h2>

                    <div className="rounded-[14px] bg-[#faf5ec] p-[clamp(12px,10.3px_+_0.4vw,16px)] flex flex-col gap-2.5 text-[clamp(13px,12.58px_+_0.1vw,14px)] text-[#4a3a5a]">
                      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                        <span className="text-[#8a7e96]">Consultation</span>
                        <span className="font-bold text-[#3d2352]">{selectedType.title}</span>
                      </div>
                      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                        <span className="text-[#8a7e96]">Booking for</span>
                        <span className="font-bold text-[#3d2352]">{bookingFor}</span>
                      </div>
                      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                        <span className="text-[#8a7e96]">Date &amp; time</span>
                        <span className="font-bold text-[#3d2352]">
                          {formatReadableDate(bookDate)}, {bookSlot}
                        </span>
                      </div>
                      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                        <span className="text-[#8a7e96]">Call format</span>
                        <span className="font-bold text-[#3d2352]">{bookFormat}</span>
                      </div>
                      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                        <span className="text-[#8a7e96]">Language</span>
                        <span className="font-bold text-[#3d2352]">{bookingLanguage}</span>
                      </div>
                      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                        <span className="text-[#8a7e96]">Full name at birth</span>
                        <span className="font-bold text-[#3d2352]">
                          {studentNameInput || user?.fullName || 'Priya Sharma'}
                        </span>
                      </div>
                      {dobInput && (
                        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                          <span className="text-[#8a7e96]">Date of birth</span>
                          <span className="font-bold text-[#3d2352]">{dobInput}</span>
                        </div>
                      )}
                      {birthPlaceInput && (
                        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                          <span className="text-[#8a7e96]">Place of birth</span>
                          <span className="font-bold text-[#3d2352]">{birthPlaceInput}</span>
                        </div>
                      )}
                      {phoneNumberInput && (
                        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                          <span className="text-[#8a7e96]">Phone number</span>
                          <span className="font-bold text-[#3d2352]">{phoneNumberInput}</span>
                        </div>
                      )}
                      {partnerNameInput && (
                        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                          <span className="text-[#8a7e96]">Partner’s name</span>
                          <span className="font-bold text-[#3d2352]">
                            {partnerNameInput}
                            {partnerDobInput ? ` · ${partnerDobInput}` : ''}
                          </span>
                        </div>
                      )}
                      {bookNotes.trim() && (
                        <div className="pt-2 mt-1 border-t border-[#efe4d2]">
                          <span className="text-[#8a7e96] block mb-1">Your questions</span>
                          <p className="m-0 text-[#3d2352] break-words">{bookNotes}</p>
                        </div>
                      )}
                    </div>

                    {isEditingSlotExpired ? (
                      <div className="rounded-[12px] bg-red-50 border border-red-200 p-3.5 flex items-start justify-between gap-3 text-[#b42318]">
                        <div className="text-[13.5px] leading-[1.45]">
                          <p className="font-bold m-0">Slot expired · Time’s up</p>
                          <p className="m-0 mt-0.5 text-[#7a271a]">
                            The scheduled time for this consultation has arrived before payment was completed, so this slot has been released.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => editingConsultationId && handleDismissExpiredRow(editingConsultationId)}
                          aria-label="Clear expired slot"
                          className="w-7 h-7 rounded-full hover:bg-red-100 text-[#b42318] font-bold text-[15px] flex items-center justify-center border-0 bg-transparent cursor-pointer shrink-0"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <p className="text-[13px] text-[#8a7e96] m-0">
                        Free to reschedule or cancel up to 24 hours before your scheduled time.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Right Sticky Summary Panel: YOUR BOOKING */}
              <aside className="w-full lg:sticky lg:top-[20px] bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(14px,12.3px_+_0.4vw,18px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[12px]">
                <p className="text-[12.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0 leading-[14.4px]">
                  YOUR BOOKING
                </p>

                <div className="flex items-center gap-[12px]">
                  <img
                    src={selectedType.image}
                    alt={selectedType.title}
                    className="w-[70px] h-[52px] rounded-[10px] object-cover shrink-0 block"
                  />
                  <div className="min-w-0">
                    <p className="text-[15.5px] font-black leading-[18.4px] text-[#3d2352] m-0">
                      {selectedType.title}
                    </p>
                    <p className="text-[13px] leading-[15.2px] text-[#8a7e96] mt-[2px] mb-0">
                      {selectedType.durationMins} min with Teejaswinni
                    </p>
                  </div>
                </div>

                {/* Date & Format Meta Rows */}
                <div className="border-y border-[#efe4d2] py-[10px] flex flex-col gap-[8px] text-[14px] text-[#4a3a5a]">
                  <span className="flex items-center gap-[8px]">
                    <span className="text-[#7a5aa6] flex items-center shrink-0">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="4" y="5" width="16" height="15" rx="3" />
                        <path d="M4 10h16M9 3v4M15 3v4" />
                      </svg>
                    </span>
                    <span>
                      {hasPickedDateTime || view !== 'step_type'
                        ? `${formatReadableDate(bookDate)}, ${bookSlot}`
                        : 'Pick a date and time'}
                    </span>
                  </span>

                  <span className="flex items-center gap-[8px]">
                    <span className="text-[#7a5aa6] flex items-center shrink-0">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3.5" y="6" width="12.5" height="12" rx="3" />
                        <path d="m16 10.5 4.5-2.5v8L16 13.5" />
                      </svg>
                    </span>
                    <span>{bookFormat}</span>
                  </span>
                </div>

                {/* Price Breakdown */}
                <div className="flex flex-col gap-[6px] text-[14px] leading-[18.4px] text-[#4a3a5a]">
                  <span className="flex items-center justify-between">
                    <span>Consultation fee</span>
                    <span>{formatInr(selectedType.baseFee)}</span>
                  </span>

                  <span className="flex items-center justify-between">
                    <span>GST (18%)</span>
                    <span>{formatInr(selectedType.gstAmount)}</span>
                  </span>

                  <span className="pt-[8px] mt-[2px] border-t border-[#efe4d2] flex items-center justify-between text-[17px] font-black leading-[22.4px] text-[#3d2352]">
                    <span>Total</span>
                    <span>{selectedType.priceDisplay}</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (view === 'step_type') setView('step_datetime');
                    else if (view === 'step_datetime') {
                      if (!bookDate || !selectedStartSlot) {
                        showToast('Please select a date and time slot to continue.');
                        return;
                      }
                      setHasPickedDateTime(true);
                      setView('step_details');
                    } else if (view === 'step_details') {
                      if (!dobInput) {
                        showToast('Please select an appropriate date of birth.');
                        return;
                      }
                      if (dobError) {
                        showToast(dobError);
                        return;
                      }
                      if (partnerDobError) {
                        showToast(partnerDobError);
                        return;
                      }
                      if (phoneNumberInput.replace(/\D/g, '').length < 10) {
                        showToast('Please enter a valid phone number.');
                        return;
                      }
                      setView('step_review');
                    }
                    else if (view === 'step_review' && !isEditingSlotExpired) handleCompletePayment();
                  }}
                  disabled={view === 'step_review' && isEditingSlotExpired}
                  className="w-full h-[50px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-[15.5px] flex items-center justify-center border-0 cursor-pointer transition-colors"
                >
                  <span>
                    {view === 'step_review'
                      ? isEditingSlotExpired
                        ? "Slot expired · Time's up"
                        : `Pay ${selectedType.priceDisplay} & confirm`
                      : view === 'step_details'
                        ? 'Review booking'
                        : 'Continue'}
                  </span>
                </button>

                {view === 'step_review' && editingConsultationId && !isEditingSlotExpired && (
                  <button
                    type="button"
                    onClick={() =>
                      setDeclineTargetRow(
                        livePendingAdminRow || {
                          id: editingConsultationId,
                          type: selectedType.title,
                          date: bookDate,
                          timeSlot: bookSlot,
                        }
                      )
                    }
                    className="w-full h-[42px] rounded-full border border-[#e7c5c2] bg-[#fff5f5] hover:bg-[#fee2e2] text-[#b42318] font-bold text-[14px] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    Decline payment
                  </button>
                )}

                {view !== 'step_type' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (view === 'step_datetime') setView('step_type');
                      else if (view === 'step_details') setView('step_datetime');
                      else if (view === 'step_review') setView('step_details');
                    }}
                    className="w-full text-center text-[14px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                  >
                    ← Back
                  </button>
                )}
              </aside>
            </div>
          </div>
        ) : (
          /* VIEW C: CONSULTATIONS OVERVIEW PAGE (Exact match to first Consultations HTML) */
          <div className="flex flex-col gap-[clamp(14px,11.5px_+_0.59vw,20px)] w-full">
            {/* Row 1: Page Title + Book CTA */}
            <div className="flex flex-wrap items-end justify-between gap-[14px]">
              <div className="min-w-0">
                <h2 className="font-lato font-black text-[clamp(23px,20.07px_+_0.69vw,30px)] leading-[1.2] text-[#3d2352] m-0">
                  Consultations
                </h2>
                <p className="text-[clamp(13.5px,12.87px_+_0.15vw,15px)] leading-[1.35] text-[#5d4d6e] mt-[6px] mb-0">
                  One-on-one guidance from Teejaswinni, on a video or phone call.
                </p>
              </div>

              <button
                type="button"
                onClick={() => startBookingFlow()}
                className="h-[clamp(40px,38.3px_+_0.4vw,44px)] px-[clamp(16px,13.5px_+_0.59vw,22px)] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[clamp(14px,13.58px_+_0.1vw,15px)] inline-flex items-center justify-center gap-[8px] shrink-0 cursor-pointer border-0 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <rect x="4" y="5" width="16" height="15" rx="3" />
                  <path d="M4 10h16M9 3v4M15 3v4M12 13v4M10 15h4" />
                </svg>
                <span>Book a consultation</span>
              </button>
            </div>

            {/* Expired Unpaid Booking Banners (Time's up) */}
            {liveExpiredAdminRows.map((expRow) => (
              <div
                key={`exp-${expRow.id}`}
                className="relative bg-red-50/90 border border-red-200 rounded-[16px] p-4 pr-11 shadow-sm flex flex-wrap items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => handleDismissExpiredRow(expRow.id)}
                  aria-label="Clear expired slot"
                  title="Clear expired slot"
                  className="absolute top-3 right-3 w-7 h-7 rounded-full hover:bg-red-100 text-[#b42318] font-bold text-[14px] flex items-center justify-center border-0 bg-transparent cursor-pointer transition-colors"
                >
                  ✕
                </button>
                <div className="space-y-0.5">
                  <p className="text-[14.5px] font-black text-[#b42318] m-0">
                    Slot expired · Time’s up
                  </p>
                  <p className="text-[13px] text-[#7a271a] m-0">
                    {expRow.type || 'Consultation'} · {expRow.date} · {expRow.timeSlot} — The scheduled time arrived before payment was completed, so this slot has been released.
                  </p>
                </div>
              </div>
            ))}

            {/* Notification Banner when Teejaswinni booked a consultation awaiting payment */}
            {livePendingAdminRow && (
              <div className="bg-amber-50 border border-amber-300 rounded-[16px] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0 flex-1">
                  <p className="text-[14.5px] font-black text-[#3d2352] m-0">
                    Teejaswinni has booked a consultation for you
                  </p>
                  <p className="text-[13px] text-[#5d4d6e] m-0">
                    {livePendingAdminRow.type || 'Consultation'} · {livePendingAdminRow.date} · {livePendingAdminRow.timeSlot} — Review your booking, make changes if needed, and pay before the slot starts.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDeclineTargetRow(livePendingAdminRow)}
                    className="h-[38px] px-4 rounded-full border border-[#e7c5c2] bg-white hover:bg-red-50 text-[#b42318] font-bold text-[13px] inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    Decline payment
                  </button>
                  <button
                    type="button"
                    onClick={() => openReviewForAdminBooking(livePendingAdminRow)}
                    className="h-[38px] px-4 rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[13px] inline-flex items-center justify-center border-0 cursor-pointer transition-colors"
                  >
                    Review &amp; Pay →
                  </button>
                </div>
              </div>
            )}

            {/* Row 2: YOUR NEXT SESSION & PAST SESSIONS */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-[clamp(14px,11.5px_+_0.59vw,20px)] items-start">
              {/* Left Column: All Booked Consultations (Immediate next on top) */}
              <div className="flex flex-col gap-[clamp(12px,10.3px_+_0.4vw,16px)]">
                {liveUpcomingSessions.length === 0 ? (
                  <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(14px,11.5px_+_0.59vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[clamp(12px,11.1px_+_0.2vw,14px)]">
                    <p className="text-[12.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0 leading-[14.4px]">
                      YOUR NEXT SESSION
                    </p>
                    <div className="py-6 text-center flex flex-col items-center gap-3">
                      <p className="text-[15px] font-bold text-[#3d2352] m-0">
                        No upcoming consultation booked yet
                      </p>
                      <p className="text-[13.5px] text-[#8a7e96] m-0 max-w-sm">
                        Choose a consultation type below to book a 1-on-1 session with Teejaswinni.
                      </p>
                      <button
                        type="button"
                        onClick={() => startBookingFlow()}
                        className="mt-1 h-[42px] px-[22px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer transition-colors"
                      >
                        Book a consultation
                      </button>
                    </div>
                  </section>
                ) : (
                  liveUpcomingSessions.map((sessionItem, sessionIdx) => {
                    const sessionStartMs = parseSessionStartMs(sessionItem.isoDate, sessionItem.timeRange);
                    const isWithinJoinWindow =
                      sessionStartMs !== null ? nowTick >= sessionStartMs - 10 * 60 * 1000 : false;
                    const rawMeet = (sessionItem.meetUrl || '').trim();
                    const normalizedMeetUrl = rawMeet
                      ? /^https?:\/\//i.test(rawMeet)
                        ? rawMeet
                        : `https://${rawMeet}`
                      : '';
                    const enabledJoinIds: string[] = Array.isArray(adminSettings.bookingRules?.enabledJoinIds)
                      ? adminSettings.bookingRules.enabledJoinIds
                      : [];
                    const disabledJoinIds: string[] = Array.isArray(adminSettings.bookingRules?.disabledJoinIds)
                      ? adminSettings.bookingRules.disabledJoinIds
                      : [];
                    const isExplicitlyEnabled = enabledJoinIds.includes(sessionItem.id);
                    const isExplicitlyDisabled = disabledJoinIds.includes(sessionItem.id);
                    const canJoinCall =
                      !sessionItem.isCancelled &&
                      sessionItem.paymentStatus !== 'pending' &&
                      Boolean(sessionItem.isConfirmed) &&
                      Boolean(normalizedMeetUrl) &&
                      !isExplicitlyDisabled &&
                      (isExplicitlyEnabled || isWithinJoinWindow);

                    const joinIcon = (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="shrink-0"
                      >
                        <rect x="3.5" y="6" width="12.5" height="12" rx="3" />
                        <path d="m16 10.5 4.5-2.5v8L16 13.5" />
                      </svg>
                    );

                    return (
                      <section
                        key={sessionItem.id}
                        className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(14px,11.5px_+_0.59vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[clamp(12px,11.1px_+_0.2vw,14px)]"
                      >
                        <p className="text-[12.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0 leading-[14.4px]">
                          {sessionIdx === 0 ? 'YOUR NEXT SESSION' : 'UPCOMING CONSULTATION'}
                        </p>

                        {/* Session Summary Header */}
                        <div className="flex items-center gap-[clamp(12px,10.3px_+_0.4vw,16px)]">
                          <span className="w-[clamp(56px,51.8px_+_0.98vw,66px)] min-h-[56.8px] py-[6px] rounded-[14px] bg-[#fde7f1] text-center shrink-0 flex flex-col items-center justify-center">
                            <span className="text-[12px] font-bold tracking-[1px] text-[#a33a6b] leading-[14.4px] uppercase block">
                              {sessionItem.weekday}
                            </span>
                            <span className="text-[clamp(22px,19.48px_+_0.59vw,28px)] font-black leading-none text-[#3d2352] block my-[2px]">
                              {sessionItem.day}
                            </span>
                            <span className="text-[12px] text-[#8a7e96] leading-[14.4px] uppercase block">
                              {sessionItem.month}
                            </span>
                          </span>

                          <div className="min-w-0 flex-1">
                            <h3 className="font-lato font-black text-[clamp(17.5px,16.03px_+_0.34vw,21px)] leading-[1.25] text-[#3d2352] m-0">
                              {sessionItem.title}
                            </h3>
                            <p className="text-[clamp(13px,12.37px_+_0.15vw,14.5px)] leading-[1.35] text-[#5d4d6e] mt-[4px] mb-0">
                              {sessionItem.timeRange} · {sessionItem.format}
                            </p>

                            {sessionItem.isCancelled ? (
                              <p className="mt-[6px] mb-0 inline-flex items-center gap-[6px] bg-red-50 text-[#b42318] rounded-full px-[10px] py-[3px] text-[12.5px] font-bold leading-[14.4px]">
                                <span>Cancelled</span>
                              </p>
                            ) : sessionItem.paymentStatus === 'pending' ? (
                              <p className="mt-[6px] mb-0 inline-flex items-center gap-[6px] bg-amber-50 text-amber-800 border border-amber-200 rounded-full px-[10px] py-[3px] text-[12.5px] font-bold leading-[14.4px]">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.3"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="shrink-0"
                                >
                                  <circle cx="12" cy="12" r="9" />
                                  <path d="M12 7v5l3 2" />
                                </svg>
                                <span>Payment Pending · ₹{(sessionItem.amount || 2499).toLocaleString('en-IN')}</span>
                              </p>
                            ) : sessionItem.statusLabel === 'Confirmed by Teejaswinni' ? (
                              <p className="mt-[6px] mb-0 inline-flex items-center gap-[6px] bg-[#e7f6ec] text-[#1f7a45] rounded-full px-[10px] py-[3px] text-[12.5px] font-bold leading-[14.4px]">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="3"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="shrink-0"
                                >
                                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                                </svg>
                                <span>{sessionItem.statusLabel}</span>
                              </p>
                            ) : !sessionItem.isConfirmed && sessionStartMs !== null && nowTick >= sessionStartMs ? (
                              <p className="mt-[6px] mb-0 inline-flex items-center gap-[6px] bg-red-50 text-[#b42318] border border-red-200 rounded-full px-[10px] py-[3px] text-[12.5px] font-bold leading-[14.4px]">
                                <span>Request expired — awaiting new slot from Teejaswinni</span>
                              </p>
                            ) : (
                              <p className="mt-[6px] mb-0 inline-flex items-center gap-[6px] bg-amber-50 text-amber-800 border border-amber-200 rounded-full px-[10px] py-[3px] text-[12.5px] font-bold leading-[14.4px]">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.3"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="shrink-0"
                                >
                                  <circle cx="12" cy="12" r="9" />
                                  <path d="M12 7v5l3 2" />
                                </svg>
                                <span>{sessionItem.statusLabel}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Action Row */}
                        <div className="flex flex-wrap items-center gap-[10px]">
                          {sessionItem.paymentStatus === 'pending' && !sessionItem.isCancelled && (
                            <button
                              type="button"
                              onClick={() =>
                                livePendingAdminRow && livePendingAdminRow.id === sessionItem.id
                                  ? openReviewForAdminBooking(livePendingAdminRow)
                                  : handlePayPendingSession(sessionItem)
                              }
                              className="h-[44px] px-[22px] rounded-full bg-[#d9952f] hover:bg-[#c58424] text-white font-bold text-[15px] inline-flex items-center justify-center gap-[8px] border-0 cursor-pointer transition-colors shadow-sm"
                            >
                              <span>Pay Now (₹{(sessionItem.amount || 2499).toLocaleString('en-IN')})</span>
                            </button>
                          )}

                          {canJoinCall ? (
                            <a
                              href={normalizedMeetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-[44px] px-[22px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15px] inline-flex items-center justify-center gap-[8px] no-underline transition-colors cursor-pointer"
                            >
                              {joinIcon}
                              <span>Join call</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              disabled
                              title={
                                !sessionItem.isConfirmed
                                  ? 'Waiting for Teejaswinni to confirm'
                                  : 'Join call opens 10 minutes before your session'
                              }
                              className="h-[44px] px-[22px] rounded-full bg-[#7a5aa6] text-white font-bold text-[15px] inline-flex items-center justify-center gap-[8px] border-0 opacity-45 cursor-not-allowed"
                            >
                              {joinIcon}
                              <span>Join call</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              handleAddToCalendar(
                                sessionItem.title,
                                sessionItem.isoDate,
                                `One-on-one session (${sessionItem.timeRange}) · ${sessionItem.format}`
                              )
                            }
                            disabled={
                              sessionItem.isCancelled ||
                              sessionItem.paymentStatus === 'pending' ||
                              !sessionItem.isConfirmed
                            }
                            className={`h-[44px] px-[18px] rounded-full bg-transparent border border-[#7a5aa6] text-[#7a5aa6] font-bold text-[15px] inline-flex items-center justify-center gap-[8px] transition-colors ${
                              sessionItem.isCancelled ||
                              sessionItem.paymentStatus === 'pending' ||
                              !sessionItem.isConfirmed
                                ? 'opacity-45 cursor-not-allowed'
                                : 'hover:bg-[#f3ebf8]/50 cursor-pointer'
                            }`}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="17"
                              height="17"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="shrink-0"
                            >
                              <rect x="4" y="5" width="16" height="15" rx="3" />
                              <path d="M4 10h16M9 3v4M15 3v4M12 13v4M10 15h4" />
                            </svg>
                            <span>Add to calendar</span>
                          </button>

                          {!sessionItem.isConfirmed && !sessionItem.isCancelled && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionSession(sessionItem);
                                  setRescheduleDate(sessionItem.isoDate);
                                  setRescheduleSlot(sessionItem.timeRange);
                                  setShowRescheduleModal(true);
                                }}
                                className="h-[44px] px-[6px] text-[#7a5aa6] hover:underline font-bold text-[14.5px] bg-transparent border-0 cursor-pointer"
                              >
                                Reschedule
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActionSession(sessionItem);
                                  setShowCancelModal(true);
                                }}
                                className="h-[44px] px-[6px] text-[#b42318] hover:underline font-bold text-[14.5px] bg-transparent border-0 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>

                        {/* Rule Note */}
                        <p
                          className={`text-[13px] leading-[15.2px] m-0 ${
                            sessionItem.isCancelled ? 'text-[#b42318] font-medium' : 'text-[#8a7e96]'
                          }`}
                        >
                          {sessionItem.isCancelled
                            ? 'This meeting is cancelled by the admin. You can book a new consultation.'
                            : sessionItem.paymentStatus === 'pending'
                              ? 'Complete your payment to confirm this consultation slot.'
                              : sessionItem.isConfirmed
                                ? 'The Join button turns on 10 minutes before your session.'
                                : `Teejaswinni will confirm your consultation shortly. Please wait — you can reschedule or cancel until ${freeChangeCutoff}.`}
                        </p>

                        {/* Checklist Callout (shown on immediate next session) */}
                        {sessionIdx === 0 && (
                          <div className="bg-[#fbf3e4] rounded-[14px] py-[clamp(12px,11.1px_+_0.2vw,14px)] px-[clamp(12px,10.3px_+_0.4vw,16px)]">
                            <p className="text-[14.5px] font-black leading-[17.6px] text-[#3d2352] mt-0 mb-[6px]">
                              Before your session
                            </p>
                            <ul className="pl-[20px] m-0 text-[clamp(13px,12.58px_+_0.1vw,14px)] leading-[1.7] text-[#4a3a5a] list-disc">
                              {sessionItem.checklist.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </section>
                    );
                  })
                )}
              </div>

              {/* Right Card: PAST SESSIONS */}
              <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(14px,11.5px_+_0.59vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[12px]">
                <p className="text-[12.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0 leading-[14.4px]">
                  PAST SESSIONS
                </p>

                {pastSessions.length === 0 ? (
                  <p className="text-[13.5px] text-[#8a7e96] py-4 m-0">
                    No completed consultations yet.
                  </p>
                ) : (
                  <>
                  {pastSessions
                    .slice((pastPage - 1) * 5, pastPage * 5)
                    .map((session) => (
                  <div
                    key={session.id}
                    className="pb-[12px] border-b border-[#efe4d2] flex flex-col gap-[8px]"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-[10px] gap-y-[2px]">
                      <strong className="text-[clamp(14.5px,14.08px_+_0.1vw,15.5px)] font-bold text-[#3d2352] leading-[18.4px]">
                        {session.title}
                      </strong>
                      <span className="text-[13px] text-[#8a7e96] leading-[18.4px]">
                        {session.dateLabel}{session.timeSlot ? ` · ${session.timeSlot}` : ''}
                      </span>
                    </div>

                    {String(session.status) === 'Cancelled' ? (
                      <div className="flex flex-wrap items-center gap-[12px]">
                        <span className="inline-flex items-center bg-red-50 text-[#b42318] rounded-full px-[10px] py-[2px] text-[12px] font-bold">
                          Cancelled
                        </span>
                        <button
                          type="button"
                          onClick={() => startBookingFlow()}
                          className="text-[13.5px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                        >
                          Book a new consultation
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="text-[13.5px] leading-[17.6px] text-[#5d4d6e] m-0">
                          {session.durationMins} min · {session.status} · {session.priceDisplay}
                        </p>

                        <div className="flex flex-wrap items-center gap-[14px]">
                          <button
                            type="button"
                            onClick={() => setActiveSummary(session)}
                            className="text-[14px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                          >
                            Read her summary
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              startBookingFlow(
                                CONSULTATION_CATALOG.find((c) => c.title === session.title) ||
                                  CONSULTATION_CATALOG[2]
                              )
                            }
                            className="text-[14px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                          >
                            Book a follow-up
                          </button>

                          {session.paymentStatus === 'paid' && (
                            <button
                              type="button"
                              onClick={() => setActiveInvoice(session)}
                              className="text-[14px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                            >
                              Invoice
                            </button>
                          )}

                          {session.rating ? (
                            <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#c58424]">
                              <span>{'★'.repeat(session.rating.stars)}{'☆'.repeat(5 - session.rating.stars)}</span>
                              <span className="text-[#5d4d6e]">({session.rating.stars}/5)</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setRatingTarget(session);
                                setRatingStars(0);
                                setRatingComment('');
                              }}
                              className="text-[13.5px] font-bold text-[#c58424] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                            >
                              ★ Rate session
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
                {pastSessions.length > 5 && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={pastPage >= Math.ceil(pastSessions.length / 5)}
                      onClick={() => setPastPage((p) => Math.min(Math.ceil(pastSessions.length / 5), p + 1))}
                      className="h-[32px] px-3 rounded-full border border-[#efe4d2] bg-white text-[12.5px] font-bold text-[#3d2352] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      ← Older
                    </button>
                    <span className="text-[12.5px] font-semibold text-[#8a7e96]">
                      Page {pastPage} of {Math.ceil(pastSessions.length / 5)}
                    </span>
                    <button
                      type="button"
                      disabled={pastPage <= 1}
                      onClick={() => setPastPage((p) => Math.max(1, p - 1))}
                      className="h-[32px] px-3 rounded-full border border-[#efe4d2] bg-white text-[12.5px] font-bold text-[#3d2352] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Newer →
                    </button>
                  </div>
                )}
                </>
                )}

                <p className="text-[13.5px] leading-[20.925px] text-[#5d4d6e] m-0">
                  {pastSessions.some((s) => String(s.status) !== 'Cancelled')
                    ? 'Summaries from Teejaswinni stay here, so you can come back to her guidance anytime.'
                    : 'Your cancelled consultations appear here — you can book a new consultation anytime.'}
                </p>
              </section>
            </div>

            {/* Row 3: Book a new consultation */}
            <section>
              <h2 className="font-lato font-black text-[clamp(18.5px,17.03px_+_0.34vw,22px)] leading-[1.25] text-[#3d2352] mt-0 mb-[clamp(10px,8.3px_+_0.4vw,14px)]">
                Book a new consultation
              </h2>

              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,clamp(155px,135px_+_4.5vw,200px)),1fr))] gap-[clamp(10px,8.3px_+_0.4vw,14px)]">
                {filteredCatalog.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => startBookingFlow(item)}
                    className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] overflow-hidden shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col text-left p-0 cursor-pointer hover:border-[#7a5aa6]/45 hover:-translate-y-0.5 transition-colors transition-transform"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full aspect-[16/10] object-cover block"
                    />
                    <span className="pt-[clamp(10px,9.1px_+_0.2vw,12px)] px-[clamp(12px,11.1px_+_0.2vw,14px)] pb-[clamp(12px,11.1px_+_0.2vw,14px)] flex flex-col gap-[4px] w-full">
                      <span className="text-[clamp(14px,13.58px_+_0.1vw,15px)] font-black text-[#3d2352] leading-[1.25] block">
                        {item.title}
                      </span>
                      <span className="text-[clamp(12px,11.58px_+_0.1vw,13px)] text-[#8a7e96] leading-[1.35] block">
                        {item.durationMins} min · {item.priceDisplay}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
        </main>
      </div>

      {/* Footer */}
      <StudentFooter />

      {/* Modal: Reschedule Session */}
      {showRescheduleModal && (actionSession || nextSession) && (() => {
        const modalTarget = (actionSession || nextSession)!;
        const minNoticeMs = parseMinNoticeMs(adminSettings.bookingRules?.minimumNotice);
        const isHoliday = Array.isArray(adminSettings.blockedDates)
          ? adminSettings.blockedDates.some(
              (b: any) => b?.from && b?.to && rescheduleDate >= b.from && rescheduleDate <= b.to
            )
          : false;
        const availableRescheduleSlots = isHoliday
          ? []
          : TIME_SLOTS.filter((slot) => {
              const startMs = parseSessionStartMs(rescheduleDate, slot);
              if (startMs !== null && startMs <= Date.now() + minNoticeMs) return false;
              const startPart = (slot.split(/[–-]/)[0] || '').trim();
              const isTaken = allBookedSlots.some(
                (b) => b.date === rescheduleDate && String(b.timeSlot || '').toLowerCase().includes(startPart.toLowerCase())
              );
              return !isTaken;
            });
        const effectiveRescheduleSlot = availableRescheduleSlots.includes(rescheduleSlot)
          ? rescheduleSlot
          : availableRescheduleSlots[0] || '';
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <h3 className="font-lato font-black text-[20px] m-0">
                Reschedule {modalTarget.title}
              </h3>
              <button
                type="button"
                onClick={() => setShowRescheduleModal(false)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                if (!effectiveRescheduleSlot) {
                  e.preventDefault();
                  showToast('No available slot on this date. Please choose another date.');
                  return;
                }
                if (effectiveRescheduleSlot !== rescheduleSlot) {
                  setRescheduleSlot(effectiveRescheduleSlot);
                }
                handleConfirmReschedule(e, effectiveRescheduleSlot);
              }}
              className="mt-4 flex flex-col gap-3.5"
            >
              <div>
                <label className="block text-[13.5px] font-bold text-[#3d2352] mb-1.5">
                  New date
                </label>
                <input
                  type="date"
                  min={todayIso}
                  required
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full h-[44px] rounded-full bg-[#faf5ec] border border-[#efe4d2] px-4 text-[14px] text-[#3d2352] outline-none"
                />
              </div>

              <div>
                <label className="block text-[13.5px] font-bold text-[#3d2352] mb-1.5">
                  New time slot
                </label>
                <select
                  value={effectiveRescheduleSlot}
                  onChange={(e) => setRescheduleSlot(e.target.value)}
                  className="w-full h-[44px] rounded-full bg-[#faf5ec] border border-[#efe4d2] px-4 text-[14px] text-[#3d2352] outline-none"
                >
                  {availableRescheduleSlots.length === 0 ? (
                    <option value="">No available slots on this date</option>
                  ) : (
                    availableRescheduleSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRescheduleModal(false)}
                  className="px-4 h-[42px] rounded-full border border-[#efe4d2] bg-white text-[#5d4d6e] font-bold text-[14px] cursor-pointer"
                >
                  Keep current
                </button>
                <button
                  type="submit"
                  disabled={!effectiveRescheduleSlot}
                  className="px-6 h-[42px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-[14px] border-0 cursor-pointer"
                >
                  Save new time
                </button>
              </div>
            </form>
          </div>
        </div>
        );
      })()}

      {/* Modal: Decline Admin-Booked Consultation Confirmation */}
      {declineTargetRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <h3 className="font-lato font-black text-[20px] m-0">Decline consultation?</h3>
            <p className="text-[14px] leading-[1.55] text-[#5d4d6e] mt-2 mb-5">
              Are you sure you want to decline the consultation booked by Teejaswinni?
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeclineTargetRow(null)}
                className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#3d2352] font-bold text-[14px] cursor-pointer"
              >
                Keep booking
              </button>
              <button
                type="button"
                onClick={handleConfirmDecline}
                className="px-5 h-[40px] rounded-full bg-[#b42318] hover:bg-[#991b1b] text-white font-bold text-[14px] border-0 cursor-pointer"
              >
                Yes, decline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Cancel Confirmation */}
      {showCancelModal && nextSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <h3 className="font-lato font-black text-[20px] m-0">Cancel consultation?</h3>
            <p className="text-[14px] leading-[1.55] text-[#5d4d6e] mt-2 mb-5">
              You’re cancelling your <strong>{nextSession.title}</strong> on{' '}
              <strong>
                {nextSession.weekday} {nextSession.day} {nextSession.month}
              </strong>
              . Free cancellation is available until {freeChangeCutoff}.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#3d2352] font-bold text-[14px] cursor-pointer"
              >
                Keep session
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-5 h-[40px] rounded-full bg-[#b42318] hover:bg-[#991b1b] text-white font-bold text-[14px] border-0 cursor-pointer"
              >
                Yes, cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Join Call Window Info */}
      {showJoinInfoModal && nextSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <h3 className="font-lato font-black text-[20px] m-0">Video room opens soon</h3>
            <p className="text-[14px] leading-[1.55] text-[#5d4d6e] mt-2 mb-5">
              Your Google Meet link for <strong>{nextSession.title}</strong> ({nextSession.weekday}{' '}
              {nextSession.day} {nextSession.month}, {nextSession.timeRange}) turns on 10 minutes
              before the session begins.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowJoinInfoModal(false)}
                className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Read Teejaswinni's Summary */}
      {/* Modal: Rate Completed Consultation (1–5 Stars) */}
      {ratingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#efe4d2]">
              <div>
                <p className="text-[11px] font-bold tracking-[1.4px] text-[#8a7e96] uppercase m-0">
                  RATE YOUR SESSION
                </p>
                <h3 className="font-lato font-black text-[19px] text-[#3d2352] mt-1 mb-0">
                  {ratingTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3.5">
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingStars(star)}
                    className={`text-[30px] leading-none bg-transparent border-0 cursor-pointer transition-transform hover:scale-110 ${
                      star <= ratingStars ? 'text-[#d9952f]' : 'text-[#dfd4c4]'
                    }`}
                    aria-label={`Rate ${star} out of 5`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <p className="text-center text-[13px] font-bold text-[#5d4d6e] m-0">
                {ratingStars > 0 ? `${ratingStars} out of 5 stars` : 'Tap a star to rate (1–5)'}
              </p>

              <textarea
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                rows={3}
                placeholder="Share a quick note about your experience (optional)..."
                className="w-full rounded-[12px] bg-[#faf5ec] border border-[#efe4d2] p-3 text-[13.5px] text-[#3d2352] outline-none resize-y"
              />

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setRatingTarget(null)}
                  className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#5d4d6e] font-bold text-[13.5px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submittingRating || ratingStars < 1}
                  onClick={async () => {
                    if (!ratingTarget || ratingStars < 1) return;
                    setSubmittingRating(true);
                    try {
                      await apiFetch(`/consultations/${ratingTarget.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          rating: ratingStars,
                          ratingComment: ratingComment.trim(),
                        }),
                      });
                      const newRating = {
                        stars: ratingStars,
                        comment: ratingComment.trim(),
                        ratedAt: new Date().toISOString(),
                      };
                      setPastSessions((prev) =>
                        prev.map((s) => (s.id === ratingTarget.id ? { ...s, rating: newRating } : s))
                      );
                      setRatingTarget(null);
                      window.dispatchEvent(new Event('consultation-updated'));
                      showToast(`Thank you for rating ${ratingStars}/5 stars!`);
                    } catch (err: any) {
                      showToast(err?.message || 'Could not submit rating. Please try again.');
                    } finally {
                      setSubmittingRating(false);
                    }
                  }}
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] disabled:opacity-50 text-white font-bold text-[13.5px] border-0 cursor-pointer"
                >
                  {submittingRating ? 'Submitting...' : 'Submit rating'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[88vh] flex flex-col bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#efe4d2] shrink-0">
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0">
                  SESSION SUMMARY · {activeSummary.dateLabel}
                </p>
                <h3 className="font-lato font-black text-[21px] text-[#3d2352] mt-1 mb-0">
                  {activeSummary.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveSummary(null)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1 shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-3.5 text-[14px]">
              {/* Booking & Birth Details */}
              <div className="rounded-[14px] bg-[#faf5ec] border border-[#efe4d2] p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                <div>
                  <span className="text-[#8a7e96] block text-[11.5px]">Name</span>
                  <span className="font-bold text-[#3d2352]">{activeSummary.studentName || user?.fullName || '—'}</span>
                </div>
                <div>
                  <span className="text-[#8a7e96] block text-[11.5px]">Date &amp; Time</span>
                  <span className="font-bold text-[#3d2352]">
                    {activeSummary.dateLabel}{activeSummary.timeSlot ? ` · ${activeSummary.timeSlot}` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-[#8a7e96] block text-[11.5px]">Date of Birth</span>
                  <span className="font-bold text-[#3d2352]">{activeSummary.dob || '—'}</span>
                </div>
                <div>
                  <span className="text-[#8a7e96] block text-[11.5px]">Time of Birth</span>
                  <span className="font-bold text-[#3d2352]">{activeSummary.birthTime || '—'}</span>
                </div>
                <div>
                  <span className="text-[#8a7e96] block text-[11.5px]">Place of Birth</span>
                  <span className="font-bold text-[#3d2352]">{activeSummary.birthPlace || '—'}</span>
                </div>
                <div>
                  <span className="text-[#8a7e96] block text-[11.5px]">Format &amp; Language</span>
                  <span className="font-bold text-[#3d2352]">
                    {activeSummary.format || 'Google Meet video call'} · {activeSummary.language || 'English'}
                  </span>
                </div>
                {(activeSummary.title.toLowerCase().includes('love') ||
                  activeSummary.title.toLowerCase().includes('marriage') ||
                  activeSummary.partnerName ||
                  activeSummary.partnerDob) && (
                  <>
                    <div>
                      <span className="text-[#8a7e96] block text-[11.5px]">Partner’s Name</span>
                      <span className="font-bold text-[#3d2352]">{activeSummary.partnerName || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[#8a7e96] block text-[11.5px]">Partner’s Date of Birth</span>
                      <span className="font-bold text-[#3d2352]">{activeSummary.partnerDob || '—'}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="rounded-[12px] bg-[#f3ebf8] px-3.5 py-2.5 text-[#5a2b6b] font-bold break-words">
                {activeSummary.summary.keyNumbers}
              </div>

              <p className="text-[#4a3a5a] leading-[1.6] m-0 whitespace-pre-wrap break-words">
                {activeSummary.summary.notes}
              </p>

              <div className="rounded-[14px] bg-[#fbf3e4] px-4 py-3">
                <p className="font-black text-[#3d2352] mt-0 mb-1.5">Recommended guidance</p>
                <ul className="pl-5 m-0 text-[#4a3a5a] leading-[1.65] list-disc space-y-1 break-words">
                  {activeSummary.summary.actionSteps.map((step, idx) => (
                    <li key={`${idx}-${step}`}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-[#efe4d2] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const s = activeSummary;
                  const isPartner =
                    s.title.toLowerCase().includes('love') ||
                    s.title.toLowerCase().includes('marriage') ||
                    Boolean(s.partnerName) ||
                    Boolean(s.partnerDob);
                  const esc = (v?: string) =>
                    String(v || '—')
                      .replace(/&/g, '&amp;')
                      .replace(/</g, '&lt;')
                      .replace(/>/g, '&gt;');
                  const win = window.open('', '_blank', 'width=850,height=1100');
                  if (!win) {
                    showToast('Please allow popups to download the A4 PDF.');
                    return;
                  }
                  const logoUrl = `${window.location.origin}/admin-logo.jpg`;
                  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(s.title)} - Summary</title>
  <style>
    @page { size: A4; margin: 15mm; }
    * { box-sizing: border-box; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #3d2352; margin: 0; padding: 0; line-height: 1.55; background: #fff; }
    .letterhead { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-bottom: 14px; border-bottom: 2px solid #7a5aa6; margin-bottom: 18px; }
    .brand-left { display: flex; align-items: center; gap: 12px; }
    .logo { width: 52px; height: 52px; border-radius: 12px; object-fit: cover; border: 1px solid #efe4d2; }
    .brand-name { font-size: 18px; font-weight: 800; color: #241a4a; margin: 0; }
    .brand-meta { font-size: 11.5px; color: #6d6285; margin: 2px 0 0; }
    .doc-tag { text-align: right; font-size: 11px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; color: #7a5aa6; }
    .title-block { margin-bottom: 16px; }
    .title-block h1 { font-size: 22px; margin: 0; color: #241a4a; }
    .title-sub { font-size: 12.5px; color: #8a7e96; margin: 4px 0 0; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 18px; background: #faf5ec; border: 1px solid #efe4d2; border-radius: 12px; padding: 14px 16px; margin-bottom: 18px; font-size: 13px; }
    .label { font-size: 11px; color: #8a7e96; text-transform: uppercase; letter-spacing: 0.5px; display: block; }
    .val { font-weight: 700; color: #3d2352; }
    .badge { background: #f3ebf8; color: #5a2b6b; border: 1px solid #e2d1f0; font-weight: 700; padding: 10px 14px; border-radius: 10px; margin-bottom: 16px; font-size: 13.5px; }
    .section-title { font-size: 12px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #7a5aa6; margin: 0 0 6px; }
    .notes { white-space: pre-wrap; font-size: 13.5px; color: #4a3a5a; margin-bottom: 18px; padding: 12px 14px; border-left: 3px solid #7a5aa6; background: #fcf9fe; border-radius: 0 8px 8px 0; }
    .guidance { background: #fbf3e4; border: 1px solid #efe4d2; border-radius: 12px; padding: 14px 18px; font-size: 13.5px; }
    .guidance h3 { margin: 0 0 8px; font-size: 14.5px; color: #3d2352; }
    .guidance ul { margin: 0; padding-left: 20px; }
    .guidance li { margin-bottom: 5px; }
    .footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #efe4d2; font-size: 11.5px; color: #8a7e96; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="letterhead">
    <div class="brand-left">
      <img src="${logoUrl}" alt="Diviine Infinity Numerology" class="logo" />
      <div>
        <p class="brand-name">Diviine Infinity Numerology</p>
        <p class="brand-meta">123, Green Valley Road, Indiranagar, Bengaluru 560038</p>
        <p class="brand-meta">Phone: +91 98201 66000 · Email: support@diviineinfinity.com</p>
      </div>
    </div>
    <div class="doc-tag">Consultation<br/>Summary</div>
  </div>
  <div class="title-block">
    <h1>${esc(s.title)}</h1>
    <p class="title-sub">${esc(s.dateLabel)}${s.timeSlot ? ' · ' + esc(s.timeSlot) : ''} · ${s.durationMins} min</p>
  </div>
  <div class="grid">
    <div><span class="label">Name</span><span class="val">${esc(s.studentName || user?.fullName)}</span></div>
    <div><span class="label">Date &amp; Time</span><span class="val">${esc(s.dateLabel)}${s.timeSlot ? ' · ' + esc(s.timeSlot) : ''}</span></div>
    <div><span class="label">Date of Birth</span><span class="val">${esc(s.dob)}</span></div>
    <div><span class="label">Time of Birth</span><span class="val">${esc(s.birthTime)}</span></div>
    <div><span class="label">Place of Birth</span><span class="val">${esc(s.birthPlace)}</span></div>
    <div><span class="label">Format &amp; Language</span><span class="val">${esc(s.format)} · ${esc(s.language)}</span></div>
    ${isPartner ? `<div><span class="label">Partner's Name</span><span class="val">${esc(s.partnerName)}</span></div><div><span class="label">Partner's Date of Birth</span><span class="val">${esc(s.partnerDob)}</span></div>` : ''}
  </div>
  <div class="badge">${esc(s.summary.keyNumbers)}</div>
  <p class="section-title">Session Summary</p>
  <div class="notes">${esc(s.summary.notes)}</div>
  <div class="guidance">
    <h3>Recommended Guidance</h3>
    <ul>${s.summary.actionSteps.map((st) => `<li>${esc(st)}</li>`).join('')}</ul>
  </div>
  <div class="footer">
    <span>With warm guidance, Teejaswinni</span>
    <span>Diviine Infinity Numerology · support@diviineinfinity.com</span>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
                  win.document.close();
                }}
                className="px-4 h-[40px] rounded-full border border-[#7a5aa6] bg-white hover:bg-[#f6f1fa] text-[#7a5aa6] font-bold text-[13.5px] cursor-pointer"
              >
                Download as PDF
              </button>
              <button
                type="button"
                onClick={() => setActiveSummary(null)}
                className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Invoice Receipt */}
      {activeInvoice && activeInvoice.paymentStatus === 'paid' && (() => {
        const snap = activeInvoice.invoiceSnapshot || null;
        const numericAmount = Number(snap?.amount ?? activeInvoice.amount ?? Number(String(activeInvoice.priceDisplay).replace(/[^0-9.]/g, ''))) || 2499;
        const taxBreakdown = computeTaxBreakdown(numericAmount);
        const invNo = snap?.invoiceNo || activeInvoice.invoiceId;
        const dateFormatted = snap?.dateFormatted || activeInvoice.dateLabel;
        const billedName = snap?.billedToName || user?.fullName || 'Student';
        const billedEmail = snap?.billedToEmail || user?.email || '—';
        const billedAddress = snap?.billedToAddress || user?.city || 'India';
        const payMethod = snap?.paymentMethod || 'Razorpay';
        const payId = snap?.paymentId || invNo;
        const placeOfSupply = snap?.placeOfSupply || 'Karnataka';
        const forTitle = snap?.forTitle || activeInvoice.title;
        const forSubtitle = snap?.forSubtitle || `${activeInvoice.durationMins} min 1:1 consultation`;
        const sacCode = snap?.sacCode || '999293';
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
            <div className="w-full max-w-[680px] bg-white rounded-[18px] p-6 sm:p-8 shadow-2xl text-[#241a4a] max-h-[92vh] overflow-y-auto">
              {/* Brand & TAX INVOICE Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#ece7f3]">
                <div className="flex items-center gap-3">
                  <img
                    src="/admin-logo.jpg"
                    alt="Diviine Infinity Numerology"
                    className="w-11 h-11 rounded-[10px] object-cover shrink-0"
                  />
                  <div>
                    <h3 className="font-serif text-[19px] font-bold text-[#241a4a] m-0 leading-tight">
                      Diviine Infinity Numerology
                    </h3>
                    <p className="text-[12px] text-[#6d6285] m-0 mt-0.5">
                      123, Green Valley Road, Indiranagar, Bengaluru 560038
                    </p>
                    <p className="text-[12px] text-[#6d6285] m-0">
                      GSTIN 29ABCDE1234F1Z5 · support@diviineinfinity.com
                    </p>
                  </div>
                </div>
                <div className="text-right ml-auto">
                  <p className="text-[16px] font-bold tracking-[1.5px] text-[#241a4a] m-0">
                    TAX INVOICE
                  </p>
                  <p className="text-[12.5px] font-bold text-[#241a4a] m-0 mt-1">
                    No. {invNo}
                  </p>
                  <p className="text-[12px] text-[#6d6285] m-0">
                    Date {dateFormatted}
                  </p>
                </div>
              </div>

              {/* BILL TO / PAYMENT */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-5 text-[12.5px]">
                <div>
                  <p className="text-[10px] font-bold tracking-[1.2px] text-[#8a7ea3] uppercase m-0">
                    BILL TO
                  </p>
                  <p className="font-bold text-[#241a4a] m-0 mt-1">
                    {billedName}
                  </p>
                  <p className="text-[#6d6285] m-0">{billedEmail}</p>
                  <p className="text-[#6d6285] m-0">{billedAddress}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-[10px] font-bold tracking-[1.2px] text-[#8a7ea3] uppercase m-0">
                    PAYMENT
                  </p>
                  <p className="font-bold text-[#241a4a] m-0 mt-1">{payMethod}</p>
                  <p className="text-[#6d6285] m-0">Ref {payId}</p>
                  <p className="text-[#6d6285] m-0">Place of supply: {placeOfSupply}</p>
                </div>
              </div>

              {/* Line Item Table */}
              <div className="rounded-[12px] border border-[#ece7f3] overflow-hidden mb-4">
                <table className="w-full border-collapse text-[12.5px]">
                  <thead>
                    <tr className="bg-[#faf7f2] text-[#8a7ea3] text-[10.5px] uppercase tracking-[1px]">
                      <th className="text-left py-2.5 px-3 font-bold">Description</th>
                      <th className="text-left py-2.5 px-3 font-bold">SAC</th>
                      <th className="text-left py-2.5 px-3 font-bold">Qty</th>
                      <th className="text-right py-2.5 px-3 font-bold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-[#ece7f3]">
                      <td className="py-3 px-3">
                        <strong className="text-[#241a4a] block">{forTitle}</strong>
                        <span className="text-[11.5px] text-[#6d6285]">
                          {forSubtitle}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#4a3a5a]">{sacCode}</td>
                      <td className="py-3 px-3 text-[#4a3a5a]">1</td>
                      <td className="py-3 px-3 text-right font-bold text-[#241a4a]">
                        {formatInrExact(taxBreakdown.taxable)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Tax Totals */}
              <div className="max-w-[260px] ml-auto text-[12.5px] space-y-1.5 text-[#6d6285]">
                <div className="flex justify-between">
                  <span>Taxable value</span>
                  <span>{formatInrExact(taxBreakdown.taxable)}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST 9%</span>
                  <span>{formatInrExact(taxBreakdown.cgst)}</span>
                </div>
                <div className="flex justify-between">
                  <span>SGST 9%</span>
                  <span>{formatInrExact(taxBreakdown.sgst)}</span>
                </div>
                <div className="flex justify-between pt-2 mt-2 border-t border-[#ece7f3] text-[14px] font-bold text-[#241a4a]">
                  <span>Total paid</span>
                  <span>{formatInrExact(taxBreakdown.total)}</span>
                </div>
              </div>

              {/* Footer */}
              <p className="text-[11.5px] text-[#8a7ea3] border-t border-[#ece7f3] pt-3.5 mt-5 mb-0">
                Amount in words:{' '}
                <strong className="text-[#241a4a]">{numberToWordsInr(numericAmount)}</strong>. This is a computer-generated invoice.
              </p>

              {/* Actions */}
              <div className="mt-5 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() =>
                    printTaxInvoice({
                      invoiceNo: invNo,
                      dateFormatted,
                      studentName: billedName,
                      studentEmail: billedEmail,
                      studentAddress: billedAddress,
                      method: payMethod,
                      paymentId: payId,
                      placeOfSupply,
                      forTitle,
                      forSubtitle,
                      sacCode,
                      amount: numericAmount,
                    })
                  }
                  className="px-4 h-[40px] rounded-full border border-[#7a5aa6] bg-white text-[#7a5aa6] hover:bg-[#faf5ec] font-bold text-[13.5px] cursor-pointer"
                >
                  Download / Print PDF
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInvoice(null)}
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[13.5px] border-0 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
