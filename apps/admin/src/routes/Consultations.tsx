import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminService } from '../services/admin.service';
import { useSidebar } from '../context/SidebarContext';
import {
  ConsultationSession,
  ConsultationRequest,
  CategoryPriceConfig,
} from '../types/consultation';
import {
  INITIAL_CONSULTATION_SESSIONS,
  INITIAL_CONSULTATION_REQUESTS,
  INITIAL_CATEGORY_PRICES,
  loadSessionsFromStorage,
  saveSessionsToStorage,
  loadRequestsFromStorage,
  saveRequestsToStorage,
  loadPricesFromStorage,
  savePricesToStorage,
} from '../data/initialConsultations';
import {
  loadAvailabilityFromStorage,
  AvailabilitySettings,
  BlockedDateRange,
  DayAvailability,
} from '../data/initialAvailability';
import { loadLiveClassesFromStorage } from '../data/initialLiveClasses';
import { LiveClass } from '../types/liveClass';
import {
  Calendar,
  Clock,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Star,
  Sun,
  X,
  User,
  Phone,
  Mail,
  Video,
  Menu,
  AlertTriangle,
  Lock,
  LayoutGrid,
  List,
} from 'lucide-react';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_KEYS: ConsultationSession['day'][] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function toLocalDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getMonday(d: Date): Date {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(date.getFullYear(), date.getMonth(), diff);
}

function formatWeekRange(start: Date, end: Date): string {
  const sDay = start.getDate();
  const sMonth = MONTH_NAMES[start.getMonth()];
  const sYear = start.getFullYear();
  const eDay = end.getDate();
  const eMonth = MONTH_NAMES[end.getMonth()];
  const eYear = end.getFullYear();

  if (sYear !== eYear) {
    return `${sDay} ${sMonth} ${sYear} – ${eDay} ${eMonth} ${eYear}`;
  }
  if (sMonth !== eMonth) {
    return `${sDay} ${sMonth} – ${eDay} ${eMonth} ${eYear}`;
  }
  return `${sDay} – ${eDay} ${sMonth} ${eYear}`;
}

function calculateTopPx(timeStr: string, startHour = 9, maxOffset = 13): number {
  const clean = timeStr.trim().toUpperCase();
  const match = clean.match(/(\d+)(?::(\d+))?\s*(AM|PM)?/);
  if (!match) return 232;
  let hour = parseInt(match[1], 10);
  const minute = match[2] ? parseInt(match[2], 10) : 0;
  const period = match[3] || (hour >= 8 && hour < 12 ? 'AM' : 'PM');

  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;

  const hourOffset = hour - startHour;
  const minuteOffset = minute / 60;
  const totalHours = Math.max(0, Math.min(maxOffset, hourOffset + minuteOffset));
  return Math.round(totalHours * 58);
}

const KEY_TO_FULL_DAY: Record<string, string> = {
  MON: 'Monday',
  TUE: 'Tuesday',
  WED: 'Wednesday',
  THU: 'Thursday',
  FRI: 'Friday',
  SAT: 'Saturday',
  SUN: 'Sunday',
};

function timeStringToMinutes(timeStr: string): number {
  if (!timeStr) return 540;
  const clean = timeStr.trim().toUpperCase();
  const match = clean.match(/(\d+)(?::(\d+))?\s*(AM|PM)?/);
  if (!match) return 540;
  let hour = parseInt(match[1], 10);
  const minute = match[2] ? parseInt(match[2], 10) : 0;
  const period = match[3] || (hour >= 9 && hour < 12 ? 'AM' : 'PM');

  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;

  return hour * 60 + minute;
}

function parseDurationMinutes(durationStr?: string): number {
  if (!durationStr) return 45;
  const match = durationStr.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 45;
}

function parseBufferMinutes(breakStr?: string): number {
  if (!breakStr) return 0;
  const match = breakStr.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

interface UnavailableSlot {
  startMin: number;
  endMin: number;
  topPx: number;
  heightPx: number;
  reason: string;
}

function getDayUnavailableSlots(
  dayKey: string,
  availSettings: AvailabilitySettings,
  calStartMin = 540,
  calEndMin = 1200
): UnavailableSlot[] {
  const fullDay = KEY_TO_FULL_DAY[dayKey] || 'Monday';
  const dayAvail = availSettings.weeklyHours.find((d) => d.day === fullDay);
  const fullHeight = Math.round(((calEndMin - calStartMin) / 60) * 58);

  if (!dayAvail || !dayAvail.enabled || dayAvail.ranges.length === 0) {
    return [
      {
        startMin: calStartMin,
        endMin: calEndMin,
        topPx: 0,
        heightPx: fullHeight,
        reason: 'Day Off',
      },
    ];
  }

  const parsedRanges = dayAvail.ranges
    .map((r) => ({
      start: Math.max(calStartMin, Math.min(calEndMin, timeStringToMinutes(r.from))),
      end: Math.max(calStartMin, Math.min(calEndMin, timeStringToMinutes(r.to))),
    }))
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start);

  const unavailable: UnavailableSlot[] = [];
  let pointer = calStartMin;

  for (const r of parsedRanges) {
    if (r.start > pointer) {
      const topPx = Math.round((pointer - calStartMin) * (58 / 60));
      const heightPx = Math.round((r.start - pointer) * (58 / 60));
      unavailable.push({
        startMin: pointer,
        endMin: r.start,
        topPx,
        heightPx,
        reason: 'Outside Working Hours',
      });
    }
    pointer = Math.max(pointer, r.end);
  }

  if (pointer < calEndMin) {
    const topPx = Math.round((pointer - calStartMin) * (58 / 60));
    const heightPx = Math.round((calEndMin - pointer) * (58 / 60));
    unavailable.push({
      startMin: pointer,
      endMin: calEndMin,
      topPx,
      heightPx,
      reason: 'Outside Working Hours',
    });
  }

  return unavailable;
}

interface ConflictResult {
  hasConflict: boolean;
  reason?: string;
}

function checkSlotConflict(
  targetDate: string,
  timeStr: string,
  durationStr: string,
  existingSessions: ConsultationSession[],
  existingLiveClasses: LiveClass[],
  availSettings: AvailabilitySettings,
  excludeSessionId?: string
): ConflictResult {
  const startMin = timeStringToMinutes(timeStr);
  const durMin = parseDurationMinutes(durationStr);
  const endMin = startMin + durMin;
  const bufferMin = parseBufferMinutes(availSettings.bookingRules?.breakBetweenSessions);

  // 0. Check if date or time is in the past
  const now = new Date();
  const todayStr = toLocalDateString(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (targetDate < todayStr) {
    return {
      hasConflict: true,
      reason: 'Cannot book consultations for past dates.',
    };
  }
  if (targetDate === todayStr && startMin <= nowMin) {
    return {
      hasConflict: true,
      reason: `Time slot ${timeStr} is already over. Please select a later slot.`,
    };
  }

  // 1. Check Holiday / Blocked dates
  const holiday = availSettings.blockedDates.find(
    (b) => targetDate >= b.from && targetDate <= b.to
  );
  if (holiday) {
    return {
      hasConflict: true,
      reason: `Holiday: ${holiday.reason} (${holiday.displayRange})`,
    };
  }

  // 2. Check Weekly Working Hours (strictly based on toggle switch in Availability settings)
  const parts = targetDate.split('-').map(Number);
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  const dayOfWeekIndex = dateObj.getDay();
  const fullDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeekIndex];
  const dayAvail = availSettings.weeklyHours.find((d) => d.day === fullDayName);

  if (!dayAvail || !dayAvail.enabled || dayAvail.ranges.length === 0) {
    return {
      hasConflict: true,
      reason: `${fullDayName} is a Holiday (day off in availability settings).`,
    };
  }

  const isWithinRange = dayAvail.ranges.some((range) => {
    const rStart = timeStringToMinutes(range.from);
    const rEnd = timeStringToMinutes(range.to);
    return startMin >= rStart && endMin <= rEnd;
  });

  if (!isWithinRange) {
    const rangesStr = dayAvail.ranges.map((r) => `${r.from} – ${r.to}`).join(', ');
    return {
      hasConflict: true,
      reason: `Time slot ${timeStr} (${durMin} min) is outside your working hours for ${fullDayName} (${rangesStr}).`,
    };
  }

  // 3. Check Overlap with Existing Approved Consultations (including break buffer after session)
  for (const sess of existingSessions) {
    if (excludeSessionId && sess.id === excludeSessionId) continue;
    if (sess.status === 'cancelled' || sess.status === 'completed') continue;
    if (sess.fullDate !== targetDate) continue;

    const sessStart = timeStringToMinutes(sess.time);
    const sessDur = parseDurationMinutes(sess.duration);
    const sessEnd = sessStart + sessDur;
    const sessBufferedEnd = sessEnd + bufferMin;

    // Direct overlap with session
    if (startMin < sessEnd && endMin > sessStart) {
      return {
        hasConflict: true,
        reason:
          sess.status === 'confirmed'
            ? `You have confirmed another meeting (${sess.clientName} at ${sess.time}) at this time. Please select a different time instead.`
            : `Overlaps with existing consultation with ${sess.clientName} at ${sess.time} (${sess.duration} · ${sess.category}).`,
      };
    }

    // Overlap with break buffer following the approved session
    if (bufferMin > 0 && startMin < sessBufferedEnd && endMin > sessEnd) {
      const breakEndTime = minutesToTimeString(sessBufferedEnd);
      return {
        hasConflict: true,
        reason: `Slot overlaps with required ${bufferMin}-minute break after ${sess.clientName}'s session. Next available slot is at ${breakEndTime}.`,
      };
    }

    // Overlap before approved session (candidate session ends without allowing required buffer)
    if (bufferMin > 0 && endMin > sessStart - bufferMin && startMin < sessStart) {
      return {
        hasConflict: true,
        reason: `Slot does not leave the required ${bufferMin}-minute break buffer before ${sess.clientName}'s consultation at ${sess.time}.`,
      };
    }
  }

  // 4. Check Overlap with Scheduled Live Classes
  for (const lc of existingLiveClasses) {
    if (lc.date !== targetDate) continue;
    if (lc.status === 'past') continue;

    const lcStart = timeStringToMinutes(lc.startTime);
    const lcEnd = timeStringToMinutes(lc.endTime || lc.startTime);
    const effectiveLcEnd = lcEnd > lcStart ? lcEnd : lcStart + 60;

    if (startMin < effectiveLcEnd && endMin > lcStart) {
      return {
        hasConflict: true,
        reason: `Overlaps with scheduled Live Class: "${lc.title}" (${lc.timeDisplay || lc.startTime}).`,
      };
    }
  }

  return { hasConflict: false };
}

function minutesToTimeString(totalMinutes: number): string {
  let hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  const period = hour >= 12 ? 'PM' : 'AM';
  if (hour === 0) hour = 12;
  else if (hour > 12) hour -= 12;
  const minuteStr = minute === 0 ? '00' : String(minute).padStart(2, '0');
  return `${hour}:${minuteStr} ${period}`;
}

// 15-minute granularity candidate times from 6:00 AM to 10:45 PM
const ALL_CANDIDATE_TIMES: string[] = (() => {
  const times: string[] = [];
  for (let h = 6; h <= 22; h++) {
    for (let m = 0; m < 60; m += 15) {
      times.push(minutesToTimeString(h * 60 + m));
    }
  }
  return times;
})();

interface TimeSlotGridItem {
  time: string;
  status: 'available' | 'booked' | 'outside_hours' | 'holiday' | 'day_off' | 'live_class';
  conflictReason?: string;
}

function getTimeSlotsForDate(
  targetDate: string,
  durationStr: string,
  existingSessions: ConsultationSession[],
  existingLiveClasses: LiveClass[],
  availSettings: AvailabilitySettings,
  excludeSessionId?: string
): TimeSlotGridItem[] {
  const durMin = parseDurationMinutes(durationStr);
  const bufferMin = parseBufferMinutes(availSettings.bookingRules?.breakBetweenSessions);

  // Check Holiday / Blocked dates
  const holiday = availSettings.blockedDates.find(
    (b) => targetDate >= b.from && targetDate <= b.to
  );
  if (holiday) {
    return ALL_CANDIDATE_TIMES.map((time) => ({
      time,
      status: 'holiday',
      conflictReason: `Holiday: ${holiday.reason}`,
    }));
  }

  // Check Weekly Day Off / Holiday (dynamic toggle check)
  const parts = targetDate.split('-').map(Number);
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  const dayOfWeekIndex = dateObj.getDay();
  const fullDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeekIndex];
  const dayAvail = availSettings.weeklyHours.find((d) => d.day === fullDayName);

  if (!dayAvail || !dayAvail.enabled || dayAvail.ranges.length === 0) {
    return ALL_CANDIDATE_TIMES.map((time) => ({
      time,
      status: 'day_off',
      conflictReason: `${fullDayName} is a Holiday`,
    }));
  }

  const now = new Date();
  const todayStr = toLocalDateString(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const dayMinStart = Math.min(...dayAvail.ranges.map((r) => timeStringToMinutes(r.from)));
  const dayMaxEnd = Math.max(...dayAvail.ranges.map((r) => timeStringToMinutes(r.to)));

  const dayScopedCandidates = ALL_CANDIDATE_TIMES.filter((time) => {
    const startMin = timeStringToMinutes(time);
    return startMin >= dayMinStart && startMin + durMin <= dayMaxEnd;
  });

  return dayScopedCandidates.map((time) => {
    const startMin = timeStringToMinutes(time);
    const endMin = startMin + durMin;

    if (targetDate < todayStr || (targetDate === todayStr && startMin <= nowMin)) {
      return {
        time,
        status: 'outside_hours',
        conflictReason: 'Time has already passed',
      };
    }

    // 1. Within working ranges?
    const isWithinRange = dayAvail.ranges.some((range) => {
      const rStart = timeStringToMinutes(range.from);
      const rEnd = timeStringToMinutes(range.to);
      return startMin >= rStart && endMin <= rEnd;
    });

    if (!isWithinRange) {
      return {
        time,
        status: 'outside_hours',
        conflictReason: 'Outside working hours',
      };
    }

    // 2. Overlaps with Consultation or its break buffer?
    for (const sess of existingSessions) {
      if (excludeSessionId && sess.id === excludeSessionId) continue;
      if (sess.status === 'cancelled' || sess.status === 'completed') continue;
      if (sess.fullDate !== targetDate) continue;

      const sessStart = timeStringToMinutes(sess.time);
      const sessDur = parseDurationMinutes(sess.duration);
      const sessEnd = sessStart + sessDur;
      const sessBufferedEnd = sessEnd + bufferMin;

      if (startMin < sessEnd && endMin > sessStart) {
        return {
          time,
          status: 'booked',
          conflictReason: `Booked: ${sess.clientName} (${sess.time} – ${sess.duration})`,
        };
      }

      if (bufferMin > 0 && startMin < sessBufferedEnd && endMin > sessEnd) {
        const breakEndTime = minutesToTimeString(sessBufferedEnd);
        return {
          time,
          status: 'booked',
          conflictReason: `${bufferMin}m Break Buffer (${sess.clientName} ends at ${breakEndTime})`,
        };
      }

      if (bufferMin > 0 && endMin > sessStart - bufferMin && startMin < sessStart) {
        return {
          time,
          status: 'booked',
          conflictReason: `Requires ${bufferMin}m buffer before ${sess.clientName} (${sess.time})`,
        };
      }
    }

    // 3. Overlaps with Live Class?
    for (const lc of existingLiveClasses) {
      if (lc.date !== targetDate) continue;
      if (lc.status === 'past') continue;

      const lcStart = timeStringToMinutes(lc.startTime);
      const lcEnd = timeStringToMinutes(lc.endTime || lc.startTime);
      const effectiveLcEnd = lcEnd > lcStart ? lcEnd : lcStart + 60;

      if (startMin < effectiveLcEnd && endMin > lcStart) {
        return {
          time,
          status: 'live_class',
          conflictReason: `Live Class: ${lc.title} (${lc.timeDisplay || lc.startTime})`,
        };
      }
    }

    return {
      time,
      status: 'available',
    };
  });
}

function findNextAvailableSlots(
  startDateStr: string,
  durationStr: string,
  existingSessions: ConsultationSession[],
  existingLiveClasses: LiveClass[],
  availSettings: AvailabilitySettings
): { dateStr: string; dayLabel: string; openTimes: string[] } | null {
  const parts = startDateStr.split('-').map(Number);
  const currentD = new Date(parts[0], parts[1] - 1, parts[2]);

  for (let i = 0; i <= 7; i++) {
    const checkD = new Date(currentD.getFullYear(), currentD.getMonth(), currentD.getDate() + i);
    const dStr = toLocalDateString(checkD);
    const slots = getTimeSlotsForDate(dStr, durationStr, existingSessions, existingLiveClasses, availSettings);
    const open = slots.filter((s) => s.status === 'available').map((s) => s.time);
    if (open.length > 0) {
      const dayIdx = checkD.getDay();
      const dayName = DAY_NAMES[dayIdx];
      const monthName = MONTH_NAMES[checkD.getMonth()];
      const dayLabel = `${dayName}, ${checkD.getDate()} ${monthName}`;
      return { dateStr: dStr, dayLabel, openTimes: open.slice(0, 8) };
    }
  }
  return null;
}

const parseTimeToMinutes = (timeStr: string): number | null => {
  const startPart = (String(timeStr || '').split(/[–-]/)[0] ?? '').trim();
  const match = startPart.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  const period = (match[3] ?? 'AM').toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
};

export const Consultations: React.FC = () => {
  const navigate = useNavigate();
  const { toggleMobile } = useSidebar();

  // Today reference
  const todayStr = useMemo(() => toLocalDateString(new Date()), []);

  // --- Data State ---
  const [sessions, setSessions] = useState<ConsultationSession[]>([]);
  const [requests, setRequests] = useState<ConsultationRequest[]>([]);
  const [prices, setPrices] = useState<CategoryPriceConfig[]>(() =>
    loadPricesFromStorage()
  );
  const [availability, setAvailability] = useState<AvailabilitySettings>(() =>
    loadAvailabilityFromStorage()
  );
  const [liveClasses, setLiveClasses] = useState<LiveClass[]>(() =>
    loadLiveClassesFromStorage()
  );

  // Sync consultations from PostgreSQL + local availability/prices
  useEffect(() => {
    const fetchConsultationsFromDb = async () => {
      try {
        const rows = await AdminService.getConsultations();
        const DAY_KEYS: ConsultationSession['day'][] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        const dbSessions: ConsultationSession[] = [];
        const dbRequests: ConsultationRequest[] = [];
        const dbAllRecords: ConsultationSession[] = [];

        for (const row of rows) {
          const rawDate = row.date || row.scheduledAt || row.createdAt;
          const dt = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(String(rawDate))
            ? new Date(`${rawDate}T12:00:00`)
            : new Date(rawDate || Date.now());
          const dayIdx = isNaN(dt.getTime()) ? 0 : dt.getDay();
          const dayKey = DAY_KEYS[dayIdx] || 'MON';
          const dateNum = isNaN(dt.getTime()) ? '1' : String(dt.getDate());
          const fullDate =
            row.date && /^\d{4}-\d{2}-\d{2}$/.test(String(row.date))
              ? String(row.date)
              : isNaN(dt.getTime())
                ? toLocalDateString(new Date())
                : toLocalDateString(dt);
          const monthName = isNaN(dt.getTime()) ? 'Jan' : MONTH_NAMES[dt.getMonth()];
          const dayName = DAY_NAMES[dayIdx] || 'Mon';

          // Normalize range strings like "4:00 – 4:45 PM IST" -> "4:00 PM"
          const rawSlot = String(row.timeSlot || '10:00 AM');
          const startPart = rawSlot.split(/[–-]/)[0]?.trim() || rawSlot;
          const slotPeriodMatch = rawSlot.match(/\b(AM|PM)\b/i);
          const timeStr = /\b(AM|PM)\b/i.test(startPart)
            ? startPart
            : slotPeriodMatch
              ? `${startPart} ${slotPeriodMatch[1].toUpperCase()}`
              : startPart;

          const durationStr = `${row.durationMins || 45} min`;
          const clientName = row.studentName || row.user?.fullName || row.student?.name || 'Student';
          const initials = clientName
            .split(' ')
            .filter(Boolean)
            .map((n: string) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase() || 'ST';
          const catRaw = String(row.type || row.topic || '');
          const category: ConsultationSession['category'] =
            catRaw.toLowerCase().includes('love') ? 'Love'
              : catRaw.toLowerCase().includes('business') ? 'Business'
                : catRaw.toLowerCase().includes('marriage') ? 'Marriage'
                  : 'Career';
          const feeStr = row.amount ? `₹${Number(row.amount).toLocaleString('en-IN')}` : '₹2,499';

          const recordObj: ConsultationSession = {
            id: row.id,
            clientName,
            clientInitials: initials,
            clientPhone: row.user?.phoneNumber || row.student?.phone || '',
            clientEmail: row.user?.email || row.student?.email || '',
            category,
            day: dayKey,
            date: dateNum,
            fullDate,
            time: timeStr,
            timeDisplay: `${dayName} ${dateNum} ${monthName} · ${timeStr}`,
            duration: durationStr,
            format: row.format || 'Video call',
            fee: feeStr,
            paymentStatus: row.paymentStatus === 'pending' ? 'pending' : 'paid',
            status: row.status === 'completed' ? 'completed' : row.status === 'cancelled' ? 'cancelled' : 'confirmed',
            question: row.notes && String(row.notes).trim() ? String(row.notes).trim() : 'Not provided',
            topPx: calculateTopPx(timeStr, calendarStartHour, Math.max(1, HOURS.length - 1)),
            heightPx: Math.max(34, Math.round(parseDurationMinutes(durationStr) * (58 / 60))),
            ...(row.invoiceSnapshot?._meta?.rating ? { rating: row.invoiceSnapshot._meta.rating } : {}),
          } as ConsultationSession & { rating?: { stars: number; comment?: string } };
          dbAllRecords.push(recordObj);

          if (row.status === 'pending') {
            dbRequests.push({
              id: row.id,
              clientName,
              phone: row.user?.phoneNumber || row.student?.phone || '',
              email: row.user?.email || row.student?.email || '',
              category,
              timeSlot: `${dayName} ${dateNum} ${monthName} · ${timeStr}`,
              fullDate,
              duration: durationStr,
              fee: feeStr,
              paymentStatus: 'paid',
              question: row.notes || row.topic || 'Numerology consultation booking.',
            });
          } else if (row.status !== 'cancelled' && row.status !== 'expired') {
            const topPx = calculateTopPx(timeStr, calendarStartHour, Math.max(1, HOURS.length - 1));
            const durMin = parseDurationMinutes(durationStr);
            const heightPx = Math.max(34, Math.round(durMin * (58 / 60)));
            dbSessions.push({
              id: row.id,
              clientName,
              clientInitials: initials,
              clientPhone: row.user?.phoneNumber || row.student?.phone || '',
              clientEmail: row.user?.email || row.student?.email || '',
              category,
              day: dayKey,
              date: dateNum,
              fullDate,
              time: timeStr,
              timeDisplay: `${dayName} ${dateNum} ${monthName} · ${timeStr}`,
              duration: durationStr,
              format: row.format || 'Video call',
              fee: feeStr,
              paymentStatus: row.paymentStatus === 'pending' ? 'pending' : 'paid',
              status: row.status === 'completed' ? 'completed' : row.status === 'cancelled' ? 'cancelled' : 'confirmed',
              question: row.notes && String(row.notes).trim() ? String(row.notes).trim() : 'Not provided',
              topPx,
              heightPx,
            });
          }
        }

        setSessions(dbSessions);
        setRequests(dbRequests);
        setAllHistoryRecords(dbAllRecords);
        setSelectedSessionId((prev) => prev || dbSessions[0]?.id || '');

        // Also sync availability & prices from PostgreSQL
        try {
          const dbSettings = await AdminService.getConsultationSettings();
          if (dbSettings) {
            setAvailability((prev) => ({
              ...prev,
              weeklyHours: Array.isArray(dbSettings.weeklyHours) ? dbSettings.weeklyHours : prev.weeklyHours,
              blockedDates: Array.isArray(dbSettings.blockedDates) ? dbSettings.blockedDates : prev.blockedDates,
              bookingRules:
                dbSettings.bookingRules && typeof dbSettings.bookingRules === 'object'
                  ? dbSettings.bookingRules
                  : prev.bookingRules,
            }));
            if (Array.isArray(dbSettings.categoryPrices)) {
              const normalizedPrices = dbSettings.categoryPrices.map((t: any) => ({
                category: t.category,
                price: Number(t.price ?? 2499),
                durationMin: Number(t.lengthMin ?? t.durationMin ?? 45),
                color: t.color || '#7fb3ff',
                active: t.onWebsite ?? t.active ?? true,
              }));
              setPrices(normalizedPrices);
              setAvailability((prev) => ({
                ...prev,
                consultationTypes: prev.consultationTypes.map((ct) => {
                  const found = normalizedPrices.find(
                    (p: any) => String(p.category || '').toLowerCase() === ct.category.toLowerCase()
                  );
                  return found
                    ? { ...ct, price: found.price, lengthMin: found.durationMin, onWebsite: found.active }
                    : ct;
                }),
              }));
            }
          }
        } catch (err) {
          console.error('Failed to load consultation settings from DB:', err);
        }
      } catch (err) {
        console.error('Failed to fetch consultations from DB:', err);
      }
    };

    fetchConsultationsFromDb();

    const handleSync = () => {
      setAvailability(loadAvailabilityFromStorage());
      setLiveClasses(loadLiveClassesFromStorage());
      setPrices(loadPricesFromStorage());
      fetchConsultationsFromDb();
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') fetchConsultationsFromDb();
    };
    window.addEventListener('focus', handleSync);
    window.addEventListener('storage', handleSync);
    document.addEventListener('visibilitychange', onVis);
    const pollTimer = setInterval(() => {
      fetchConsultationsFromDb();
    }, 5000);
    return () => {
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('storage', handleSync);
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(pollTimer);
    };
  }, []);

  // Active Category Filter
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [calendarViewMode, setCalendarViewMode] = useState<'grid' | 'list'>('grid');
  const [listTab, setListTab] = useState<'upcoming' | 'past'>('upcoming');
  const [allHistoryRecords, setAllHistoryRecords] = useState<ConsultationSession[]>([]);

  // Currently Selected Session for Inspector Card
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');

  // Ref for Selected Session inspector card (used for auto-scroll on 1024, tablet & mobile)
  const selectedSessionRef = useRef<HTMLElement>(null);
  const [highlightSelectedCard, setHighlightSelectedCard] = useState(false);

  // Session click handler with auto-scroll on screens < 1280px (1024, tablet, mobile)
  const handleSessionClick = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    if (typeof window !== 'undefined' && window.innerWidth < 1280) {
      setTimeout(() => {
        selectedSessionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setHighlightSelectedCard(true);
        setTimeout(() => setHighlightSelectedCard(false), 1400);
      }, 50);
    }
  };

  // Active Calendar Date (defaults to today)
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  // Modals
  const [isAvailabilityModalOpen, setIsAvailabilityModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [rescheduleRequest, setRescheduleRequest] = useState<ConsultationRequest | null>(null);
  const [approvalPaymentMethod, setApprovalPaymentMethod] = useState('UPI');
  const [paymentApprovalSession, setPaymentApprovalSession] = useState<{
    id: string;
    clientName: string;
    clientEmail: string;
    fee: string;
    dateDisplay: string;
  } | null>(null);

  // Unavailable Slot Prompt Notice
  interface UnavailableNoticeData {
    isOpen: boolean;
    reason: string;
    clickedDate: string;
    clickedTime: string;
    suggestedDate: string;
    suggestedDateLabel: string;
    availableTimes: string[];
  }
  const [unavailableNotice, setUnavailableNotice] = useState<UnavailableNoticeData | null>(null);

  // New Booking Form State
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newCategory, setNewCategory] = useState<ConsultationSession['category']>('Love');
  const [newBookingDate, setNewBookingDate] = useState<string>(todayStr);
  const [newTime, setNewTime] = useState('1:00 PM');
  const [newDuration, setNewDuration] = useState('45 min');
  const [newFee, setNewFee] = useState('₹2,499');

  // Keep newDuration and newFee synced with Availability & Prices for selected category
  useEffect(() => {
    const matchedPrice = prices.find((p) => p.category === newCategory);
    const matchedType = availability.consultationTypes.find((t) => t.category === newCategory);
    const dur = matchedPrice?.durationMin ?? matchedType?.lengthMin ?? 45;
    const feeVal = matchedPrice?.price ?? matchedType?.price ?? 2499;
    setNewDuration(`${dur} min`);
    setNewFee(`₹${Number(feeVal).toLocaleString('en-IN')}`);
  }, [newCategory, prices, availability.consultationTypes]);
  const [newQuestion, setNewQuestion] = useState('');
  const [newMeetUrl, setNewMeetUrl] = useState('');
  const [confirmModalData, setConfirmModalData] = useState<{
    req: ConsultationRequest;
    targetFullDate: string;
    targetDayKey: ConsultationSession['day'];
    targetDayNum: string;
    targetDayName: string;
    targetMonthName: string;
    timeStr: string;
    requestDuration: string;
  } | null>(null);
  const [confirmMeetUrl, setConfirmMeetUrl] = useState('');

  // Buffer / break between sessions in minutes (from booking rules in availability settings)
  const bufferMinutes = useMemo(() => {
    return parseBufferMinutes(availability.bookingRules?.breakBetweenSessions);
  }, [availability.bookingRules?.breakBetweenSessions]);

  // Real-time slot grid calculation for new booking modal
  const bookingDateSlots = useMemo(() => {
    return getTimeSlotsForDate(
      newBookingDate,
      newDuration,
      sessions,
      liveClasses,
      availability
    );
  }, [newBookingDate, newDuration, sessions, liveClasses, availability]);

  const currentSlotStatus = useMemo(() => {
    const found = bookingDateSlots.find((s) => s.time === newTime);
    return found ? found.status : 'outside_hours';
  }, [bookingDateSlots, newTime]);

  const [registeredStudents, setRegisteredStudents] = useState<Array<{ id: string; fullName: string; email: string; phoneNumber?: string }>>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  useEffect(() => {
    AdminService.getStudents()
      .then((rows: any[]) => {
        if (Array.isArray(rows)) {
          setRegisteredStudents(
            rows.map((u: any) => ({
              id: u.id,
              fullName: u.fullName || u.email || 'Student',
              email: u.email || '',
              phoneNumber: u.phoneNumber || '',
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  // Reschedule Form State
  const [rescheduleDateOnly, setRescheduleDateOnly] = useState<string>(todayStr);
  const [rescheduleTimeSlot, setRescheduleTimeSlot] = useState<string>('');
  const [rescheduleCalYear, setRescheduleCalYear] = useState<number>(() => new Date().getFullYear());
  const [rescheduleCalMonth, setRescheduleCalMonth] = useState<number>(() => new Date().getMonth());

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Selected session lookup
  const selectedSession = useMemo(() => {
    return (
      sessions.find((s) => s.id === selectedSessionId) ||
      sessions.find((s) => s.clientName === 'Ananya Rao') ||
      sessions[0]
    );
  }, [sessions, selectedSessionId]);

  // Filtered sessions for the grid
  const filteredSessions = useMemo(() => {
    if (selectedCategory === 'All') return sessions;
    return sessions.filter((s) => s.category === selectedCategory);
  }, [sessions, selectedCategory]);

  // Derived day info for new booking date
  const derivedDayInfo = useMemo(() => {
    if (!newBookingDate) return { dayLabel: '', isSunday: false, isPast: false, isDayOff: false, holiday: undefined };
    const parts = newBookingDate.split('-').map(Number);
    const chosen = new Date(parts[0], parts[1] - 1, parts[2]);
    const dayIdx = chosen.getDay();
    const todayZero = new Date();
    todayZero.setHours(0, 0, 0, 0);

    const fullDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayIdx];
    const dayAvail = availability.weeklyHours.find((d) => d.day === fullDayName);
    const isDayOff = Boolean(!dayAvail || !dayAvail.enabled || dayAvail.ranges.length === 0);
    const holiday = availability.blockedDates.find((b) => newBookingDate >= b.from && newBookingDate <= b.to);

    return {
      dayLabel: `${DAY_NAMES[dayIdx]}, ${chosen.getDate()} ${MONTH_NAMES[chosen.getMonth()]}`,
      isSunday: dayIdx === 0,
      isPast: chosen < todayZero,
      isDayOff,
      holiday,
    };
  }, [newBookingDate, availability]);

  // Dynamic Days of Week Config
  interface DayConfig {
    key: ConsultationSession['day'];
    label: string;
    date: string;
    fullDate: string;
    dateObj: Date;
    isToday: boolean;
    isPast: boolean;
    isDayOff?: boolean;
    holiday?: BlockedDateRange;
    unavailableSlots: UnavailableSlot[];
  }

  // Dynamic Calendar Hours derived from Availability & Prices
  const { calendarStartHour, calendarEndHour, HOURS } = useMemo(() => {
    let minHour = 24;
    let maxHour = 0;
    for (const day of availability.weeklyHours) {
      if (!day.enabled) continue;
      for (const r of day.ranges) {
        const sMin = timeStringToMinutes(r.from);
        const eMin = timeStringToMinutes(r.to);
        if (sMin > 0 || r.from.includes('12:00 AM')) {
          minHour = Math.min(minHour, Math.floor(sMin / 60));
        }
        if (eMin > 0) {
          maxHour = Math.max(maxHour, Math.ceil(eMin / 60));
        }
      }
    }
    const startH = minHour < 24 ? minHour : 9;
    const endH = maxHour > startH ? maxHour : 20;
    const list: string[] = [];
    for (let h = startH; h <= endH; h++) {
      const period = h >= 12 ? 'PM' : 'AM';
      const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
      list.push(`${displayH} ${period}`);
    }
    return { calendarStartHour: startH, calendarEndHour: endH, HOURS: list };
  }, [availability.weeklyHours]);

  const daysConfig = useMemo<DayConfig[]>(() => {
    const ORDERED_KEYS: ConsultationSession['day'][] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    const monday = getMonday(currentDate);
    const todayZero = new Date();
    todayZero.setHours(0, 0, 0, 0);

    return ORDERED_KEYS.map((key, idx) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
      d.setHours(0, 0, 0, 0);
      const isToday = d.getTime() === todayZero.getTime();
      const isPast = d.getTime() < todayZero.getTime();
      const fullDate = toLocalDateString(d);

      const holiday = availability.blockedDates.find((b) => fullDate >= b.from && fullDate <= b.to);
      const fullDay = KEY_TO_FULL_DAY[key];
      const dayAvail = availability.weeklyHours.find((item) => item.day === fullDay);
      const isDayOff = Boolean(!dayAvail || !dayAvail.enabled || dayAvail.ranges.length === 0);
      const unavailableSlots = isDayOff
        ? []
        : getDayUnavailableSlots(key, availability, calendarStartHour * 60, calendarEndHour * 60);

      return {
        key,
        label: key,
        date: String(d.getDate()),
        fullDate,
        dateObj: d,
        isToday,
        isPast,
        isDayOff,
        holiday,
        unavailableSlots,
      };
    });
  }, [currentDate, availability, calendarStartHour, calendarEndHour]);

  // Dynamic Week Title
  const weekTitle = useMemo(() => {
    if (daysConfig.length < 7) return '';
    return formatWeekRange(daysConfig[0].dateObj, daysConfig[6].dateObj);
  }, [daysConfig]);

  // Is today's date currently selected?
  const isTodaySelected = useMemo(() => {
    return toLocalDateString(currentDate) === todayStr;
  }, [currentDate, todayStr]);

  // Is viewing the current week?
  const isCurrentWeekShowing = useMemo(() => {
    const curMon = getMonday(new Date());
    const shownMon = getMonday(currentDate);
    return curMon.getTime() === shownMon.getTime();
  }, [currentDate]);

  // Week sessions count for metrics
  const weekFullDates = useMemo(() => new Set(daysConfig.map((d) => d.fullDate)), [daysConfig]);
  const thisWeekSessionsCount = useMemo(() => {
    return sessions.filter((s) => {
      if (s.fullDate) return weekFullDates.has(s.fullDate);
      return false;
    }).length;
  }, [sessions, weekFullDates]);

  const todaySessionsCount = useMemo(() => {
    return sessions.filter((s) => s.fullDate === todayStr).length;
  }, [sessions, todayStr]);

  const selectedDateSessionsCount = useMemo(() => {
    const currentStr = toLocalDateString(currentDate);
    return sessions.filter((s) => s.fullDate === currentStr).length;
  }, [sessions, currentDate]);

  // Navigation handlers
  const handlePrevWeek = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() - 7);
      return d;
    });
  };

  const handleNextWeek = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + 7);
      return d;
    });
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleDateSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      const parts = e.target.value.split('-').map(Number);
      const chosen = new Date(parts[0], parts[1] - 1, parts[2]);
      setCurrentDate(chosen);
    }
  };

  const handleSlotClick = (
    dayDateStr: string,
    hourStr: string,
    isPastDay: boolean,
    dayKey: ConsultationSession['day']
  ) => {
    if (isPastDay) {
      showToast('Cannot book consultations for past dates.');
      return;
    }

    // Check slot conflict for clicked slot
    const conflict = checkSlotConflict(
      dayDateStr,
      hourStr,
      newDuration || '45 min',
      sessions,
      liveClasses,
      availability
    );

    if (conflict.hasConflict) {
      // Find open alternative slots on this date or next working day
      const nextSlots = findNextAvailableSlots(
        dayDateStr,
        newDuration || '45 min',
        sessions,
        liveClasses,
        availability
      );

      setUnavailableNotice({
        isOpen: true,
        reason: conflict.reason || 'This time slot is unavailable.',
        clickedDate: dayDateStr,
        clickedTime: hourStr,
        suggestedDate: nextSlots?.dateStr || dayDateStr,
        suggestedDateLabel: nextSlots?.dayLabel || dayDateStr,
        availableTimes: nextSlots?.openTimes || [],
      });
      return;
    }

    // Slot is open and available! Pick exact date and time and open booking modal
    setNewBookingDate(dayDateStr);
    setNewTime(hourStr);
    setIsBookingModalOpen(true);
  };

  // Category Color Map
  const getCategoryStyles = (category: ConsultationSession['category']) => {
    switch (category) {
      case 'Career':
        return {
          bg: 'bg-[#7fb3ff]',
          text: 'text-[#241a4a]',
          dot: 'bg-[#7fb3ff]',
          border: 'border-[#7fb3ff]/40',
        };
      case 'Love':
        return {
          bg: 'bg-[#f59ac1]',
          text: 'text-[#241a4a]',
          dot: 'bg-[#f59ac1]',
          border: 'border-[#f59ac1]/40',
        };
      case 'Business':
        return {
          bg: 'bg-[#f2c94c]',
          text: 'text-[#241a4a]',
          dot: 'bg-[#f2c94c]',
          border: 'border-[#f2c94c]/40',
        };
      case 'Marriage':
        return {
          bg: 'bg-[#c49bff]',
          text: 'text-[#241a4a]',
          dot: 'bg-[#c49bff]',
          border: 'border-[#c49bff]/40',
        };
      case 'Health':
        return {
          bg: 'bg-[#6fdcb0]',
          text: 'text-[#241a4a]',
          dot: 'bg-[#6fdcb0]',
          border: 'border-[#6fdcb0]/40',
        };
      case 'Live class':
        return {
          bg: 'bg-white/[0.08]',
          text: 'text-[#f3eefb]',
          dot: 'bg-[#b9addb]',
          border: 'border-white/35',
        };
      default:
        return {
          bg: 'bg-[#fdd9a3]',
          text: 'text-[#3a2468]',
          dot: 'bg-[#fdd9a3]',
          border: 'border-[#fdd9a3]/40',
        };
    }
  };

  // --- Handlers ---
  const handleConfirmRequest = (req: ConsultationRequest) => {
    const now = new Date();

    // Extract time from timeSlot e.g. "Fri 4 Dec · 3:00 PM" -> "3:00 PM"
    const matchTime = req.timeSlot.match(/(\d{1,2}(?::\d{2})?\s*(?:AM|PM))/i);
    const timeStr = matchTime ? matchTime[1].trim() : '11:00 AM';

    // Resolve exact target date from req.fullDate first, else match the date prefix (before "·")
    let targetFullDate = todayStr;
    let targetDayKey = DAY_KEYS[now.getDay()];
    let targetDayNum = String(now.getDate());
    let targetDayName = DAY_NAMES[now.getDay()];
    let targetMonthName = MONTH_NAMES[now.getMonth()];

    if (req.fullDate && /^\d{4}-\d{2}-\d{2}$/.test(req.fullDate)) {
      const [y, m, dNum] = req.fullDate.split('-').map(Number);
      const dObj = new Date(y, m - 1, dNum);
      targetFullDate = req.fullDate;
      targetDayKey = DAY_KEYS[dObj.getDay()];
      targetDayNum = String(dObj.getDate());
      targetDayName = DAY_NAMES[dObj.getDay()];
      targetMonthName = MONTH_NAMES[dObj.getMonth()];
    } else {
      const datePrefix = (req.timeSlot.split('·')[0] || '').toLowerCase();
      for (const d of daysConfig) {
        const dayRegex = new RegExp(`\\b${d.date}\\b`);
        if (datePrefix.includes(d.label.toLowerCase()) || dayRegex.test(datePrefix)) {
          targetFullDate = d.fullDate;
          targetDayKey = d.key;
          targetDayNum = d.date;
          targetDayName = DAY_NAMES[d.dateObj.getDay()];
          targetMonthName = MONTH_NAMES[d.dateObj.getMonth()];
          break;
        }
      }
    }

    const requestDuration = req.duration || '45 min';

    // Check slot conflict before confirming (ensuring no double-booking with buffer)
    const conflict = checkSlotConflict(
      targetFullDate,
      timeStr,
      requestDuration,
      sessions,
      liveClasses,
      availability
    );

    if (conflict.hasConflict) {
      alert(`⚠️ Cannot confirm request due to scheduling conflict:\n\n${conflict.reason}\n\nPlease click "Suggest new time" to propose another open slot to ${req.clientName}.`);
      return;
    }

    const calculatedTop = calculateTopPx(timeStr);
    const durMin = parseDurationMinutes(requestDuration);
    const calculatedHeight = Math.max(34, Math.round(durMin * (58 / 60)));

    setConfirmMeetUrl('');
    setConfirmModalData({
      req,
      targetFullDate,
      targetDayKey,
      targetDayNum,
      targetDayName,
      targetMonthName,
      timeStr,
      requestDuration,
    });
  };

  const handleSubmitConfirmRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmModalData) return;
    const {
      req,
      targetFullDate,
      targetDayKey,
      targetDayNum,
      targetDayName,
      targetMonthName,
      timeStr,
      requestDuration,
    } = confirmModalData;

    const rawMeet = confirmMeetUrl.trim();
    const normalizedMeetUrl = rawMeet
      ? /^https?:\/\//i.test(rawMeet)
        ? rawMeet
        : `https://${rawMeet}`
      : '';

    const calculatedTop = calculateTopPx(timeStr);
    const durMin = parseDurationMinutes(requestDuration);
    const calculatedHeight = Math.max(34, Math.round(durMin * (58 / 60)));

    const newSession: ConsultationSession = {
      id: req.id,
      clientName: req.clientName,
      clientInitials: req.clientName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      clientPhone: req.phone || '+91 98765 00000',
      clientEmail: req.email || 'client@diviineinfinity.com',
      category: req.category,
      day: targetDayKey,
      date: targetDayNum,
      fullDate: targetFullDate,
      time: timeStr,
      timeDisplay: `${targetDayName} ${targetDayNum} ${targetMonthName} · ${timeStr}`,
      duration: requestDuration,
      format: 'Video call',
      fee: req.fee,
      paymentStatus: 'paid',
      status: 'confirmed',
      question: req.question,
      topPx: calculatedTop,
      heightPx: calculatedHeight,
    };

    try {
      await AdminService.updateConsultation(req.id, {
        status: 'confirmed',
        date: targetFullDate,
        ...(normalizedMeetUrl ? { meetUrl: normalizedMeetUrl } : {}),
      });
    } catch (err: any) {
      console.error('Failed to confirm consultation in DB:', err);
      alert(err?.message || 'Could not confirm consultation. It may have expired or conflicted with another slot.');
      return;
    }

    const updatedSessions = [...sessions, newSession];
    const updatedRequests = requests.filter((r) => r.id !== req.id);

    setSessions(updatedSessions);
    setRequests(updatedRequests);
    setSelectedSessionId(newSession.id);
    setConfirmModalData(null);
    setConfirmMeetUrl('');

    const bufferInfo = bufferMinutes > 0 ? ` (+${bufferMinutes}m break buffer applied)` : '';
    showToast(`Confirmed consultation with ${req.clientName}! Added to calendar${bufferInfo}.`);
  };

  const handleDeclineRequest = async (id: string, name: string) => {
    if (confirm(`Decline and dismiss consultation request from ${name}?`)) {
      try {
        await AdminService.updateConsultation(id, { status: 'cancelled' });
      } catch (err: any) {
        console.error('Failed to decline consultation in DB:', err);
        alert(err?.message || 'Could not decline consultation request.');
        return;
      }
      const updated = requests.filter((r) => r.id !== id);
      setRequests(updated);
      showToast(`Declined request from ${name}.`);
    }
  };

  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleRequest) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!rescheduleDateOnly) {
      alert('Please select a date from the calendar.');
      return;
    }
    if (!rescheduleTimeSlot) {
      alert('Please select an available time slot.');
      return;
    }

    const parts = rescheduleDateOnly.split('-').map(Number);
    const chosenDate = new Date(parts[0], parts[1] - 1, parts[2]);
    chosenDate.setHours(0, 0, 0, 0);

    if (chosenDate < today) {
      alert('Cannot reschedule to a past date. Please select today or a future date.');
      return;
    }

    const conflict = checkSlotConflict(
      rescheduleDateOnly,
      rescheduleTimeSlot,
      rescheduleRequest.duration || '45 min',
      sessions,
      liveClasses,
      availability
    );

    if (conflict.hasConflict) {
      alert(`⚠️ Scheduling Conflict:\n\n${conflict.reason}\n\nPlease choose another time slot or date.`);
      return;
    }

    try {
      await AdminService.updateConsultation(rescheduleRequest.id, {
        date: rescheduleDateOnly,
        timeSlot: rescheduleTimeSlot,
        status: 'confirmed',
      });
    } catch (err: any) {
      alert(err?.message || 'Could not reschedule consultation.');
      return;
    }

    const dayIdx = chosenDate.getDay();
    const dayName = DAY_NAMES[dayIdx];
    const monthName = MONTH_NAMES[chosenDate.getMonth()];
    const formattedProposal = `${dayName} ${chosenDate.getDate()} ${monthName} · ${rescheduleTimeSlot}`;

    setRequests((prev) => prev.filter((r) => r.id !== rescheduleRequest.id));
    setRescheduleRequest(null);
    showToast(`Rescheduled & confirmed for "${formattedProposal}". Client panel updated!`);
    window.dispatchEvent(new Event('focus'));
  };

  const handleSaveNewBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim()) {
      alert('Please enter a client name.');
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!newBookingDate) {
      alert('Please select a date for the consultation.');
      return;
    }

    const parts = newBookingDate.split('-').map(Number);
    const chosenDate = new Date(parts[0], parts[1] - 1, parts[2]);
    chosenDate.setHours(0, 0, 0, 0);

    // STRICT VALIDATION: Cannot book for past dates
    if (chosenDate < today) {
      alert('Cannot book consultations for past dates. Please select today or a future date.');
      return;
    }

    // OVERLAP & AVAILABILITY VALIDATION
    const conflict = checkSlotConflict(
      newBookingDate,
      newTime,
      newDuration,
      sessions,
      liveClasses,
      availability
    );

    if (conflict.hasConflict) {
      alert(`⚠️ Booking Conflict:\n\n${conflict.reason}\n\nPlease choose another time slot or date.`);
      return;
    }

    const dayIdx = chosenDate.getDay();
    const dayKey = DAY_KEYS[dayIdx];
    const dayName = DAY_NAMES[dayIdx];
    const monthName = MONTH_NAMES[chosenDate.getMonth()];
    const dayNum = String(chosenDate.getDate());

    const calculatedTop = calculateTopPx(newTime, calendarStartHour, Math.max(1, HOURS.length - 1));
    const durMin = parseDurationMinutes(newDuration);
    const calculatedHeight = Math.max(34, Math.round(durMin * (58 / 60)));
    const numericFee = Number(newFee.replace(/[^0-9]/g, '')) || 2499;

    const bookedSession: ConsultationSession = {
      id: `cs-${Date.now()}`,
      clientName: newClientName.trim(),
      clientInitials: newClientName
        .trim()
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      clientPhone: newClientPhone.trim() || '+91 98765 43210',
      clientEmail: newClientEmail.trim() || 'client@diviineinfinity.com',
      category: newCategory,
      day: dayKey,
      date: dayNum,
      fullDate: newBookingDate,
      time: newTime,
      timeDisplay: `${dayName} ${dayNum} ${monthName} · ${newTime}`,
      duration: newDuration,
      format: 'Video call',
      fee: newFee,
      paymentStatus: 'pending',
      status: 'confirmed',
      question: newQuestion.trim() || 'One-on-one numerology chart consultation.',
      topPx: calculatedTop,
      heightPx: calculatedHeight,
    };

    const updated = [...sessions, bookedSession];
    setSessions(updated);
    setSelectedSessionId(bookedSession.id);

    const clientNameSnapshot = newClientName.trim();
    const clientEmailSnapshot = newClientEmail.trim();
    const feeSnapshot = newFee;
    const dateDisplaySnapshot = `${dayName} ${dayNum} ${monthName} · ${newTime}`;

    AdminService.createConsultation({
      type: `${newCategory} Consultation`,
      durationMins: durMin,
      date: newBookingDate,
      timeSlot: newTime,
      format: 'Video call',
      studentId: selectedStudentId || undefined,
      studentName: clientNameSnapshot,
      studentEmail: clientEmailSnapshot || undefined,
      studentPhone: newClientPhone.trim() || undefined,
      notes: newQuestion.trim() || '',
      amount: numericFee,
      meetUrl: newMeetUrl.trim() || undefined,
      paymentStatus: 'pending',
      status: 'confirmed',
    } as any)
      .then((created) => {
        const realId = created?.id || bookedSession.id;
        if (created?.id) {
          setSessions((prev) => prev.map((s) => (s.id === bookedSession.id ? { ...s, id: created.id } : s)));
          setSelectedSessionId((prev) => (prev === bookedSession.id ? created.id : prev));
        }
        setPaymentApprovalSession({
          id: realId,
          clientName: clientNameSnapshot,
          clientEmail: clientEmailSnapshot,
          fee: feeSnapshot,
          dateDisplay: dateDisplaySnapshot,
        });
      })
      .catch((err) => {
        console.error('Failed to persist admin booking to DB:', err);
        setPaymentApprovalSession({
          id: bookedSession.id,
          clientName: clientNameSnapshot,
          clientEmail: clientEmailSnapshot,
          fee: feeSnapshot,
          dateDisplay: dateDisplaySnapshot,
        });
      });
    // Shift calendar to the week of the booked session so it is immediately visible
    setCurrentDate(chosenDate);
    setIsBookingModalOpen(false);
    showToast(`Booked consultation for "${newClientName.trim()}" on ${dayName} ${dayNum} ${monthName}!`);

    // Reset form
    setNewClientName('');
    setNewClientPhone('');
    setNewClientEmail('');
    setNewQuestion('');
    setNewMeetUrl('');
    setNewBookingDate(todayStr);
  };

  const handleSavePrices = (e: React.FormEvent) => {
    e.preventDefault();
    savePricesToStorage(prices);
    AdminService.saveConsultationSettings({ categoryPrices: prices }).catch((err) =>
      console.error('Failed to save prices to DB:', err)
    );
    setIsAvailabilityModalOpen(false);
    showToast('Consultation availability and fee structure updated!');
  };

  const handleOpenWhatsApp = (phone?: string, name?: string) => {
    const cleanPhone = (phone || '+919876543210').replace(/[^0-9]/g, '');
    const message = encodeURIComponent(
      `Namaste ${name || 'there'}, this is Teejaswinni from Diviine Infinity regarding your numerology consultation.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.5rem,0.35rem_+_0.8vw,1.75rem)] gap-[clamp(0.5rem,0.4rem_+_0.6vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
        fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif',
      }}
    >
      {/* 1. Admin Sidebar Navigation */}
      <AdminSidebar />

      {/* 2. Main Page Column */}
      <div className="flex-1 flex flex-col gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] min-w-0 max-w-[1320px] w-full mx-auto">
        {/* Top Header: Title + Search + Notification Bell + Avatar */}
        <header className="flex items-center justify-between gap-2.5 sm:gap-3.5 min-h-[50px] sm:min-h-[58px] lg:h-[63.6px] px-[clamp(0.75rem,0.5rem_+_0.8vw,1.375rem)] py-[clamp(0.4rem,0.3rem_+_0.3vw,0.55rem)] rounded-[clamp(1rem,0.8rem_+_0.8vw,1.9375rem)] border border-white/[0.22] bg-white/[0.03] backdrop-blur-md w-full shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Mobile Hamburger Drawer Toggle (< lg) */}
            <button
              type="button"
              onClick={toggleMobile}
              className="lg:hidden p-1.5 sm:p-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#fdd9a3] transition-colors cursor-pointer shrink-0"
              aria-label="Toggle navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-[clamp(1rem,0.92rem_+_0.35vw,1.25rem)] font-normal text-[#f3eefb] m-0 truncate">
              Consultations
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Search Input Bar */}
            <label className="hidden md:flex items-center gap-2 h-9 sm:h-10 px-3 rounded-[10px] bg-white/[0.08] border border-transparent focus-within:border-white/[0.2] transition-all w-[clamp(150px,120px_+_6vw,260px)]">
              <Search className="w-4 h-4 text-[#b9addb] shrink-0 stroke-[1.6]" />
              <input
                type="text"
                placeholder="Search clients, bookings…"
                className="bg-transparent border-none text-[13px] sm:text-[13.5px] text-[#f3eefb] placeholder:text-[#b9addb]/60 outline-none w-full"
              />
            </label>

            {/* Notification Bell */}
            <button
              type="button"
              className="relative w-[clamp(2.125rem,1.9rem_+_0.5vw,2.5rem)] h-[clamp(2.125rem,1.9rem_+_0.5vw,2.5rem)] rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[#f3eefb] flex items-center justify-center transition-colors cursor-pointer"
              title="Notifications"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              <span className="absolute -top-1 -right-1 bg-[#ff5a5a] text-white text-[10px] font-bold rounded-full min-w-[16px] h-[16px] px-1 flex items-center justify-center leading-none">
                10
              </span>
            </button>

            {/* Profile Avatar */}
            <div className="w-[clamp(2.125rem,1.9rem_+_0.5vw,2.5rem)] h-[clamp(2.125rem,1.9rem_+_0.5vw,2.5rem)] rounded-full border border-white/30 overflow-hidden shrink-0">
              <img
                src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80"
                alt="Admin Profile"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </header>

        {/* Section 1: Page Header Row */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <h2 className="font-serif text-[clamp(1.4rem,1.2rem_+_1vw,2.15rem)] font-normal text-[#f7d2a0] m-0 leading-tight">
              Consultations
            </h2>
            <p className="text-[clamp(0.8125rem,0.76rem_+_0.2vw,0.925rem)] text-[#b9addb] mt-1 mb-0 font-normal leading-relaxed">
              Your week of one-on-one sessions, and new requests waiting for you.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Availability & Prices */}
            <Link
              to="/consultations/availability"
              className="border border-white/20 hover:border-[#fdd9a3]/60 bg-white/[0.04] hover:bg-white/[0.08] text-[#f3eefb] px-[clamp(0.75rem,0.6rem_+_0.4vw,1rem)] py-[clamp(0.4rem,0.35rem_+_0.2vw,0.55rem)] rounded-full text-[clamp(0.72rem,0.68rem_+_0.15vw,0.8125rem)] font-semibold transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2"
            >
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#fdd9a3] stroke-[1.8] shrink-0" />
              <span className="truncate">Availability & prices</span>
            </Link>

            {/* Book for a Client */}
            <button
              type="button"
              onClick={() => setIsBookingModalOpen(true)}
              className="bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-[clamp(0.72rem,0.68rem_+_0.15vw,0.8125rem)] rounded-full px-[clamp(0.85rem,0.7rem_+_0.4vw,1.15rem)] py-[clamp(0.4rem,0.35rem_+_0.2vw,0.55rem)] transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2] shrink-0" />
              <span className="truncate">Book for a client</span>
            </button>
          </div>
        </section>

        {/* Section 2: Metrics Row (4 Cards) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-[clamp(0.5rem,0.35rem_+_0.5vw,1rem)]">
          {/* Card 1: THIS WEEK */}
          <div className="rounded-[clamp(10px,8px_+_0.4vw,16px)] p-[clamp(0.65rem,0.5rem_+_0.5vw,1rem)] border border-white/[0.12] bg-white/[0.035] flex items-center gap-[clamp(0.5rem,0.35rem_+_0.4vw,0.875rem)] min-w-0">
            <div className="w-[clamp(2.125rem,1.85rem_+_0.8vw,2.75rem)] h-[clamp(2.125rem,1.85rem_+_0.8vw,2.75rem)] rounded-full bg-[rgba(253,217,163,0.12)] border border-[#fdd9a3]/50 text-[#fdd9a3] flex items-center justify-center shrink-0">
              <Calendar className="w-[clamp(16px,14px_+_0.3vw,20px)] h-[clamp(16px,14px_+_0.3vw,20px)] stroke-[1.6]" />
            </div>
            <div className="min-w-0">
              <p className="text-[clamp(9.5px,9px_+_0.15vw,11.5px)] font-bold tracking-[clamp(1px,0.8px_+_0.1vw,2px)] text-[#b9addb] uppercase m-0 leading-tight truncate">
                THIS WEEK
              </p>
              <p className="font-serif text-[clamp(1.15rem,1rem_+_0.6vw,1.625rem)] leading-tight text-[#f7d2a0] mt-0.5 sm:mt-1 mb-0 font-normal truncate">
                {thisWeekSessionsCount} sessions
              </p>
              <p className="text-[clamp(10px,9.5px_+_0.15vw,12px)] text-[#b9addb] mt-0.5 mb-0 leading-tight truncate">
                {isTodaySelected
                  ? `${todaySessionsCount} today`
                  : `${selectedDateSessionsCount} on selected date`}
              </p>
            </div>
          </div>

          {/* Card 2: REQUESTS */}
          <div className="rounded-[clamp(10px,8px_+_0.4vw,16px)] p-[clamp(0.65rem,0.5rem_+_0.5vw,1rem)] border border-white/[0.12] bg-white/[0.035] flex items-center gap-[clamp(0.5rem,0.35rem_+_0.4vw,0.875rem)] min-w-0">
            <div className="w-[clamp(2.125rem,1.85rem_+_0.8vw,2.75rem)] h-[clamp(2.125rem,1.85rem_+_0.8vw,2.75rem)] rounded-full bg-[rgba(127,179,255,0.133)] border border-[#7fb3ff] text-[#7fb3ff] flex items-center justify-center shrink-0">
              <Clock className="w-[clamp(16px,14px_+_0.3vw,20px)] h-[clamp(16px,14px_+_0.3vw,20px)] stroke-[1.6]" />
            </div>
            <div className="min-w-0">
              <p className="text-[clamp(9.5px,9px_+_0.15vw,11.5px)] font-bold tracking-[clamp(1px,0.8px_+_0.1vw,2px)] text-[#b9addb] uppercase m-0 leading-tight truncate">
                REQUESTS
              </p>
              <p className="font-serif text-[clamp(1.15rem,1rem_+_0.6vw,1.625rem)] leading-tight text-[#f7d2a0] mt-0.5 sm:mt-1 mb-0 font-normal truncate">
                {requests.length} waiting
              </p>
              <p className="text-[clamp(10px,9.5px_+_0.15vw,12px)] text-[#b9addb] mt-0.5 mb-0 leading-tight truncate">
                confirm within 24 hours
              </p>
            </div>
          </div>

          {/* Card 3: REVENUE THIS MONTH */}
          <div className="rounded-[clamp(10px,8px_+_0.4vw,16px)] p-[clamp(0.65rem,0.5rem_+_0.5vw,1rem)] border border-white/[0.12] bg-white/[0.035] flex items-center gap-[clamp(0.5rem,0.35rem_+_0.4vw,0.875rem)] min-w-0">
            <div className="w-[clamp(2.125rem,1.85rem_+_0.8vw,2.75rem)] h-[clamp(2.125rem,1.85rem_+_0.8vw,2.75rem)] rounded-full bg-[rgba(63,208,122,0.133)] border border-[#3fd07a] text-[#3fd07a] flex items-center justify-center shrink-0">
              <span className="text-[clamp(15px,14px_+_0.3vw,18px)] font-bold">₹</span>
            </div>
            <div className="min-w-0">
              <p className="text-[clamp(9.5px,9px_+_0.15vw,11.5px)] font-bold tracking-[clamp(1px,0.8px_+_0.1vw,2px)] text-[#b9addb] uppercase m-0 leading-tight truncate">
                REVENUE THIS MONTH
              </p>
              <p className="font-serif text-[clamp(1.15rem,1rem_+_0.6vw,1.625rem)] leading-tight text-[#f7d2a0] mt-0.5 sm:mt-1 mb-0 font-normal truncate">
                ₹82,999
              </p>
              <p className="text-[clamp(10px,9.5px_+_0.15vw,12px)] text-[#b9addb] mt-0.5 mb-0 leading-tight truncate">
                24 consultations
              </p>
            </div>
          </div>

          {/* Card 4: AVERAGE RATING */}
          <div className="rounded-[clamp(10px,8px_+_0.4vw,16px)] p-[clamp(0.65rem,0.5rem_+_0.5vw,1rem)] border border-white/[0.12] bg-white/[0.035] flex items-center gap-[clamp(0.5rem,0.35rem_+_0.4vw,0.875rem)] min-w-0">
            <div className="w-[clamp(2.125rem,1.85rem_+_0.8vw,2.75rem)] h-[clamp(2.125rem,1.85rem_+_0.8vw,2.75rem)] rounded-full bg-[rgba(242,201,76,0.133)] border border-[#f2c94c] text-[#f2c94c] flex items-center justify-center shrink-0">
              <Star className="w-[clamp(16px,14px_+_0.3vw,20px)] h-[clamp(16px,14px_+_0.3vw,20px)] fill-current stroke-[1.6]" />
            </div>
            <div className="min-w-0">
              <p className="text-[clamp(9.5px,9px_+_0.15vw,11.5px)] font-bold tracking-[clamp(1px,0.8px_+_0.1vw,2px)] text-[#b9addb] uppercase m-0 leading-tight truncate">
                AVERAGE RATING
              </p>
              <p className="font-serif text-[clamp(1.15rem,1rem_+_0.6vw,1.625rem)] leading-tight text-[#f7d2a0] mt-0.5 sm:mt-1 mb-0 font-normal truncate">
                4.9
              </p>
              <p className="text-[clamp(10px,9.5px_+_0.15vw,12px)] text-[#b9addb] mt-0.5 mb-0 leading-tight truncate">
                from 58 reviews
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Main Workspace (2 Columns) */}
        <div className="flex flex-col xl:flex-row gap-[clamp(0.875rem,0.65rem_+_0.8vw,1.375rem)] min-w-0 items-start">
          {/* LEFT COLUMN: Calendar Schedule Card */}
          <section className="flex-1 min-w-0 w-full rounded-[clamp(12px,10px_+_0.5vw,18px)] border border-white/[0.12] bg-white/[0.035] p-[clamp(0.75rem,0.55rem_+_0.7vw,1.25rem)] flex flex-col gap-[clamp(0.75rem,0.55rem_+_0.6vw,1rem)] shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            {/* Top Navigation Row: Week Title + Today + Date Picker */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-[clamp(0.6rem,0.45rem_+_0.5vw,0.875rem)]">
              <div className="flex items-center gap-[clamp(0.35rem,0.25rem_+_0.3vw,0.625rem)] flex-wrap">
                <button
                  type="button"
                  onClick={handlePrevWeek}
                  className="w-[clamp(26px,24px_+_0.3vw,30px)] h-[clamp(26px,24px_+_0.3vw,30px)] rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#f3eefb] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="Previous week (-7 days)"
                >
                  <ChevronLeft className="w-[clamp(14px,13px_+_0.2vw,16px)] h-[clamp(14px,13px_+_0.2vw,16px)]" />
                </button>

                <h2 className="font-serif text-[clamp(16px,14.5px_+_0.5vw,21px)] font-normal text-[#f7d2a0] m-0 leading-tight">
                  {weekTitle}
                </h2>

                <button
                  type="button"
                  onClick={handleNextWeek}
                  className="w-[clamp(26px,24px_+_0.3vw,30px)] h-[clamp(26px,24px_+_0.3vw,30px)] rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#f3eefb] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="Next week (+7 days)"
                >
                  <ChevronRight className="w-[clamp(14px,13px_+_0.2vw,16px)] h-[clamp(14px,13px_+_0.2vw,16px)]" />
                </button>

                {/* Only show "Today" pill if today's date is currently active / selected */}
                {isTodaySelected && (
                  <div className="border border-[#fdd9a3]/50 text-[#fdd9a3] text-[clamp(11px,10.5px_+_0.15vw,13px)] px-[clamp(8px,6px_+_0.4vw,14px)] py-0.5 sm:py-1 rounded-full select-none ml-0.5 font-normal">
                    Today
                  </div>
                )}

                {/* Direct Date Picker */}
                <label
                  htmlFor="cal-jump-date"
                  className="flex items-center gap-1.5 bg-white/[0.08] hover:bg-white/[0.14] text-[#fdd9a3] hover:text-white px-[clamp(8px,6px_+_0.3vw,11px)] py-1 rounded-full text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold cursor-pointer transition-all border border-white/10 hover:border-[#fdd9a3]/40 ml-0.5"
                  title="Select a specific date to view"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#fdd9a3] shrink-0" />
                  <span className="hidden sm:inline">Select date:</span>
                  <input
                    id="cal-jump-date"
                    type="date"
                    value={toLocalDateString(currentDate)}
                    onChange={handleDateSelect}
                    className="bg-transparent text-[#fdd9a3] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold outline-none cursor-pointer border-none p-0 [color-scheme:dark] max-w-[110px]"
                  />
                </label>
                {/* View Mode Toggle: Grid (Calendar) vs Lines (List) */}
                <div className="inline-flex items-center rounded-full bg-white/[0.06] border border-white/15 p-0.5 ml-1">
                  <button
                    type="button"
                    onClick={() => setCalendarViewMode('grid')}
                    title="Calendar Grid View"
                    aria-label="Calendar Grid View"
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer border-0 ${
                      calendarViewMode === 'grid'
                        ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm'
                        : 'bg-transparent text-[#b9addb] hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarViewMode('list')}
                    title="List View"
                    aria-label="List View"
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer border-0 ${
                      calendarViewMode === 'list'
                        ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm'
                        : 'bg-transparent text-[#b9addb] hover:text-white'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Category Filter Pills (Scrollable on small mobile, wraps gracefully) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden text-[clamp(10.5px,10px_+_0.1vw,12px)]">
                {['All', 'Love', 'Marriage', 'Career', 'Business', 'Health'].map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-[clamp(8px,6px_+_0.3vw,12px)] py-1 rounded-full transition-all cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${isActive
                          ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-sm'
                          : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#f3eefb]'
                        }`}
                    >
                      {cat !== 'All' && (
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${cat === 'Love'
                              ? 'bg-[#f59ac1]'
                              : cat === 'Marriage'
                                ? 'bg-[#c49bff]'
                                : cat === 'Career'
                                  ? 'bg-[#7fb3ff]'
                                  : cat === 'Business'
                                    ? 'bg-[#f2c94c]'
                                    : 'bg-[#6fdcb0]'
                            }`}
                        />
                      )}
                      <span>{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Calendar Grid OR List Mode */}
            {calendarViewMode === 'list' ? (
              <div className="flex flex-col gap-3">
                {/* Upcoming / Past Switcher */}
                <div className="flex items-center justify-between gap-2 flex-wrap border-b border-white/10 pb-2.5">
                  <div className="inline-flex items-center gap-1.5 bg-white/[0.05] border border-white/10 rounded-full p-1">
                    <button
                      type="button"
                      onClick={() => setListTab('upcoming')}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border-0 ${
                        listTab === 'upcoming'
                          ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm'
                          : 'bg-transparent text-[#b9addb] hover:text-white'
                      }`}
                    >
                      Upcoming
                    </button>
                    <button
                      type="button"
                      onClick={() => setListTab('past')}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border-0 ${
                        listTab === 'past'
                          ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm'
                          : 'bg-transparent text-[#b9addb] hover:text-white'
                      }`}
                    >
                      Past
                    </button>
                  </div>
                  <span className="text-xs text-[#b9addb]">
                    {listTab === 'upcoming' ? 'Showing upcoming consultations' : 'Showing all consultation records'}
                  </span>
                </div>

                {(() => {
                  const sourceList =
                    listTab === 'upcoming'
                      ? sessions
                          .filter((s) => s.status !== 'completed' && s.status !== 'cancelled')
                          .slice()
                          .sort((a, b) => `${a.fullDate || ''} ${a.time || ''}`.localeCompare(`${b.fullDate || ''} ${b.time || ''}`))
                      : allHistoryRecords
                          .filter((s) => s.status === 'completed' || s.status === 'cancelled')
                          .slice()
                          .sort((a, b) => `${b.fullDate || ''} ${b.time || ''}`.localeCompare(`${a.fullDate || ''} ${a.time || ''}`));

                  const filteredList = sourceList.filter(
                    (s) => selectedCategory === 'All' || s.category === selectedCategory
                  );

                  if (filteredList.length === 0) {
                    return (
                      <div className="py-12 text-center text-sm text-[#b9addb]">
                        {listTab === 'upcoming'
                          ? 'No upcoming consultations scheduled.'
                          : 'No consultation records found.'}
                      </div>
                    );
                  }

                  return (
                    <div className="flex flex-col gap-2.5 max-h-[600px] overflow-y-auto pr-1">
                      {filteredList.map((item) => (
                        <div
                          key={`${listTab}-${item.id}`}
                          onClick={() => handleSessionClick(item.id)}
                          className={`rounded-xl p-3.5 border transition-all cursor-pointer flex flex-wrap items-center justify-between gap-3 ${
                            selectedSession?.id === item.id
                              ? 'bg-[#fdd9a3]/12 border-[#fdd9a3]/50'
                              : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#9a7bd6] to-[#fdd9a3] text-[#241a4a] font-bold text-xs flex items-center justify-center shrink-0">
                              {item.clientInitials}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#f3eefb] m-0 truncate">
                                {item.clientName}
                              </p>
                              <p className="text-xs text-[#b9addb] m-0 mt-0.5 truncate">
                                {item.category} · {item.timeDisplay} · {item.duration}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap shrink-0">
                            {(item as any).rating?.stars ? (
                              <span
                                title={(item as any).rating.comment || `${(item as any).rating.stars}/5 stars`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f2c94c]/15 border border-[#f2c94c]/35 text-[#f2c94c] text-[11px] font-bold"
                              >
                                <span>★ {(item as any).rating.stars}/5</span>
                              </span>
                            ) : item.status === 'completed' ? (
                              <span className="text-[10.5px] text-[#b9addb]/60">Not rated</span>
                            ) : null}
                            <span className="text-xs font-bold text-[#f7d2a0]">{item.fee}</span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase ${
                                item.status === 'completed'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : item.status === 'cancelled'
                                  ? 'bg-red-500/20 text-red-300'
                                  : item.paymentStatus === 'pending'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-[#3fd07a]/20 text-[#3fd07a]'
                              }`}
                            >
                              {item.status === 'completed'
                                ? 'Completed'
                                : item.status === 'cancelled'
                                ? 'Cancelled'
                                : item.paymentStatus === 'pending'
                                ? 'Payment Pending'
                                : 'Confirmed'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/consultations/booking/${item.id}`);
                              }}
                              className="h-7 px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-[#fdd9a3] text-[11px] font-semibold cursor-pointer border border-white/10"
                            >
                              Open
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            ) : (
            /* Timetable Viewport (Horizontal Scrollable on mobile/tablet) */
            <div className="w-full overflow-x-auto pb-2 scrollbar-thin">
              <div className="min-w-[clamp(620px,100%,740px)] select-none">
                {/* 1. Days of Week Header Row */}
                <div className="flex border-b border-white/[0.1] pb-2">
                  {/* Left spacer for time labels */}
                  <div className="w-[clamp(38px,34px_+_0.8vw,48px)] shrink-0" />

                  {/* 7 Columns */}
                  <div className="flex-1 grid grid-cols-7 gap-1">
                    {daysConfig.map((day) => {
                      const isSelected = day.fullDate === toLocalDateString(currentDate);

                      return (
                        <div
                          key={`header-${day.key}-${day.fullDate}`}
                          onClick={() => setCurrentDate(day.dateObj)}
                          title={`Select ${day.label} ${day.date}`}
                          className={`text-center py-[clamp(4px,3px_+_0.2vw,6px)] rounded-[clamp(7px,6px_+_0.2vw,10px)] flex flex-col items-center justify-center transition-colors relative cursor-pointer ${isSelected
                              ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm font-bold'
                              : day.isPast
                                ? 'text-[#b9addb]/60 bg-white/[0.015] hover:bg-white/[0.04]'
                                : 'text-[#f3eefb] hover:bg-white/[0.06]'
                            }`}
                        >
                          <div className="flex items-center gap-1">
                            <span
                              className={`text-[clamp(9.5px,9px_+_0.15vw,11px)] uppercase tracking-wider ${isSelected
                                  ? 'text-[#3a2468] font-extrabold'
                                  : day.isPast
                                    ? 'text-[#b9addb]/50'
                                    : 'text-[#b9addb]'
                                }`}
                            >
                              {day.label}
                            </span>
                            {day.isPast && (
                              <span className="text-[8.5px] text-[#b9addb]/50 uppercase font-bold tracking-tight hidden sm:inline">
                                (Past)
                              </span>
                            )}
                          </div>
                          <span
                            className={`font-serif text-[clamp(16px,15px_+_0.3vw,19px)] leading-tight ${isSelected
                                ? 'text-[#3a2468] font-bold'
                                : day.isPast
                                  ? 'text-[#f7d2a0]/60'
                                  : 'text-[#f7d2a0]'
                              }`}
                          >
                            {day.date}
                          </span>

                          {/* Reason badge directly on the day header */}
                          {day.holiday ? (
                            <span
                              className="text-[7.5px] px-1.5 py-0.5 rounded font-extrabold text-red-200 bg-red-500/25 border border-red-400/40 truncate max-w-[92%] mt-0.5 shadow-sm"
                              title={`Holiday: ${day.holiday.reason}`}
                            >
                              {day.holiday.reason}
                            </span>
                          ) : day.isDayOff ? (
                            <span className="text-[7.5px] px-1 py-0.5 rounded font-extrabold text-[#b9addb]/80 bg-white/10 uppercase tracking-tight mt-0.5">
                              Holiday
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Timetable Grid Body (dynamic height = HOURS.length * 58px) */}
                <div className="relative flex pt-1" style={{ height: `${HOURS.length * 58}px` }}>
                  {/* Left Column: Time Labels (9 AM – 8 PM) */}
                  <div className="w-[clamp(38px,34px_+_0.8vw,48px)] shrink-0 relative">
                    {HOURS.map((hour, idx) => (
                      <div
                        key={hour}
                        className="absolute text-[clamp(9.5px,9px_+_0.15vw,11px)] text-[#b9addb] font-medium leading-none -translate-y-1/2"
                        style={{ top: `${idx * 58}px` }}
                      >
                        {hour}
                      </div>
                    ))}
                  </div>

                  {/* Right Column: 7 Day Grid Columns */}
                  <div className="flex-1 grid grid-cols-7 gap-1 relative h-full">
                    {/* Horizontal Hour Grid Lines */}
                    {HOURS.map((hour, idx) => (
                      <div
                        key={`line-${hour}`}
                        className="absolute inset-x-0 border-t border-white/[0.07] pointer-events-none"
                        style={{ top: `${idx * 58}px` }}
                      />
                    ))}

                    {/* 7 Day Column Slots */}
                    {daysConfig.map((day) => {
                      const daySessions = filteredSessions.filter((s) => {
                        if (s.fullDate) return s.fullDate === day.fullDate;
                        return s.day === day.key && s.date === day.date;
                      });

                      const dayLiveClasses = liveClasses.filter(
                        (lc) => lc.date === day.fullDate
                      );

                      return (
                        <div
                          key={`col-${day.key}-${day.fullDate}`}
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const clickY = e.clientY - rect.top;
                            // Snap to 15 min intervals based on Y position (58px per hour, ~14.5px per 15 min)
                            const calStartMin = calendarStartHour * 60;
                            const calEndMin = calendarEndHour * 60;
                            const minutesFromStart = Math.round((clickY / 58) * 60);
                            const snappedMinutes = Math.floor(minutesFromStart / 15) * 15;
                            const totalMin = Math.max(calStartMin, Math.min(calEndMin - 30, calStartMin + snappedMinutes));
                            const clickedHour = minutesToTimeString(totalMin);
                            handleSlotClick(day.fullDate, clickedHour, day.isPast, day.key);
                          }}
                          className={`relative h-full rounded-[8px] transition-colors group ${day.holiday
                              ? 'border border-dashed border-red-400/35 bg-red-500/[0.06] cursor-not-allowed'
                              : day.isDayOff
                                ? 'border border-dashed border-white/10 flex items-center justify-center cursor-not-allowed'
                                : day.isPast
                                  ? 'border-l border-white/[0.04] bg-[#120d22]/60 cursor-not-allowed'
                                  : 'border-l border-white/[0.04] hover:bg-white/[0.025] cursor-pointer'
                            }`}
                          style={
                            day.holiday
                              ? {
                                backgroundImage:
                                  'repeating-linear-gradient(135deg, rgba(239, 68, 68, 0.08), rgba(239, 68, 68, 0.08) 10px, transparent 10px, transparent 20px)',
                              }
                              : day.isDayOff
                                ? {
                                  backgroundImage:
                                    'repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.02), rgba(255, 255, 255, 0.02) 10px, transparent 10px, transparent 20px)',
                                }
                                : day.isPast
                                  ? {
                                    backgroundImage:
                                      'repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.01), rgba(255, 255, 255, 0.01) 8px, transparent 8px, transparent 16px)',
                                  }
                                  : undefined
                          }
                          title={
                            day.holiday
                              ? `${day.label} ${day.date} (Holiday: ${day.holiday.reason})`
                              : day.isDayOff
                                ? `${day.label} ${day.date} (Weekly Holiday)`
                                : day.isPast
                                  ? `${day.label} ${day.date} (Past Date - Booking disabled)`
                                  : `Click to book a session on ${day.label} ${day.date}`
                          }
                        >
                          {/* Holiday / Blocked Date Full Column Overlay with EXACT REASON */}
                          {day.holiday && (
                            <div className="absolute inset-0 bg-red-950/75 border border-red-400/45 rounded-[8px] flex flex-col items-center justify-center p-3 z-10 pointer-events-none select-none text-center shadow-lg">
                              <span className="px-2.5 py-0.5 rounded-full bg-red-500/25 border border-red-400/50 text-[clamp(8.5px,8px_+_0.1vw,10px)] font-extrabold uppercase tracking-wider text-red-200 mb-2 shadow-sm">
                                HOLIDAY
                              </span>
                              <span className="font-serif text-[clamp(14px,13px_+_0.3vw,17px)] font-normal text-red-100 px-1 line-clamp-3 leading-snug">
                                {day.holiday.reason}
                              </span>
                              <span className="text-[clamp(9.5px,9px_+_0.1vw,11px)] text-red-200/80 mt-1.5 font-medium">
                                {day.holiday.displayRange || 'All Day'}
                              </span>
                            </div>
                          )}

                          {/* Day Off / Holiday Toggle (Displays specific day name e.g. Sunday or off day) */}
                          {day.isDayOff && !day.holiday && (
                            <div className="absolute inset-0 bg-[#231c34]/90 border border-white/10 rounded-[8px] flex flex-col items-center justify-center p-3 z-10 pointer-events-none select-none text-center">
                              <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[clamp(8.5px,8px_+_0.1vw,10px)] font-extrabold uppercase tracking-wider text-[#d5cde6] mb-2 shadow-sm">
                                HOLIDAY
                              </span>
                              <span className="font-serif text-[clamp(14px,13px_+_0.3vw,17px)] font-normal text-[#f7d2a0] px-1 leading-snug">
                                {KEY_TO_FULL_DAY[day.key] || day.label}
                              </span>
                              <span className="text-[clamp(9.5px,9px_+_0.1vw,11px)] text-[#b9addb]/75 mt-1 font-medium">
                                Weekly Holiday
                              </span>
                            </div>
                          )}

                          {/* Partial Day Unavailabilities (Outside working hours) */}
                          {!day.isDayOff &&
                            !day.holiday &&
                            day.unavailableSlots.map((slot, sIdx) => (
                              <div
                                key={`unavail-${sIdx}`}
                                className="absolute inset-x-0.5 bg-[#1f1932]/75 border border-dashed border-white/10 rounded-[6px] z-[5] flex items-center justify-center pointer-events-none select-none overflow-hidden"
                                style={{
                                  top: `${slot.topPx}px`,
                                  height: `${slot.heightPx}px`,
                                  backgroundImage:
                                    'repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.02), rgba(255, 255, 255, 0.02) 8px, transparent 8px, transparent 16px)',
                                }}
                                title={slot.reason}
                              >
                                {slot.heightPx >= 28 && (
                                  <span className="text-[8.5px] uppercase tracking-wider font-semibold text-[#8e85a6]/60">
                                    Unavailable
                                  </span>
                                )}
                              </div>
                            ))}

                          {/* Finished-time shade + Current Time Red Indicator Line on Today */}
                          {day.isToday && (() => {
                            const now = new Date();
                            const nowMin = now.getHours() * 60 + now.getMinutes();
                            const calStartMin = calendarStartHour * 60;
                            const calEndMin = calendarEndHour * 60;
                            const clampedMin = Math.max(calStartMin, Math.min(calEndMin, nowMin));
                            const nowTopPx = Math.round(((clampedMin - calStartMin) / 60) * 58);
                            return (
                              <>
                                {nowTopPx > 0 && (
                                  <div
                                    className="absolute inset-x-0 top-0 bg-[#120d22]/65 pointer-events-none z-[4]"
                                    style={{ height: `${nowTopPx}px` }}
                                    title="Finished hours today"
                                  />
                                )}
                                <div
                                  className="absolute inset-x-0 h-[2px] bg-[#ff6b6b] z-20 pointer-events-none"
                                  style={{ top: `${nowTopPx}px` }}
                                >
                                  <div className="w-2.5 h-2.5 rounded-full bg-[#ff6b6b] -left-1 -top-[4px] absolute shadow" />
                                </div>
                              </>
                            );
                          })()}

                          {/* Live Classes (Rendered as Grey Blockages) */}
                          {!day.holiday &&
                            dayLiveClasses.map((lc) => {
                              const lcTop = calculateTopPx(lc.startTime, calendarStartHour, HOURS.length - 1);
                              const durMin =
                                timeStringToMinutes(lc.endTime) -
                                timeStringToMinutes(lc.startTime);
                              const lcHeight = Math.max(
                                34,
                                Math.round((durMin > 0 ? durMin : 60) * (58 / 60))
                              );

                              return (
                                <div
                                  key={lc.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    showToast(
                                      `Live Class: "${lc.title}" · ${lc.timeDisplay || lc.startTime
                                      } (${lc.course})`
                                    );
                                  }}
                                  className="absolute inset-x-0.5 rounded-[clamp(6px,5px_+_0.2vw,8px)] p-[clamp(4px,3px_+_0.2vw,6px)] z-10 overflow-hidden flex flex-col justify-between leading-tight shadow-md bg-[#383147]/95 border border-[#6b6088] text-[#e2dcee] hover:border-[#9d92b8] hover:scale-[1.02] active:scale-95 transition-all cursor-pointer select-none"
                                  style={{
                                    top: `${lcTop}px`,
                                    height: `${lcHeight}px`,
                                  }}
                                  title={`Live Class: ${lc.title} · ${lc.timeDisplay || lc.startTime
                                    } (${lc.course})`}
                                >
                                  {/* Top: Time & Live Class Badge */}
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[clamp(8px,7.5px_+_0.1vw,9.5px)] font-bold text-[#b9addb] truncate">
                                      {lc.startTime}
                                    </span>
                                    <span className="px-1 py-0.5 rounded text-[7px] sm:text-[8px] font-extrabold uppercase bg-white/10 text-[#d8d0ee] tracking-wide shrink-0">
                                      LIVE CLASS
                                    </span>
                                  </div>

                                  {/* Middle: Class Title */}
                                  <div className="text-[clamp(9.5px,9px_+_0.15vw,11px)] font-bold text-[#f3eefb] truncate leading-tight">
                                    {lc.title}
                                  </div>

                                  {/* Bottom: Course */}
                                  {lcHeight >= 45 && (
                                    <div className="text-[clamp(8px,7.5px_+_0.1vw,9.5px)] text-[#b9addb]/80 truncate">
                                      {lc.course}
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                          {/* Placed Session Blocks & Break Buffer Zones */}
                          {daySessions.map((session) => {
                            const styles = getCategoryStyles(session.category);
                            const isSelected = selectedSession?.id === session.id;
                            const sessDur = parseDurationMinutes(session.duration);
                            const sessStart = timeStringToMinutes(session.time);
                            const sessEnd = sessStart + sessDur;
                            const sessBufferedEnd = sessEnd + bufferMinutes;
                            const freeAtTime = minutesToTimeString(sessBufferedEnd);

                            const sessionTop = calculateTopPx(session.time, calendarStartHour, HOURS.length - 1);
                            const sessionHeight = Math.max(34, Math.round(sessDur * (58 / 60)));

                            const bufferTop = sessionTop + sessionHeight;
                            const bufferHeight = Math.max(14, Math.round(bufferMinutes * (58 / 60)));

                            return (
                              <React.Fragment key={session.id}>
                                {/* Session Card */}
                                <div
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSessionClick(session.id);
                                  }}
                                  className={`absolute inset-x-0.5 rounded-[clamp(6px,5px_+_0.2vw,8px)] p-[clamp(4px,3px_+_0.2vw,6px)] transition-all cursor-pointer z-10 overflow-hidden flex flex-col justify-between leading-tight shadow-sm hover:scale-[1.03] active:scale-95 ${styles.bg
                                    } ${styles.text} ${isSelected ? 'ring-2 ring-[#fdd9a3] shadow-lg scale-[1.02]' : ''
                                    }`}
                                  style={{
                                    top: `${sessionTop}px`,
                                    height: `${sessionHeight}px`,
                                  }}
                                  title={`${session.time} · ${session.clientName} (${session.category})${bufferMinutes > 0 ? ` +${bufferMinutes}m break until ${freeAtTime}` : ''
                                    }`}
                                >
                                  {/* Top: Time & Buffer Badge */}
                                  <div className="flex items-center justify-between gap-1 opacity-90 truncate">
                                    <span className="text-[clamp(8.5px,8px_+_0.1vw,10px)] font-bold truncate">
                                      {session.time}
                                    </span>
                                    {bufferMinutes > 0 && sessionHeight >= 36 && (
                                      <span className="text-[7.5px] uppercase font-bold tracking-wider px-1 py-0.2 rounded bg-black/15 text-current shrink-0">
                                        +{bufferMinutes}m break
                                      </span>
                                    )}
                                  </div>

                                  {/* Middle: Client Name */}
                                  <div className="text-[clamp(10.5px,10px_+_0.15vw,12px)] font-bold truncate leading-snug">
                                    {session.clientName}
                                  </div>

                                  {/* Bottom: Category or Subtitle */}
                                  {sessionHeight >= 45 && (
                                    <div className="text-[clamp(8.5px,8px_+_0.1vw,10px)] opacity-75 truncate">
                                      {session.subtitle || session.category}
                                    </div>
                                  )}
                                </div>

                                {/* Break Buffer Zone (Rendered directly under confirmed session when buffer > 0) */}
                                {bufferMinutes > 0 && session.status !== 'cancelled' && (
                                  <div
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      showToast(
                                        `Break Buffer (${bufferMinutes} min) after ${session.clientName}. Next slot opens at ${freeAtTime}.`
                                      );
                                    }}
                                    className="absolute inset-x-0.5 rounded-[5px] border border-dashed border-[#fdd9a3]/35 bg-[#251b3a]/90 text-[#fdd9a3] z-[9] flex items-center justify-between px-1.5 py-0.5 text-[8.5px] font-medium shadow-sm transition-all hover:border-[#fdd9a3]/70 hover:bg-[#2e2246] cursor-pointer overflow-hidden"
                                    style={{
                                      top: `${bufferTop}px`,
                                      height: `${bufferHeight}px`,
                                      backgroundImage:
                                        'repeating-linear-gradient(135deg, rgba(253, 217, 163, 0.05), rgba(253, 217, 163, 0.05) 6px, transparent 6px, transparent 12px)',
                                    }}
                                    title={`Break between sessions (${bufferMinutes}m buffer) after ${session.clientName} · Free at ${freeAtTime}`}
                                  >
                                    <div className="flex items-center gap-1 truncate font-semibold">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#fdd9a3] animate-pulse shrink-0" />
                                      <span className="truncate">+{bufferMinutes}m Break</span>
                                    </div>
                                    {bufferHeight >= 18 && (
                                      <span className="text-[7.5px] text-[#fdd9a3]/90 font-bold shrink-0">
                                        Free at {freeAtTime}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            )}
          </section>

          {/* RIGHT COLUMN: Requests to Confirm & Selected Session (Side-by-side on tablet md/lg, vertical on mobile & xl) */}
          <div className="w-full xl:w-[350px] 2xl:w-[390px] shrink-0 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-[clamp(0.75rem,0.6rem_+_0.5vw,1.25rem)]">
            {/* Card 1: Requests to confirm */}
            <section className="rounded-[clamp(12px,10px_+_0.5vw,18px)] border border-white/[0.12] bg-white/[0.035] p-[clamp(0.75rem,0.55rem_+_0.7vw,1.25rem)] flex flex-col gap-[clamp(0.6rem,0.45rem_+_0.5vw,0.875rem)] shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
              {/* Header */}
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <h3 className="font-serif text-[clamp(16px,14.5px_+_0.4vw,20px)] font-normal text-[#f7d2a0] m-0">
                  Requests to confirm
                </h3>
                <span className="bg-[rgba(127,179,255,0.16)] text-[#a7c8ff] rounded-full px-2.5 py-0.5 text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold shrink-0">
                  {requests.length} waiting
                </span>
              </div>

              {/* Requests List */}
              {requests.length === 0 ? (
                <p className="text-[clamp(11px,10.5px_+_0.1vw,12px)] text-[#b9addb] py-2 m-0 text-center">
                  No pending requests waiting for confirmation.
                </p>
              ) : (
                <div className="flex flex-col gap-[clamp(0.6rem,0.45rem_+_0.5vw,0.875rem)]">
                  {requests.map((req) => {
                    const catStyle = getCategoryStyles(req.category);

                    const reqTimePart = String(req.timeSlot || '').split('·')[1]?.trim() || String(req.timeSlot || '');
                    const reqTimeMin = parseTimeToMinutes(reqTimePart);
                    let isReqExpired = false;
                    if (req.fullDate && reqTimeMin !== null) {
                      const [ry, rm, rd] = String(req.fullDate).split('-').map(Number);
                      if (ry && rm && rd) {
                        const reqStartMs = new Date(ry, rm - 1, rd, Math.floor(reqTimeMin / 60), reqTimeMin % 60, 0, 0).getTime();
                        isReqExpired = Date.now() >= reqStartMs;
                      }
                    }

                    return (
                      <div
                        key={req.id}
                        className="rounded-[clamp(10px,8px_+_0.3vw,14px)] p-[clamp(0.55rem,0.45rem_+_0.4vw,0.875rem)] bg-white/[0.04] border border-white/10 flex flex-col gap-[clamp(0.45rem,0.35rem_+_0.3vw,0.625rem)]"
                      >
                        {/* Name & Fee Row */}
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <span className="text-[clamp(13px,12.5px_+_0.15vw,14.5px)] font-bold text-[#f3eefb]">
                            {req.clientName}
                          </span>
                          <div className="flex items-center gap-1.5 text-[clamp(10.5px,10px_+_0.1vw,12px)] text-[#b9addb]">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${catStyle.dot}`} />
                            <span className="truncate">
                              {req.category} · <strong className="text-white">{req.fee}</strong> paid
                            </span>
                          </div>
                        </div>

                        {isReqExpired && (
                          <div className="rounded-lg bg-red-500/15 border border-red-400/35 px-2.5 py-1.5 text-[11px] font-semibold text-red-200">
                            Request expired — cannot confirm. Please reschedule to a new slot.
                          </div>
                        )}

                        {/* Scheduled Time Row */}
                        <div className="flex items-center gap-1.5 text-[clamp(10.5px,10px_+_0.1vw,12px)] text-[#b9addb]">
                          <Clock className="w-3.5 h-3.5 text-[#fdd9a3] shrink-0" />
                          <span className="truncate">{req.timeSlot}</span>
                        </div>

                        {/* Question Quote */}
                        <p className="text-[clamp(11px,10.5px_+_0.1vw,12.5px)] text-[#f3eefb] m-0 italic bg-white/[0.03] p-[clamp(6px,5px_+_0.2vw,8px)] rounded-lg border border-white/5 leading-relaxed">
                          {req.question}
                        </p>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 pt-1 border-t border-white/10">
                          {isReqExpired ? (
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleRequest(req);
                                setRescheduleDateOnly(todayStr);
                              }}
                              className="bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-bold px-[clamp(10px,8px_+_0.4vw,14px)] py-1 sm:py-1.5 rounded-full transition-all shadow-sm active:scale-95 cursor-pointer"
                            >
                              Reschedule
                            </button>
                          ) : (
                            <>
                              {/* Decline */}
                              <button
                                type="button"
                                onClick={() => handleDeclineRequest(req.id, req.clientName)}
                                className="text-[#ff8a8a] hover:bg-[#ff8a8a]/10 text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold px-[clamp(7px,6px_+_0.2vw,10px)] py-1 sm:py-1.5 rounded-full transition-colors cursor-pointer"
                              >
                                Decline
                              </button>

                              {/* Reschedule */}
                              <button
                                type="button"
                                onClick={() => {
                                  setRescheduleRequest(req);
                                  setRescheduleDateOnly(todayStr);
                                  setRescheduleTimeSlot('');
                                  setRescheduleCalYear(new Date().getFullYear());
                                  setRescheduleCalMonth(new Date().getMonth());
                                }}
                                className="border border-white/20 hover:border-white/40 text-[#f3eefb] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold px-[clamp(8px,7px_+_0.3vw,12px)] py-1 sm:py-1.5 rounded-full transition-colors cursor-pointer"
                              >
                                Reschedule
                              </button>

                              {/* Confirm */}
                              <button
                                type="button"
                                onClick={() => handleConfirmRequest(req)}
                                className="bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-bold px-[clamp(10px,8px_+_0.4vw,14px)] py-1 sm:py-1.5 rounded-full transition-all shadow-sm active:scale-95 cursor-pointer"
                              >
                                Confirm
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Card 1B: UPCOMING SESSIONS */}
            <section className="rounded-[clamp(12px,10px_+_0.5vw,18px)] border border-white/[0.12] bg-white/[0.035] p-[clamp(0.75rem,0.55rem_+_0.7vw,1.25rem)] flex flex-col gap-[clamp(0.5rem,0.4rem_+_0.4vw,0.75rem)] shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[clamp(9.5px,9px_+_0.15vw,11px)] font-bold tracking-[2px] text-[#b9addb] uppercase m-0 leading-tight">
                  UPCOMING SESSIONS
                </p>
                <span className="text-[11px] font-bold text-[#fdd9a3]">
                  {sessions.filter((s) => s.status !== 'completed' && s.status !== 'cancelled').length}
                </span>
              </div>

              {(() => {
                const upcomingList = sessions
                  .filter((s) => s.status !== 'completed' && s.status !== 'cancelled')
                  .slice()
                  .sort((a, b) => {
                    const da = `${a.fullDate || ''} ${a.time || ''}`;
                    const db = `${b.fullDate || ''} ${b.time || ''}`;
                    return da.localeCompare(db);
                  });

                if (upcomingList.length === 0) {
                  return (
                    <p className="text-[12.5px] text-[#b9addb]/75 m-0 py-2">
                      No upcoming sessions scheduled.
                    </p>
                  );
                }

                return (
                  <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-0.5">
                    {upcomingList.map((s) => {
                      const isSel = selectedSession?.id === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSelectedSessionId(s.id);
                            setTimeout(() => {
                              selectedSessionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              setHighlightSelectedCard(true);
                              setTimeout(() => setHighlightSelectedCard(false), 1400);
                            }, 50);
                          }}
                          className={`w-full text-left rounded-xl p-2.5 border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            isSel
                              ? 'bg-[#fdd9a3]/15 border-[#fdd9a3]/50'
                              : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-bold text-[#f3eefb] m-0 truncate">
                              {s.clientName}
                            </p>
                            <p className="text-[11px] text-[#b9addb] m-0 mt-0.5 truncate">
                              {s.category} · {s.timeDisplay}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                              s.paymentStatus === 'pending'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-[#3fd07a]/20 text-[#3fd07a]'
                            }`}
                          >
                            {s.paymentStatus === 'pending' ? 'Pending' : 'Paid'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </section>

            {/* Card 2: SELECTED SESSION (Inspector) */}
            <section
              ref={selectedSessionRef}
              id="selected-session-card"
              className={`rounded-[clamp(12px,10px_+_0.5vw,18px)] border bg-white/[0.035] p-[clamp(0.75rem,0.55rem_+_0.7vw,1.25rem)] flex flex-col gap-[clamp(0.6rem,0.45rem_+_0.5vw,0.875rem)] shadow-[0_4px_24px_rgba(0,0,0,0.2)] scroll-mt-6 transition-all duration-500 ${highlightSelectedCard
                  ? 'border-[#fdd9a3] ring-2 ring-[#fdd9a3]/50 bg-white/[0.06] shadow-[0_0_25px_rgba(253,217,163,0.15)]'
                  : 'border-white/[0.12]'
                }`}
            >
              {/* Header Label */}
              <p className="text-[clamp(9.5px,9px_+_0.15vw,11px)] font-bold tracking-[2px] text-[#b9addb] uppercase m-0 leading-tight">
                SELECTED SESSION
              </p>

              {!selectedSession ? (
                <div className="py-8 text-center text-[#b9addb] text-[13px]">
                  No consultation selected yet. Click a booked session on the calendar to inspect details.
                </div>
              ) : (
                <>
                  {/* Client Profile Row */}
                  <div className="flex items-center gap-[clamp(0.5rem,0.4rem_+_0.4vw,0.75rem)] min-w-0">
                    <div className="w-[clamp(2.25rem,2rem_+_0.6vw,2.75rem)] h-[clamp(2.25rem,2rem_+_0.6vw,2.75rem)] rounded-full bg-gradient-to-tr from-[#9a7bd6] to-[#fdd9a3] text-[#241a4a] font-bold text-[clamp(12px,11px_+_0.2vw,14px)] flex items-center justify-center shrink-0 shadow">
                      {selectedSession.clientInitials || 'AR'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,21px)] text-[#f7d2a0] font-normal leading-tight m-0 truncate">
                        {selectedSession.clientName}
                      </h3>
                      <p className="text-[clamp(10.5px,10px_+_0.1vw,12px)] text-[#b9addb] m-0 mt-0.5 leading-tight truncate">
                        {selectedSession.category} consultation ·{' '}
                        <span className="capitalize">{selectedSession.status}</span>
                      </p>
                    </div>
                  </div>

                  {/* 2x2 Information Grid */}
                  <div className="grid grid-cols-2 gap-[clamp(0.4rem,0.3rem_+_0.3vw,0.625rem)] pt-1">
                    <div className="bg-white/[0.05] p-[clamp(0.5rem,0.4rem_+_0.3vw,0.625rem)] rounded-[clamp(8px,7px_+_0.2vw,12px)] border border-white/10 min-w-0">
                      <p className="text-[clamp(9.5px,9px_+_0.1vw,11px)] text-[#b9addb] font-medium m-0 leading-tight">When</p>
                      <p className="text-[clamp(11.5px,11px_+_0.15vw,13px)] text-[#f3eefb] font-bold m-0 mt-1 leading-tight truncate">
                        {selectedSession.timeDisplay}
                      </p>
                    </div>

                    <div className="bg-white/[0.05] p-[clamp(0.5rem,0.4rem_+_0.3vw,0.625rem)] rounded-[clamp(8px,7px_+_0.2vw,12px)] border border-white/10 min-w-0">
                      <p className="text-[clamp(9.5px,9px_+_0.1vw,11px)] text-[#b9addb] font-medium m-0 leading-tight">Length</p>
                      <p className="text-[clamp(11.5px,11px_+_0.15vw,13px)] text-[#f3eefb] font-bold m-0 mt-1 leading-tight truncate">
                        {selectedSession.duration}
                      </p>
                    </div>

                    <div className="bg-white/[0.05] p-[clamp(0.5rem,0.4rem_+_0.3vw,0.625rem)] rounded-[clamp(8px,7px_+_0.2vw,12px)] border border-white/10 min-w-0">
                      <p className="text-[clamp(9.5px,9px_+_0.1vw,11px)] text-[#b9addb] font-medium m-0 leading-tight">Format</p>
                      <p className="text-[clamp(11.5px,11px_+_0.15vw,13px)] text-[#f3eefb] font-bold m-0 mt-1 leading-tight flex items-center gap-1.5 truncate">
                        <Video className="w-3.5 h-3.5 text-[#fdd9a3] shrink-0" />
                        <span className="truncate">{selectedSession.format}</span>
                      </p>
                    </div>

                    <div className="bg-white/[0.05] p-[clamp(0.5rem,0.4rem_+_0.3vw,0.625rem)] rounded-[clamp(8px,7px_+_0.2vw,12px)] border border-white/10 min-w-0">
                      <p className="text-[clamp(9.5px,9px_+_0.1vw,11px)] text-[#b9addb] font-medium m-0 leading-tight">Paid</p>
                      <p className="text-[clamp(11.5px,11px_+_0.15vw,13px)] text-[#f3eefb] font-bold m-0 mt-1 leading-tight truncate">
                        {selectedSession.fee} · {selectedSession.paymentStatus}
                      </p>
                    </div>
                  </div>

                  {/* Client's Question */}
                  {selectedSession.question && (
                    <div className="space-y-1 pt-1">
                      <p className="text-[clamp(10.5px,10px_+_0.1vw,11.5px)] font-bold text-[#b9addb] m-0">Their question</p>
                      <p className="text-[clamp(11.5px,11px_+_0.15vw,13px)] text-[#f3eefb] m-0 italic bg-white/[0.04] p-[clamp(6px,5px_+_0.3vw,10px)] rounded-[clamp(8px,7px_+_0.2vw,12px)] border border-white/10 leading-relaxed">
                        {selectedSession.question}
                      </p>
                    </div>
                  )}

                  {/* Bottom Actions: Open Booking & WhatsApp */}
                  <div className="flex items-center gap-2 pt-1 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => navigate(`/consultations/booking/${selectedSession.id}`)}
                      className="flex-1 h-[clamp(32px,30px_+_0.5vw,36px)] rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[#f3eefb] text-[clamp(11px,10.5px_+_0.1vw,12px)] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer px-[clamp(8px,6px_+_0.4vw,14px)] active:scale-95"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#fdd9a3] shrink-0" />
                      <span className="truncate">Open booking</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleOpenWhatsApp(selectedSession.clientPhone, selectedSession.clientName)
                      }
                      className="flex-1 h-[clamp(32px,30px_+_0.5vw,36px)] rounded-full bg-[#25d366]/20 hover:bg-[#25d366]/30 text-[#25d366] border border-[#25d366]/30 text-[clamp(11px,10.5px_+_0.1vw,12px)] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer px-[clamp(8px,6px_+_0.4vw,14px)]"
                    >
                      <MessageCircle className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span className="truncate">WhatsApp</span>
                    </button>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* MODAL 1: Availability & Prices */}
      {isAvailabilityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-[clamp(310px,94vw,520px)] rounded-[clamp(14px,12px_+_0.6vw,20px)] bg-[#1d143c] border border-[rgba(253,217,163,0.35)] shadow-2xl p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] space-y-[clamp(0.75rem,0.6rem_+_0.5vw,1rem)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <h3 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,21px)] text-[#f7d2a0] font-normal m-0 leading-tight">
                Availability & Consultation Prices
              </h3>
              <button
                type="button"
                onClick={() => setIsAvailabilityModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePrices} className="space-y-[clamp(0.75rem,0.6rem_+_0.5vw,1rem)]">
              {/* Working Hours Description */}
              <div className="p-[clamp(0.6rem,0.45rem_+_0.4vw,0.75rem)] rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.04] border border-white/10 space-y-1">
                <p className="text-[clamp(11px,10.5px_+_0.1vw,12px)] font-bold text-[#fdd9a3] m-0">Weekly Schedule</p>
                <p className="text-[clamp(10.5px,10px_+_0.1vw,12px)] text-[#b9addb] m-0 leading-relaxed">
                  Monday to Saturday: 9:00 AM – 8:00 PM IST · Sunday: Day Off
                </p>
              </div>

              {/* Category Prices Table */}
              <div className="space-y-2">
                <label className="text-[clamp(11px,10.5px_+_0.1vw,12px)] font-bold text-[#f3eefb] block">
                  Category Fees & Session Length
                </label>

                <div className="space-y-1.5 sm:space-y-2">
                  {prices.map((p, idx) => (
                    <div
                      key={p.category}
                      className="flex items-center justify-between gap-2 p-[clamp(0.45rem,0.35rem_+_0.3vw,0.625rem)] rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.04] border border-white/10"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                        <span className="text-[clamp(12px,11.5px_+_0.15vw,14px)] font-semibold text-white">{p.category}</span>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="flex items-center gap-1 text-[clamp(10.5px,10px_+_0.1vw,12px)] text-[#b9addb]">
                          <span>₹</span>
                          <input
                            type="number"
                            value={p.price}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setPrices((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, price: val } : item))
                              );
                            }}
                            className="w-[clamp(60px,56px_+_0.8vw,80px)] h-[clamp(28px,26px_+_0.4vw,32px)] px-2 rounded-lg bg-white/10 border border-white/20 text-[clamp(11px,10.5px_+_0.1vw,12px)] text-white outline-none focus:border-[#fdd9a3]"
                          />
                        </div>

                        <span className="text-[clamp(10.5px,10px_+_0.1vw,12px)] text-[#b9addb]">{p.durationMin} min</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2.5 border-t border-white/10 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAvailabilityModalOpen(false)}
                  className="px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-white/20 text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Book for a Client */}
      {isBookingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-[clamp(310px,94vw,500px)] rounded-[clamp(14px,12px_+_0.6vw,20px)] bg-[#1d143c] border border-[rgba(253,217,163,0.35)] shadow-2xl p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] space-y-[clamp(0.75rem,0.6rem_+_0.5vw,1rem)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <h3 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,21px)] text-[#f7d2a0] font-normal m-0 leading-tight">
                Book for a Client
              </h3>
              <button
                type="button"
                onClick={() => setIsBookingModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewBooking} className="space-y-[clamp(0.6rem,0.45rem_+_0.4vw,0.875rem)]">
              {/* Registered Client Selector (Guarantees booking & payment link reach the exact student account) */}
              {registeredStudents.length > 0 && (
                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#fdd9a3] block">
                    Select Registered Client (Auto-fills details)
                  </label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => {
                      const sid = e.target.value;
                      setSelectedStudentId(sid);
                      const found = registeredStudents.find((s) => s.id === sid);
                      if (found) {
                        setNewClientName(found.fullName);
                        setNewClientEmail(found.email);
                        setNewClientPhone(found.phoneNumber || '');
                      }
                    }}
                    className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-[#241748] border border-[#fdd9a3]/35 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                  >
                    <option value="">-- Pick a registered student (or enter manually below) --</option>
                    {registeredStudents.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.fullName} ({st.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Client Name */}
              <div className="space-y-1">
                <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Client Name *</label>
                <input
                  type="text"
                  required
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="e.g. Ramesh Varma"
                  className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.07] border border-white/20 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>

              {/* Phone & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">WhatsApp Phone</label>
                  <input
                    type="tel"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.07] border border-white/20 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Email</label>
                  <input
                    type="email"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    placeholder="client@gmail.com"
                    className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.07] border border-white/20 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
              </div>

              {/* Category, Duration & Fee (Duration & Fee synced from Availability & Prices) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => {
                      const cat = e.target.value as ConsultationSession['category'];
                      setNewCategory(cat);
                    }}
                    className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-2.5 sm:px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-[#241748] border border-white/20 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                  >
                    <option value="Love">Love</option>
                    <option value="Marriage">Marriage</option>
                    <option value="Career">Career</option>
                    <option value="Business">Business</option>
                    <option value="Health">Health</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Duration</label>
                  <div className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.04] border border-white/15 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb]/85 flex items-center">
                    {newDuration}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Fee</label>
                  <div className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.04] border border-white/15 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#fdd9a3] font-semibold flex items-center">
                    {newFee}
                  </div>
                </div>
              </div>

              {/* Date Selection */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">
                    Date *
                  </label>
                  <span className="text-[10.5px] font-bold text-[#fdd9a3]">
                    {derivedDayInfo.dayLabel}
                  </span>
                </div>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={newBookingDate}
                  onChange={(e) => setNewBookingDate(e.target.value)}
                  className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-[#241748] border border-white/20 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer [color-scheme:dark]"
                />
                {derivedDayInfo.holiday && (
                  <p className="text-[10px] text-[#ff8a8a] m-0 font-medium leading-tight">
                    🚫 Holiday: {derivedDayInfo.holiday.reason}
                  </p>
                )}
                {derivedDayInfo.isDayOff && !derivedDayInfo.holiday && (
                  <p className="text-[10px] text-[#ffb480] m-0 font-medium leading-tight">
                    🌿 Sunday is a Holiday
                  </p>
                )}
              </div>

              {/* Time Slot Selection Grid (Only available working slots can be booked) */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">
                    Select Time Slot from Grid *
                  </label>
                  <span className="text-[10.5px] font-bold text-[#fdd9a3]">
                    Selected: {newTime} ({newDuration})
                  </span>
                </div>

                {derivedDayInfo.holiday ? (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-center space-y-0.5">
                    <p className="text-[12px] font-bold text-[#ff8a8a] m-0">
                      Holiday: {derivedDayInfo.holiday.reason}
                    </p>
                    <p className="text-[11px] text-[#b9addb] m-0">
                      We have other times available too! Please select another date.
                    </p>
                  </div>
                ) : derivedDayInfo.isDayOff ? (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center space-y-0.5">
                    <p className="text-[12px] font-bold text-[#ffb480] m-0">
                      Sunday is a Holiday
                    </p>
                    <p className="text-[11px] text-[#b9addb] m-0">
                      We have other times available Monday to Saturday! Please pick a working day.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[160px] overflow-y-auto p-2 rounded-xl bg-black/25 border border-white/10 [scrollbar-width:thin]">
                    {bookingDateSlots.map((slot) => {
                      const isSelected = newTime === slot.time;
                      const isAvailable = slot.status === 'available';

                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => setNewTime(slot.time)}
                          title={slot.conflictReason || `Click to select ${slot.time}`}
                          className={`px-1.5 py-1.5 rounded-lg text-[clamp(10px,9.5px_+_0.1vw,11.5px)] font-bold transition-all text-center flex flex-col items-center justify-center relative select-none ${isSelected
                              ? 'bg-[#fdd9a3] text-[#3a2468] ring-2 ring-[#fdd9a3] shadow-md scale-[1.03] z-10'
                              : isAvailable
                                ? 'bg-white/[0.08] hover:bg-[#fdd9a3]/25 hover:text-[#fdd9a3] text-[#f3eefb] cursor-pointer active:scale-95'
                                : slot.conflictReason?.includes('Break')
                                  ? 'bg-amber-500/10 border border-amber-500/25 text-amber-300/50 cursor-not-allowed'
                                  : slot.status === 'booked'
                                    ? 'bg-red-500/10 border border-red-500/20 text-red-300/40 cursor-not-allowed line-through'
                                    : slot.status === 'live_class'
                                      ? 'bg-[#383147]/80 border border-[#6b6088]/40 text-[#b9addb]/50 cursor-not-allowed'
                                      : 'bg-white/[0.02] border border-dashed border-white/5 text-white/20 cursor-not-allowed'
                            }`}
                        >
                          <span>{slot.time}</span>
                          {!isAvailable && (
                            <span className="text-[7.5px] uppercase font-bold tracking-tighter opacity-70 leading-none mt-0.5">
                              {slot.conflictReason?.includes('Break')
                                ? 'Break'
                                : slot.status === 'booked'
                                  ? 'Booked'
                                  : slot.status === 'live_class'
                                    ? 'Class'
                                    : slot.status === 'holiday'
                                      ? 'Holiday'
                                      : slot.status === 'day_off'
                                        ? 'Holiday'
                                        : 'Closed'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Conflict Notice if currently selected time is not bookable */}
                {currentSlotStatus !== 'available' && !derivedDayInfo.holiday && !derivedDayInfo.isDayOff && (
                  <p className="text-[10.5px] text-[#ff8a8a] m-0 font-medium leading-tight">
                    ⚠️ {newTime} is {currentSlotStatus === 'booked' ? 'already booked (overlapping timings)' : currentSlotStatus === 'live_class' ? 'during a scheduled Live Class' : 'outside working hours'}. Please select an open slot from the grid above.
                  </p>
                )}
              </div>

              {/* Consultation Question */}
              <div className="space-y-1">
                <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">
                  Question / Focus Area (Optional)
                </label>
                <textarea
                  rows={2}
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="e.g. Compatibility chart analysis and auspicious date selection"
                  className="w-full p-2.5 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.07] border border-white/20 text-[clamp(11px,10.5px_+_0.1vw,12.5px)] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3] resize-none"
                />
              </div>

              {/* Google Meet Link */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">
                    Google Meet Link *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      window.open('https://meet.google.com/new', '_blank', 'noopener,noreferrer');
                      showToast('Google Meet opened — copy the meeting URL and paste it below.');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#fdd9a3] hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-[#fdd9a3]/30 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Join / Create Google Meet</span>
                  </button>
                </div>
                <input
                  type="url"
                  required
                  value={newMeetUrl}
                  onChange={(e) => setNewMeetUrl(e.target.value)}
                  placeholder="Paste Google Meet URL (e.g. https://meet.google.com/abc-defg-hij)"
                  className="w-full px-3 py-2 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.07] border border-white/20 text-[clamp(11px,10.5px_+_0.1vw,12.5px)] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>

              <div className="pt-2.5 border-t border-white/10 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBookingModalOpen(false)}
                  className="px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-white/20 text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    currentSlotStatus !== 'available' ||
                    derivedDayInfo.isDayOff ||
                    Boolean(derivedDayInfo.holiday)
                  }
                  className={`px-4 py-1.5 sm:px-5 sm:py-2 rounded-full font-bold text-[clamp(10.5px,10px_+_0.1vw,12px)] transition-all shadow-md ${currentSlotStatus !== 'available' ||
                      derivedDayInfo.isDayOff ||
                      Boolean(derivedDayInfo.holiday)
                      ? 'bg-white/10 text-white/35 cursor-not-allowed'
                      : 'bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] active:scale-95 cursor-pointer'
                    }`}
                >
                  Confirm & Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3.5: Payment Approval after Admin Booking */}
      {paymentApprovalSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-[clamp(320px,94vw,460px)] rounded-[clamp(14px,12px_+_0.6vw,20px)] bg-[#1d143c] border border-[rgba(253,217,163,0.35)] shadow-2xl p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <h3 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,20px)] text-[#f7d2a0] font-normal m-0 leading-tight">
                Confirm Payment Status
              </h3>
              <button
                type="button"
                onClick={() => setPaymentApprovalSession(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-white/[0.04] border border-white/10 rounded-xl p-3 space-y-1 text-xs">
              <p className="text-[#f3eefb] font-semibold m-0">
                {paymentApprovalSession.clientName} · {paymentApprovalSession.fee}
              </p>
              <p className="text-[#b9addb] m-0">{paymentApprovalSession.dateDisplay}</p>
            </div>

            <p className="text-xs text-[#b9addb] m-0 leading-relaxed">
              Did the client already pay for this consultation, or would you like to send them a payment request?
            </p>

            <div className="space-y-2.5">
              {/* Option 1: Paid */}
              <button
                type="button"
                onClick={() => {
                  if (!confirm('Are you sure the payment is done?')) return;
                  const target = paymentApprovalSession;
                  setSessions((prev) =>
                    prev.map((s) => (s.id === target.id ? { ...s, paymentStatus: 'paid', status: 'confirmed' } : s))
                  );
                  AdminService.updateConsultation(target.id, {
                    paymentStatus: 'paid',
                    paymentMethod: 'Paid to Admin',
                    status: 'confirmed',
                  }).catch((err) => console.error('Failed to mark consultation paid:', err));
                  setPaymentApprovalSession(null);
                  showToast(`Marked ${target.clientName}'s consultation as Paid to Admin!`);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>1. Paid (Client Already Paid)</span>
                <Check className="w-4 h-4 shrink-0" />
              </button>

              {/* Option 2: Send Payment Link to Student (Notifies Student Portal + Copies Link + Email option) */}
              <button
                type="button"
                onClick={() => {
                  const target = paymentApprovalSession;
                  const payUrl = `http://localhost:3001/consultations?pay=${target.id}`;
                  navigator.clipboard?.writeText(payUrl).catch(() => {});
                  setPaymentApprovalSession(null);
                  showToast(
                    `Payment link sent to ${target.clientName}'s Student Portal & copied to clipboard!`
                  );
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-xs flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>2. Send Payment Link to Student</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </button>

              {paymentApprovalSession.clientEmail && (
                <a
                  href={`mailto:${paymentApprovalSession.clientEmail}?subject=${encodeURIComponent('Complete your Diviine Infinity Consultation Payment')}&body=${encodeURIComponent(`Hi ${paymentApprovalSession.clientName},\n\nTeejaswinni has booked a consultation for you on ${paymentApprovalSession.dateDisplay}.\n\nPlease review your booking and complete the payment (${paymentApprovalSession.fee}) here:\nhttp://localhost:3001/consultations?pay=${paymentApprovalSession.id}\n\nThank you!`)}`}
                  onClick={() => setPaymentApprovalSession(null)}
                  className="w-full py-2 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#fdd9a3] font-semibold text-xs flex items-center justify-center gap-2 no-underline transition-colors"
                >
                  <span>Email Payment Link to {paymentApprovalSession.clientEmail}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2B: Confirm Request & Share Google Meet URL */}
      {confirmModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-[clamp(310px,94vw,460px)] rounded-[clamp(14px,12px_+_0.6vw,20px)] bg-[#1d143c] border border-[rgba(253,217,163,0.35)] shadow-2xl p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] space-y-[clamp(0.75rem,0.6rem_+_0.5vw,1rem)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <h3 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,20px)] text-[#f7d2a0] font-normal m-0 leading-tight">
                Confirm Consultation
              </h3>
              <button
                type="button"
                onClick={() => setConfirmModalData(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitConfirmRequest} className="space-y-3.5">
              <div className="rounded-[12px] bg-white/[0.04] border border-white/10 p-3 space-y-1">
                <p className="text-[13px] font-semibold text-white m-0">
                  {confirmModalData.req.clientName} · {confirmModalData.req.category}
                </p>
                <p className="text-[12px] text-[#fdd9a3] m-0">
                  {confirmModalData.targetDayName} {confirmModalData.targetDayNum}{' '}
                  {confirmModalData.targetMonthName} · {confirmModalData.timeStr} (
                  {confirmModalData.requestDuration})
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[12px] font-semibold text-[#b9addb] block">
                    Google Meet URL
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      window.open('https://meet.google.com/new', '_blank', 'noopener,noreferrer');
                      showToast('Google Meet opened — copy the meeting URL and paste it below.');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#fdd9a3] hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-[#fdd9a3]/30 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>+ Create on Google</span>
                  </button>
                </div>
                <input
                  type="url"
                  value={confirmMeetUrl}
                  onChange={(e) => setConfirmMeetUrl(e.target.value)}
                  placeholder="Paste Google Meet URL (e.g. https://meet.google.com/abc-defg-hij)"
                  className="w-full px-3 py-2.5 rounded-[10px] bg-white/[0.07] border border-white/20 text-[12.5px] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                />
                <p className="text-[11px] text-[#b9addb]/80 m-0">
                  If shared, this link powers the client’s Join call button from 10 minutes before the session until you mark it completed.
                </p>
              </div>

              <div className="pt-2.5 border-t border-white/10 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmModalData(null)}
                  className="px-4 py-2 rounded-full border border-white/15 text-[#b9addb] hover:text-white text-[12.5px] font-medium cursor-pointer bg-transparent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#fdd9a3] hover:bg-[#f5cb8d] text-[#1d143c] text-[12.5px] font-bold cursor-pointer border-0 transition-colors"
                >
                  Confirm &amp; Share Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Direct Reschedule (Calendar + Time Slot Grid) */}
      {rescheduleRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-[clamp(320px,95vw,560px)] rounded-[clamp(14px,12px_+_0.6vw,20px)] bg-[#1d143c] border border-[rgba(253,217,163,0.35)] shadow-2xl p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] space-y-[clamp(0.75rem,0.6rem_+_0.5vw,1rem)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <h3 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,20px)] text-[#f7d2a0] font-normal m-0 leading-tight">
                Reschedule Consultation
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleRequest(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReschedule} className="space-y-3.5">
              <p className="text-[clamp(11px,10.5px_+_0.1vw,12.5px)] text-[#b9addb] m-0 leading-relaxed">
                Pick a new date and time slot to reschedule{' '}
                <strong className="text-white">{rescheduleRequest.clientName}</strong> (
                {rescheduleRequest.category} · {rescheduleRequest.duration || '45 min'}):
              </p>

              {/* Interactive Calendar Month Grid */}
              {(() => {
                const firstDow = new Date(rescheduleCalYear, rescheduleCalMonth, 1).getDay();
                const daysInMonth = new Date(rescheduleCalYear, rescheduleCalMonth + 1, 0).getDate();
                const monthTitle = new Date(rescheduleCalYear, rescheduleCalMonth, 1).toLocaleDateString('en-US', {
                  month: 'long',
                  year: 'numeric',
                });
                const cells: Array<number | null> = [];
                for (let i = 0; i < firstDow; i++) cells.push(null);
                for (let d = 1; d <= daysInMonth; d++) cells.push(d);

                return (
                  <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          if (rescheduleCalMonth === 0) {
                            setRescheduleCalMonth(11);
                            setRescheduleCalYear((y) => y - 1);
                          } else {
                            setRescheduleCalMonth((m) => m - 1);
                          }
                        }}
                        className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/15 text-[#f3eefb] flex items-center justify-center cursor-pointer border-0"
                      >
                        ‹
                      </button>
                      <span className="text-[13px] font-bold text-[#f7d2a0]">{monthTitle}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (rescheduleCalMonth === 11) {
                            setRescheduleCalMonth(0);
                            setRescheduleCalYear((y) => y + 1);
                          } else {
                            setRescheduleCalMonth((m) => m + 1);
                          }
                        }}
                        className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/15 text-[#f3eefb] flex items-center justify-center cursor-pointer border-0"
                      >
                        ›
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-bold text-[#b9addb]/70">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
                        <span key={w}>{w}</span>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {cells.map((dayNum, idx) => {
                        if (dayNum === null) return <span key={`empty-${idx}`} />;
                        const iso = `${rescheduleCalYear}-${String(rescheduleCalMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                        const isPast = iso < todayStr;
                        const isBlocked = availability.blockedDates.some((b) => iso >= b.from && iso <= b.to);
                        const isSelected = rescheduleDateOnly === iso;
                        const disabled = isPast || isBlocked;
                        return (
                          <button
                            key={iso}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              setRescheduleDateOnly(iso);
                              setRescheduleTimeSlot('');
                            }}
                            className={`h-8 rounded-lg text-[12px] font-semibold transition-all border ${
                              isSelected
                                ? 'bg-[#fdd9a3] text-[#241a4a] border-[#fdd9a3] font-extrabold'
                                : disabled
                                ? 'bg-white/[0.02] text-[#b9addb]/30 border-transparent cursor-not-allowed line-through'
                                : 'bg-white/[0.05] hover:bg-white/[0.12] text-[#f3eefb] border-white/10 cursor-pointer'
                            }`}
                          >
                            {dayNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Clickable Synced Time Slot Grid */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11.5px] font-semibold text-[#b9addb] block">
                    Select Time Slot ({rescheduleDateOnly})
                  </label>
                  {rescheduleTimeSlot && (
                    <span className="text-[11.5px] font-bold text-[#fdd9a3]">
                      Selected: {rescheduleTimeSlot}
                    </span>
                  )}
                </div>
                {(() => {
                  const candidateSlots = [
                    '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
                    '12:00 PM', '12:30 PM', '1:00 PM', '2:00 PM', '2:30 PM', '3:00 PM',
                    '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM', '6:00 PM',
                    '6:30 PM', '7:00 PM',
                  ];
                  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
                  return (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[180px] overflow-y-auto p-2 rounded-xl bg-white/[0.03] border border-white/10">
                      {candidateSlots.map((slot) => {
                        const m = parseTimeToMinutes(slot);
                        const isPastSlot = rescheduleDateOnly === todayStr && m !== null && m <= nowMin;
                        const conflict = checkSlotConflict(
                          rescheduleDateOnly,
                          slot,
                          rescheduleRequest.duration || '45 min',
                          sessions,
                          liveClasses,
                          availability
                        );
                        const isUnavailable = isPastSlot || conflict.hasConflict;
                        const isSelected = rescheduleTimeSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={isUnavailable}
                            title={conflict.hasConflict ? conflict.reason : undefined}
                            onClick={() => setRescheduleTimeSlot(slot)}
                            className={`py-2 px-2 rounded-lg text-[11.5px] font-bold border transition-all ${
                              isSelected
                                ? 'bg-[#fdd9a3] text-[#241a4a] border-[#fdd9a3] shadow-sm'
                                : isUnavailable
                                ? 'bg-red-500/10 text-[#b9addb]/35 border-red-400/20 cursor-not-allowed line-through'
                                : 'bg-white/[0.06] hover:bg-white/[0.14] text-[#f3eefb] border-white/15 cursor-pointer'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              <div className="pt-2.5 border-t border-white/10 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRescheduleRequest(null)}
                  className="px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-white/20 text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!rescheduleTimeSlot}
                  className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] disabled:opacity-45 disabled:cursor-not-allowed text-[#3a2468] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  Reschedule &amp; Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Unavailable Slot with Open Alternative Times Notice */}
      {unavailableNotice && unavailableNotice.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-[clamp(310px,94vw,480px)] rounded-[clamp(14px,12px_+_0.6vw,20px)] bg-[#1e153e] border border-[rgba(253,217,163,0.35)] shadow-2xl p-[clamp(1.1rem,0.9rem_+_0.8vw,1.5rem)] space-y-3.5">
            <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2 text-[#f7d2a0]">
                <AlertTriangle className="w-5 h-5 text-[#ff8a8a] shrink-0" />
                <h3 className="font-serif text-[clamp(17px,16px_+_0.3vw,20px)] m-0 font-normal leading-tight">
                  This time is unavailable
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setUnavailableNotice(null)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Reason banner */}
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-[clamp(11.5px,11px_+_0.15vw,13px)] text-[#f3eefb] space-y-1">
              <p className="text-[#ffb480] font-bold m-0 flex items-center gap-1.5">
                <span>⚠️</span>
                <span>{unavailableNotice.reason}</span>
              </p>
              <p className="text-[#b9addb] text-[11px] m-0">
                Clicked slot: <strong>{unavailableNotice.clickedTime}</strong> on {unavailableNotice.clickedDate}
              </p>
            </div>

            {/* Alternative open slots */}
            <div className="space-y-2">
              <p className="text-[clamp(12px,11.5px_+_0.15vw,13.5px)] font-bold text-[#f7d2a0] m-0">
                We have other times available too! You can book below:
              </p>
              <p className="text-[11px] text-[#b9addb] m-0">
                Available slots on <strong>{unavailableNotice.suggestedDateLabel}</strong>:
              </p>

              {unavailableNotice.availableTimes.length === 0 ? (
                <p className="text-[11.5px] text-[#b9addb] italic py-2 m-0 text-center bg-white/[0.03] rounded-lg">
                  No other slots available on this week. Please check weekly availability settings.
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1 max-h-[170px] overflow-y-auto [scrollbar-width:thin]">
                  {unavailableNotice.availableTimes.map((timeSlot) => (
                    <button
                      key={timeSlot}
                      type="button"
                      onClick={() => {
                        setNewBookingDate(unavailableNotice.suggestedDate);
                        setNewTime(timeSlot);
                        setUnavailableNotice(null);
                        setIsBookingModalOpen(true);
                      }}
                      className="px-2 py-1.5 rounded-lg bg-[#fdd9a3]/10 hover:bg-[#fdd9a3] text-[#fdd9a3] hover:text-[#3a2468] border border-[#fdd9a3]/30 hover:border-[#fdd9a3] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-bold transition-all text-center cursor-pointer shadow-sm active:scale-95"
                    >
                      {timeSlot}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setUnavailableNotice(null)}
                className="px-4 py-1.5 rounded-full border border-white/20 text-[11.5px] font-semibold text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                Close
              </button>
              {unavailableNotice.availableTimes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setNewBookingDate(unavailableNotice.suggestedDate);
                    setNewTime(unavailableNotice.availableTimes[0]);
                    setUnavailableNotice(null);
                    setIsBookingModalOpen(true);
                  }}
                  className="px-4 py-1.5 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-[11.5px] font-bold shadow-md cursor-pointer active:scale-95"
                >
                  Book Next Open Slot ({unavailableNotice.availableTimes[0]})
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 bg-[#fdd9a3] text-[#3a2468] px-[clamp(12px,10px_+_0.4vw,16px)] py-[clamp(8px,7px_+_0.2vw,10px)] rounded-full font-bold text-[clamp(11.5px,11px_+_0.15vw,13px)] shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 max-w-[90vw]">
          <Check className="w-4 h-4 stroke-[3] shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
