import React, { useEffect, useState } from 'react';
import { StudentSidebar } from '../components/StudentSidebar';
import { StudentHeader } from '../components/StudentHeader';
import { StudentFooter } from '../components/StudentFooter';
import { useAuth } from '../hooks/useAuth';
import { openRazorpayCheckout } from '../utils/razorpayCheckout';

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
  isCancelled?: boolean;
  checklist: string[];
  meetUrl: string;
}

interface PastSessionItem {
  id: string;
  title: string;
  dateLabel: string;
  durationMins: number;
  status: string;
  priceDisplay: string;
  summary: {
    keyNumbers: string;
    notes: string;
    actionSteps: string[];
  };
  invoiceId: string;
}

type ConsultationsView =
  | 'overview'
  | 'step_type'
  | 'step_datetime'
  | 'step_details'
  | 'step_review'
  | 'payment_done';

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

const DEFAULT_NEXT_SESSION: NextSessionState = {
  id: 'sess-next-1',
  title: 'Love Consultation',
  weekday: 'WED',
  day: '4',
  month: 'NOV',
  isoDate: '2026-11-04',
  timeRange: '4:00 – 4:45 PM IST',
  format: 'Google Meet video call',
  statusLabel: 'Confirmed by Teejaswinni',
  isCancelled: false,
  checklist: [
    'Find a quiet place with good internet.',
    'Keep your partner’s full name and date of birth handy.',
    'Write down the two or three questions that matter most.',
  ],
  meetUrl: 'https://meet.google.com/new',
};

const PAST_SESSIONS: PastSessionItem[] = [
  {
    id: 'sess-past-1',
    title: 'Career Consultation',
    dateLabel: '2 Oct 2026',
    durationMins: 30,
    status: 'Completed',
    priceDisplay: '₹2,499',
    invoiceId: 'INV-2026-1002',
    summary: {
      keyNumbers: 'Life Path 6 · Expression 3 · Personal Year 8',
      notes:
        'Your Personal Year 8 cycle favours decisive leadership and transitioning into structured independent roles between November 2026 and March 2027. Focus on finishing one flagship portfolio project before negotiating new contracts.',
      actionSteps: [
        'Use Thursday mornings for key interviews, proposals, or client pitches.',
        'Sign your professional correspondence with your full birth surname balancing Expression 3.',
        'Avoid rushed financial commitments around 14–18 November.',
      ],
    },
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

function getDayAvailability(
  year: number,
  month: number,
  day: number
): 'open' | 'few' | 'unavailable' {
  if (year === 2026 && month === 10) {
    return UNAVAILABLE_NOV_2026_DAYS.has(day) ? 'unavailable' : 'open';
  }
  const dow = new Date(year, month, day).getDay();
  if (dow === 0) return 'unavailable';
  if (dow === 6) return 'few';
  return 'open';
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

function getStudentAutofillDefaults(
  user: { fullName?: string; email?: string; dateOfBirth?: string; city?: string } | null
): {
  fullName: string;
  dob: string;
  city: string;
} {
  let rawProfile: string | null = null;
  let profile: { fullName?: string; dateOfBirth?: string; city?: string } = {};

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
  const dbOrLocalCity = user?.city || profile.city;
  const hasAnyStoredSource = Boolean(rawProfile || user?.dateOfBirth || user?.city);

  return {
    fullName: user?.fullName || profile.fullName || 'Priya Sharma',
    dob: normalizeDobToIso(dbOrLocalDob) || (!hasAnyStoredSource ? '1995-05-14' : ''),
    city: dbOrLocalCity || (!hasAnyStoredSource ? 'Bengaluru' : ''),
  };
}

export const Consultations: React.FC = () => {
  const { user } = useAuth();
  const storageKey = `divine_student_next_consultation_${(user?.email || 'guest').toLowerCase()}`;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState<ConsultationsView>('overview');

  const [nextSession, setNextSession] = useState<NextSessionState>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return DEFAULT_NEXT_SESSION;
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextSession));
    } catch {
      // ignore storage errors
    }
  }, [nextSession, storageKey]);

  // Multi-step booking state (Choose Type -> Date & Time -> Your Details -> Review & Pay -> Payment Done)
  const [selectedType, setSelectedType] = useState<ConsultationTypeItem>(CONSULTATION_CATALOG[0]);
  const [bookDate, setBookDate] = useState('2026-11-02');
  const [calendarYear, setCalendarYear] = useState(2026);
  const [calendarMonth, setCalendarMonth] = useState(10); // 0-indexed: 10 = November 2026
  const [hasPickedDateTime, setHasPickedDateTime] = useState(false);
  const [selectedStartSlot, setSelectedStartSlot] = useState('3:00 PM');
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
  const [birthTimeInput, setBirthTimeInput] = useState('');
  const [birthTimeFocused, setBirthTimeFocused] = useState(false);
  const [birthPlaceInput, setBirthPlaceInput] = useState(
    () => getStudentAutofillDefaults(user).city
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

  // Modals for Next Session & Past Sessions
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(nextSession.isoDate);
  const [rescheduleSlot, setRescheduleSlot] = useState(nextSession.timeRange);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showJoinInfoModal, setShowJoinInfoModal] = useState(false);
  const [activeSummary, setActiveSummary] = useState<PastSessionItem | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<PastSessionItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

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
    } else {
      const defaults = getStudentAutofillDefaults(user);
      setStudentNameInput(defaults.fullName);
      setDobInput(defaults.dob);
      setBirthPlaceInput(defaults.city);
    }
  };

  // Opens Step 1: Choose Type Page
  const startBookingFlow = (item?: ConsultationTypeItem) => {
    const defaults = getStudentAutofillDefaults(user);
    setSelectedType(item || CONSULTATION_CATALOG[0]);
    setHasPickedDateTime(false);
    setCalendarYear(2026);
    setCalendarMonth(10);
    setBookDate('2026-11-02');
    setSelectedStartSlot('3:00 PM');
    setBookFormat('Google Meet video call');
    setBookingFor('Myself');
    setStudentNameInput(defaults.fullName);
    setDobInput(defaults.dob);
    setDobFocused(false);
    setBirthTimeInput('');
    setBirthTimeFocused(false);
    setBirthPlaceInput(defaults.city);
    setPartnerNameInput('');
    setPartnerDobInput('');
    setPartnerDobFocused(false);
    setBookNotes('');
    setBookingLanguage('English');
    setView('step_type');
  };

  // Completes booking -> launches Razorpay Test Mode (or fallback) -> updates Next Session + opens Payment Done Page
  const handleCompletePayment = () => {
    const finishBooking = (receiptId: string) => {
      const { weekday, day, month } = parseDateParts(bookDate);
      const dateTimeDisplay = `${formatReadableDate(bookDate)}, ${bookSlot}`;
      setNextSession({
        id: `sess-${Date.now()}`,
        title: selectedType.title,
        weekday,
        day,
        month,
        isoDate: bookDate,
        timeRange: bookSlot,
        format: bookFormat,
        statusLabel: 'Pending confirmation',
        isCancelled: false,
        checklist: selectedType.checklist,
        meetUrl: 'https://meet.google.com/new',
      });
      setPaymentDoneData({
        title: selectedType.title,
        dateTimeDisplay,
        isoDate: bookDate,
        receiptId,
        email: user?.email || 'priya.sharma@gmail.com',
      });
      setView('payment_done');
    };

    openRazorpayCheckout({
      amount: selectedType.totalPrice,
      title: selectedType.title,
      description: `${selectedType.durationMins} min consultation`,
      studentName: studentNameInput || user?.fullName || 'Student',
      studentEmail: user?.email || '',
      studentPhone: user?.phoneNumber || '',
      onSuccess: ({ paymentId }) => {
        finishBooking(paymentId || `INV-${Math.floor(2000 + Math.random() * 7999)}`);
      },
      onFailure: (msg) => {
        if (msg && msg !== 'Payment window closed.') {
          showToast(msg);
        }
      },
    });
  };

  const handleConfirmReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    const { weekday, day, month } = parseDateParts(rescheduleDate);
    setNextSession((prev) => ({
      ...prev,
      weekday,
      day,
      month,
      isoDate: rescheduleDate,
      timeRange: rescheduleSlot,
      statusLabel: 'Confirmed by Teejaswinni',
      isCancelled: false,
    }));
    setShowRescheduleModal(false);
    showToast(`Session rescheduled to ${weekday} ${day} ${month}, ${rescheduleSlot}.`);
  };

  const handleConfirmCancel = () => {
    setNextSession((prev) => ({
      ...prev,
      statusLabel: 'Cancelled',
      isCancelled: true,
    }));
    setShowCancelModal(false);
    showToast('Your consultation has been cancelled.');
  };

  const handleAddToCalendar = (titleText: string, isoDate: string, detailsText: string) => {
    const cleanDate = isoDate.replace(/-/g, '');
    const title = encodeURIComponent(`${titleText} with Teejaswinni`);
    const details = encodeURIComponent(detailsText);
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&dates=${cleanDate}T093000Z/${cleanDate}T101500Z`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const filteredCatalog = CONSULTATION_CATALOG.filter((item) =>
    item.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const freeChangeCutoff = `${addDaysLabel(nextSession.isoDate)}, 4 PM`;
  const activeStepIndex = BOOKING_STEPS.findIndex((s) => s.key === view);
  const isBookingWizard = activeStepIndex !== -1;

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
          <div className="rounded-[14px] bg-[#e7f6ec] border border-[#1f7a45]/20 text-[#1f7a45] px-4 py-2.5 text-[14px] font-bold flex items-center justify-between">
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="bg-transparent border-0 text-[#1f7a45] font-bold cursor-pointer p-0"
            >
              ✕
            </button>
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

              <button
                type="button"
                onClick={() =>
                  handleAddToCalendar(
                    paymentDoneData.title,
                    paymentDoneData.isoDate,
                    `Scheduled consultation (${paymentDoneData.dateTimeDisplay})`
                  )
                }
                className="h-[44px] px-[18px] rounded-full bg-transparent border border-[#7a5aa6] text-[#7a5aa6] hover:bg-[#f3ebf8]/50 font-bold text-[15px] inline-flex items-center justify-center gap-[8px] cursor-pointer transition-colors"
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
            </div>

            <p className="text-[13px] leading-[15.2px] text-[#8a7e96] m-0">
              Receipt {paymentDoneData.receiptId} has been emailed to {paymentDoneData.email}.
            </p>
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
                      {CONSULTATION_CATALOG.map((item) => {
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

                  const canGoPrev = calendarYear > 2026 || calendarMonth > 9;
                  const canGoNext = calendarYear < 2027 || (calendarYear === 2026 && calendarMonth < 10);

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
                              const status = getDayAvailability(calendarYear, calendarMonth, dayNum);
                              const isSelected = bookDate === iso;
                              const isUnavailable = status === 'unavailable';

                              return (
                                <button
                                  key={iso}
                                  type="button"
                                  disabled={isUnavailable}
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

                          {[
                            { label: 'Morning', slots: MORNING_SLOTS },
                            { label: 'Afternoon', slots: AFTERNOON_SLOTS },
                            { label: 'Evening', slots: EVENING_SLOTS },
                          ].map((group) => (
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
                          ))}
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
                            onFocus={() => setDobFocused(true)}
                            onBlur={() => setDobFocused(false)}
                            onChange={(e) => setDobInput(e.target.value)}
                            placeholder="DD/MM/YYYY"
                            className="w-full h-[clamp(42px,39.5px_+_0.59vw,48px)] rounded-[12px] bg-white border border-[#e6d9c6] px-[14px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                          />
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
                                onFocus={() => setPartnerDobFocused(true)}
                                onBlur={() => setPartnerDobFocused(false)}
                                onChange={(e) => setPartnerDobInput(e.target.value)}
                                placeholder="DD/MM/YYYY"
                                className="w-full h-[clamp(42px,39.5px_+_0.59vw,48px)] rounded-[12px] bg-white border border-[#e6d9c6] px-[14px] text-[clamp(14px,13.37px_+_0.15vw,15.5px)] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                              />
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

                    <p className="text-[13px] text-[#8a7e96] m-0">
                      Free to reschedule or cancel up to 24 hours before your scheduled time.
                    </p>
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
                      setHasPickedDateTime(true);
                      setView('step_details');
                    } else if (view === 'step_details') setView('step_review');
                    else if (view === 'step_review') handleCompletePayment();
                  }}
                  className="w-full h-[50px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15.5px] flex items-center justify-center border-0 cursor-pointer transition-colors"
                >
                  <span>
                    {view === 'step_review'
                      ? `Pay ${selectedType.priceDisplay} & confirm`
                      : view === 'step_details'
                        ? 'Review booking'
                        : 'Continue'}
                  </span>
                </button>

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

            {/* Row 2: YOUR NEXT SESSION & PAST SESSIONS */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-[clamp(14px,11.5px_+_0.59vw,20px)] items-start">
              {/* Left Card: YOUR NEXT SESSION */}
              <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(14px,11.5px_+_0.59vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[clamp(12px,11.1px_+_0.2vw,14px)]">
                <p className="text-[12.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0 leading-[14.4px]">
                  YOUR NEXT SESSION
                </p>

                {/* Session Summary Header */}
                <div className="flex items-center gap-[clamp(12px,10.3px_+_0.4vw,16px)]">
                  <span className="w-[clamp(56px,51.8px_+_0.98vw,66px)] min-h-[56.8px] py-[6px] rounded-[14px] bg-[#fde7f1] text-center shrink-0 flex flex-col items-center justify-center">
                    <span className="text-[12px] font-bold tracking-[1px] text-[#a33a6b] leading-[14.4px] uppercase block">
                      {nextSession.weekday}
                    </span>
                    <span className="text-[clamp(22px,19.48px_+_0.59vw,28px)] font-black leading-none text-[#3d2352] block my-[2px]">
                      {nextSession.day}
                    </span>
                    <span className="text-[12px] text-[#8a7e96] leading-[14.4px] uppercase block">
                      {nextSession.month}
                    </span>
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-lato font-black text-[clamp(17.5px,16.03px_+_0.34vw,21px)] leading-[1.25] text-[#3d2352] m-0">
                      {nextSession.title}
                    </h3>
                    <p className="text-[clamp(13px,12.37px_+_0.15vw,14.5px)] leading-[1.35] text-[#5d4d6e] mt-[4px] mb-0">
                      {nextSession.timeRange} · {nextSession.format}
                    </p>

                    {nextSession.isCancelled ? (
                      <p className="mt-[6px] mb-0 inline-flex items-center gap-[6px] bg-red-50 text-[#b42318] rounded-full px-[10px] py-[3px] text-[12.5px] font-bold leading-[14.4px]">
                        <span>Cancelled</span>
                      </p>
                    ) : (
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
                        <span>{nextSession.statusLabel}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center gap-[10px]">
                  <button
                    type="button"
                    onClick={() => setShowJoinInfoModal(true)}
                    disabled={nextSession.isCancelled}
                    className="h-[44px] px-[22px] rounded-full bg-[#7a5aa6] opacity-55 hover:opacity-75 text-white font-bold text-[15px] inline-flex items-center justify-center gap-[8px] border-0 cursor-pointer transition-opacity disabled:cursor-not-allowed"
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
                      <rect x="3.5" y="6" width="12.5" height="12" rx="3" />
                      <path d="m16 10.5 4.5-2.5v8L16 13.5" />
                    </svg>
                    <span>Join call</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleAddToCalendar(
                        nextSession.title,
                        nextSession.isoDate,
                        `One-on-one session (${nextSession.timeRange}) · ${nextSession.format}`
                      )
                    }
                    disabled={nextSession.isCancelled}
                    className="h-[44px] px-[18px] rounded-full bg-transparent border border-[#7a5aa6] text-[#7a5aa6] hover:bg-[#f3ebf8]/50 font-bold text-[15px] inline-flex items-center justify-center gap-[8px] cursor-pointer transition-colors disabled:opacity-50"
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

                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleDate(nextSession.isoDate);
                      setRescheduleSlot(nextSession.timeRange);
                      setShowRescheduleModal(true);
                    }}
                    className="h-[44px] px-[6px] text-[#7a5aa6] hover:underline font-bold text-[14.5px] bg-transparent border-0 cursor-pointer"
                  >
                    Reschedule
                  </button>

                  {!nextSession.isCancelled && (
                    <button
                      type="button"
                      onClick={() => setShowCancelModal(true)}
                      className="h-[44px] px-[6px] text-[#b42318] hover:underline font-bold text-[14.5px] bg-transparent border-0 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                {/* Rule Note */}
                <p className="text-[13px] leading-[15.2px] text-[#8a7e96] m-0">
                  The Join button turns on 10 minutes before. Free to reschedule or cancel until{' '}
                  {freeChangeCutoff}.
                </p>

                {/* Checklist Callout */}
                <div className="bg-[#fbf3e4] rounded-[14px] py-[clamp(12px,11.1px_+_0.2vw,14px)] px-[clamp(12px,10.3px_+_0.4vw,16px)]">
                  <p className="text-[14.5px] font-black leading-[17.6px] text-[#3d2352] mt-0 mb-[6px]">
                    Before your session
                  </p>
                  <ul className="pl-[20px] m-0 text-[clamp(13px,12.58px_+_0.1vw,14px)] leading-[1.7] text-[#4a3a5a] list-disc">
                    {nextSession.checklist.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* Right Card: PAST SESSIONS */}
              <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(14px,11.5px_+_0.59vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[12px]">
                <p className="text-[12.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0 leading-[14.4px]">
                  PAST SESSIONS
                </p>

                {PAST_SESSIONS.map((session) => (
                  <div
                    key={session.id}
                    className="pb-[12px] border-b border-[#efe4d2] flex flex-col gap-[8px]"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-[10px] gap-y-[2px]">
                      <strong className="text-[clamp(14.5px,14.08px_+_0.1vw,15.5px)] font-bold text-[#3d2352] leading-[18.4px]">
                        {session.title}
                      </strong>
                      <span className="text-[13px] text-[#8a7e96] leading-[18.4px]">
                        {session.dateLabel}
                      </span>
                    </div>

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

                      <button
                        type="button"
                        onClick={() => setActiveInvoice(session)}
                        className="text-[14px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                      >
                        Invoice
                      </button>
                    </div>
                  </div>
                ))}

                <p className="text-[13.5px] leading-[20.925px] text-[#5d4d6e] m-0">
                  Summaries from Teejaswinni stay here, so you can come back to her guidance
                  anytime.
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
      {showRescheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <h3 className="font-lato font-black text-[20px] m-0">
                Reschedule {nextSession.title}
              </h3>
              <button
                type="button"
                onClick={() => setShowRescheduleModal(false)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmReschedule} className="mt-4 flex flex-col gap-3.5">
              <div>
                <label className="block text-[13.5px] font-bold text-[#3d2352] mb-1.5">
                  New date
                </label>
                <input
                  type="date"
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
                  value={rescheduleSlot}
                  onChange={(e) => setRescheduleSlot(e.target.value)}
                  className="w-full h-[44px] rounded-full bg-[#faf5ec] border border-[#efe4d2] px-4 text-[14px] text-[#3d2352] outline-none"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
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
                  className="px-6 h-[42px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
                >
                  Save new time
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Cancel Confirmation */}
      {showCancelModal && (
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
      {showJoinInfoModal && (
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
      {activeSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#efe4d2]">
              <div>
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
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3.5 text-[14px]">
              <div className="rounded-[12px] bg-[#f3ebf8] px-3.5 py-2.5 text-[#5a2b6b] font-bold">
                {activeSummary.summary.keyNumbers}
              </div>

              <p className="text-[#4a3a5a] leading-[1.6] m-0">{activeSummary.summary.notes}</p>

              <div className="rounded-[14px] bg-[#fbf3e4] px-4 py-3">
                <p className="font-black text-[#3d2352] mt-0 mb-1.5">Recommended guidance</p>
                <ul className="pl-5 m-0 text-[#4a3a5a] leading-[1.65] list-disc">
                  {activeSummary.summary.actionSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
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
      {activeInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#efe4d2]">
              <div>
                <p className="text-[11.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0">
                  PAYMENT RECEIPT
                </p>
                <h3 className="font-lato font-black text-[20px] text-[#3d2352] mt-1 mb-0">
                  {activeInvoice.invoiceId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 text-[14px]">
              <div className="flex justify-between">
                <span className="text-[#8a7e96]">Student</span>
                <span className="font-bold text-[#3d2352]">{user?.fullName || 'Priya Sharma'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a7e96]">Session</span>
                <span className="font-bold text-[#3d2352]">{activeInvoice.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a7e96]">Date</span>
                <span>{activeInvoice.dateLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a7e96]">Duration</span>
                <span>{activeInvoice.durationMins} minutes</span>
              </div>
              <div className="flex justify-between pt-2.5 mt-1 border-t border-[#efe4d2] text-[15.5px] font-black text-[#3d2352]">
                <span>Total Paid</span>
                <span>{activeInvoice.priceDisplay}</span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 h-[40px] rounded-full border border-[#7a5aa6] bg-white text-[#7a5aa6] font-bold text-[14px] cursor-pointer"
              >
                Print receipt
              </button>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
