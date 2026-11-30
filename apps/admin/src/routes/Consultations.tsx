import React, { useState, useMemo, useRef } from 'react';
import { AdminSidebar } from '../components/AdminSidebar';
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

function calculateTopPx(timeStr: string): number {
  const clean = timeStr.trim().toUpperCase();
  const match = clean.match(/(\d+)(?::(\d+))?\s*(AM|PM)?/);
  if (!match) return 232;
  let hour = parseInt(match[1], 10);
  const minute = match[2] ? parseInt(match[2], 10) : 0;
  const period = match[3] || (hour >= 9 && hour < 12 ? 'AM' : 'PM');

  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;

  const hourOffset = hour - 9;
  const minuteOffset = minute / 60;
  const totalHours = Math.max(0, Math.min(11, hourOffset + minuteOffset));
  return Math.round(totalHours * 58);
}

export const Consultations: React.FC = () => {
  const { toggleMobile } = useSidebar();

  // Today reference
  const todayStr = useMemo(() => toLocalDateString(new Date()), []);

  // --- Data State ---
  const [sessions, setSessions] = useState<ConsultationSession[]>(() =>
    loadSessionsFromStorage()
  );
  const [requests, setRequests] = useState<ConsultationRequest[]>(() =>
    loadRequestsFromStorage()
  );
  const [prices, setPrices] = useState<CategoryPriceConfig[]>(() =>
    loadPricesFromStorage()
  );

  // Active Category Filter
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Currently Selected Session for Inspector Card
  const [selectedSessionId, setSelectedSessionId] = useState<string>('cs-cur-1'); // Default: Ananya Rao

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

  // New Booking Form State
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newCategory, setNewCategory] = useState<ConsultationSession['category']>('Love');
  const [newBookingDate, setNewBookingDate] = useState<string>(todayStr);
  const [newTime, setNewTime] = useState('1:00 PM');
  const [newDuration, setNewDuration] = useState('45 min');
  const [newFee, setNewFee] = useState('₹2,499');
  const [newQuestion, setNewQuestion] = useState('');

  // Reschedule Form State
  const [rescheduleDateOnly, setRescheduleDateOnly] = useState<string>(todayStr);
  const [rescheduleTimeSlot, setRescheduleTimeSlot] = useState<string>('5:30 PM');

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
    if (!newBookingDate) return { dayLabel: '', isSunday: false, isPast: false };
    const parts = newBookingDate.split('-').map(Number);
    const chosen = new Date(parts[0], parts[1] - 1, parts[2]);
    const dayIdx = chosen.getDay();
    const todayZero = new Date();
    todayZero.setHours(0, 0, 0, 0);
    return {
      dayLabel: `${DAY_NAMES[dayIdx]}, ${chosen.getDate()} ${MONTH_NAMES[chosen.getMonth()]}`,
      isSunday: dayIdx === 0,
      isPast: chosen < todayZero,
    };
  }, [newBookingDate]);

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
  }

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
      const isDayOff = key === 'SUN';

      return {
        key,
        label: key,
        date: String(d.getDate()),
        fullDate: toLocalDateString(d),
        dateObj: d,
        isToday,
        isPast,
        isDayOff,
      };
    });
  }, [currentDate]);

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

  const handleSlotClick = (dayDateStr: string, hourStr: string, isPastDay: boolean) => {
    if (isPastDay) {
      showToast('Cannot book consultations for past dates.');
      return;
    }
    setNewBookingDate(dayDateStr);
    setNewTime(hourStr);
    setIsBookingModalOpen(true);
  };

  // Hours: 9 AM to 8 PM (12 markers, each 58px)
  const HOURS = [
    '9 AM',
    '10 AM',
    '11 AM',
    '12 PM',
    '1 PM',
    '2 PM',
    '3 PM',
    '4 PM',
    '5 PM',
    '6 PM',
    '7 PM',
    '8 PM',
  ];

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
    // Extract or default to today/future date
    const now = new Date();
    const dayIdx = now.getDay();
    const dayKey = DAY_KEYS[dayIdx];
    const dayName = DAY_NAMES[dayIdx];
    const monthName = MONTH_NAMES[now.getMonth()];
    const dayNum = String(now.getDate());

    const newSession: ConsultationSession = {
      id: `cs-${Date.now()}`,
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
      day: dayKey,
      date: dayNum,
      fullDate: todayStr,
      time: req.timeSlot.includes('4:00 PM') ? '4 PM' : '11 AM',
      timeDisplay: `${dayName} ${dayNum} ${monthName} · ${req.timeSlot.includes('4:00 PM') ? '4:00 PM' : '11:00 AM'}`,
      duration: '45 min',
      format: 'Video call',
      fee: req.fee,
      paymentStatus: 'paid',
      status: 'confirmed',
      question: req.question,
      topPx: req.timeSlot.includes('4:00 PM') ? 406 : 116,
      heightPx: 41,
    };

    const updatedSessions = [...sessions, newSession];
    const updatedRequests = requests.filter((r) => r.id !== req.id);

    setSessions(updatedSessions);
    setRequests(updatedRequests);
    saveSessionsToStorage(updatedSessions);
    saveRequestsToStorage(updatedRequests);
    setSelectedSessionId(newSession.id);

    showToast(`Confirmed consultation with ${req.clientName}! Added to calendar.`);
  };

  const handleDeclineRequest = (id: string, name: string) => {
    if (confirm(`Decline and dismiss consultation request from ${name}?`)) {
      const updated = requests.filter((r) => r.id !== id);
      setRequests(updated);
      saveRequestsToStorage(updated);
      showToast(`Declined request from ${name}.`);
    }
  };

  const handleSaveReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleRequest) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!rescheduleDateOnly) {
      alert('Please select a date.');
      return;
    }

    const parts = rescheduleDateOnly.split('-').map(Number);
    const chosenDate = new Date(parts[0], parts[1] - 1, parts[2]);
    chosenDate.setHours(0, 0, 0, 0);

    // STRICT VALIDATION: Cannot suggest past dates
    if (chosenDate < today) {
      alert('Cannot suggest a past date. Please select today or a future date.');
      return;
    }

    const dayIdx = chosenDate.getDay();
    const dayName = DAY_NAMES[dayIdx];
    const monthName = MONTH_NAMES[chosenDate.getMonth()];
    const formattedProposal = `${dayName} ${chosenDate.getDate()} ${monthName} · ${rescheduleTimeSlot}`;

    showToast(`Proposed new time "${formattedProposal}" sent to ${rescheduleRequest.clientName} via WhatsApp!`);
    setRescheduleRequest(null);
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

    const dayIdx = chosenDate.getDay();
    const dayKey = DAY_KEYS[dayIdx];
    const dayName = DAY_NAMES[dayIdx];
    const monthName = MONTH_NAMES[chosenDate.getMonth()];
    const dayNum = String(chosenDate.getDate());

    const calculatedTop = calculateTopPx(newTime);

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
      paymentStatus: 'paid',
      status: 'confirmed',
      question: newQuestion.trim() || 'One-on-one numerology chart consultation.',
      topPx: calculatedTop,
      heightPx: 41,
    };

    const updated = [...sessions, bookedSession];
    setSessions(updated);
    saveSessionsToStorage(updated);
    setSelectedSessionId(bookedSession.id);
    // Shift calendar to the week of the booked session so it is immediately visible
    setCurrentDate(chosenDate);
    setIsBookingModalOpen(false);
    showToast(`Booked consultation for "${newClientName.trim()}" on ${dayName} ${dayNum} ${monthName}!`);

    // Reset form
    setNewClientName('');
    setNewClientPhone('');
    setNewClientEmail('');
    setNewQuestion('');
    setNewBookingDate(todayStr);
  };

  const handleSavePrices = (e: React.FormEvent) => {
    e.preventDefault();
    savePricesToStorage(prices);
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
            <button
              type="button"
              onClick={() => setIsAvailabilityModalOpen(true)}
              className="border border-white/20 hover:border-[#fdd9a3]/60 bg-white/[0.04] hover:bg-white/[0.08] text-[#f3eefb] px-[clamp(0.75rem,0.6rem_+_0.4vw,1rem)] py-[clamp(0.4rem,0.35rem_+_0.2vw,0.55rem)] rounded-full text-[clamp(0.72rem,0.68rem_+_0.15vw,0.8125rem)] font-semibold transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2"
            >
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#fdd9a3] stroke-[1.8] shrink-0" />
              <span className="truncate">Availability & prices</span>
            </button>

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
                      className={`px-[clamp(8px,6px_+_0.3vw,12px)] py-1 rounded-full transition-all cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                        isActive
                          ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-sm'
                          : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#f3eefb]'
                      }`}
                    >
                      {cat !== 'All' && (
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            cat === 'Love'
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

            {/* Timetable Viewport (Horizontal Scrollable on mobile/tablet) */}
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
                          className={`text-center py-[clamp(4px,3px_+_0.2vw,6px)] rounded-[clamp(7px,6px_+_0.2vw,10px)] flex flex-col items-center justify-center transition-colors relative cursor-pointer ${
                            isSelected
                              ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm font-bold'
                              : day.isPast
                              ? 'text-[#b9addb]/60 bg-white/[0.015] hover:bg-white/[0.04]'
                              : 'text-[#f3eefb] hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="flex items-center gap-1">
                            <span
                              className={`text-[clamp(9.5px,9px_+_0.15vw,11px)] uppercase tracking-wider ${
                                isSelected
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
                            className={`font-serif text-[clamp(16px,15px_+_0.3vw,19px)] leading-tight ${
                              isSelected
                                ? 'text-[#3a2468] font-bold'
                                : day.isPast
                                ? 'text-[#f7d2a0]/60'
                                : 'text-[#f7d2a0]'
                            }`}
                          >
                            {day.date}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Timetable Grid Body (696px height = 12 markers * 58px) */}
                <div className="relative flex pt-1" style={{ height: '696px' }}>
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

                      return (
                        <div
                          key={`col-${day.key}-${day.fullDate}`}
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const clickY = e.clientY - rect.top;
                            const hourIdx = Math.max(0, Math.min(11, Math.floor(clickY / 58)));
                            const clickedHour = HOURS[hourIdx] || '1:00 PM';
                            handleSlotClick(day.fullDate, clickedHour, day.isPast);
                          }}
                          className={`relative h-full rounded-[8px] transition-colors group ${
                            day.isDayOff
                              ? 'border border-dashed border-white/10 flex items-center justify-center'
                              : day.isPast
                              ? 'border-l border-white/[0.03] bg-white/[0.008] cursor-not-allowed'
                              : 'border-l border-white/[0.04] hover:bg-white/[0.025] cursor-pointer'
                          }`}
                          style={
                            day.isDayOff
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
                            day.isPast
                              ? `${day.label} ${day.date} (Past Date - Booking disabled)`
                              : `Click to book a session on ${day.label} ${day.date}`
                          }
                        >
                          {/* Sunday: DAY OFF Label */}
                          {day.isDayOff && (
                            <div
                              className="text-[#b9addb]/60 text-[clamp(9.5px,9px_+_0.1vw,11px)] font-bold tracking-[4px] uppercase select-none pointer-events-none"
                              style={{ writingMode: 'vertical-rl' }}
                            >
                              DAY OFF
                            </div>
                          )}

                          {/* Today Current Time Red Indicator Line (~2:20 PM) - only shown when today is active */}
                          {day.isToday && isTodaySelected && (
                            <div
                              className="absolute inset-x-0 h-[2px] bg-[#ff6b6b] z-20 pointer-events-none"
                              style={{ top: '309px' }}
                            >
                              <div className="w-2.5 h-2.5 rounded-full bg-[#ff6b6b] -left-1 -top-[4px] absolute shadow" />
                            </div>
                          )}

                          {/* Placed Session Blocks */}
                          {daySessions.map((session) => {
                            const styles = getCategoryStyles(session.category);
                            const isSelected = selectedSession?.id === session.id;

                            return (
                              <div
                                key={session.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSessionClick(session.id);
                                }}
                                className={`absolute inset-x-0.5 rounded-[clamp(6px,5px_+_0.2vw,8px)] p-[clamp(4px,3px_+_0.2vw,6px)] transition-all cursor-pointer z-10 overflow-hidden flex flex-col justify-between leading-tight shadow-sm hover:scale-[1.03] active:scale-95 ${
                                  styles.bg
                                } ${styles.text} ${
                                  isSelected ? 'ring-2 ring-[#fdd9a3] shadow-lg scale-[1.02]' : ''
                                }`}
                                style={{
                                  top: `${session.topPx}px`,
                                  height: `${session.heightPx}px`,
                                }}
                                title={`${session.time} · ${session.clientName} (${session.category})`}
                              >
                                {/* Top: Time */}
                                <div className="text-[clamp(8.5px,8px_+_0.1vw,10px)] font-bold opacity-85 truncate">
                                  {session.time}
                                </div>

                                {/* Middle: Client Name */}
                                <div className="text-[clamp(10.5px,10px_+_0.15vw,12px)] font-bold truncate leading-snug">
                                  {session.clientName}
                                </div>

                                {/* Bottom: Category or Subtitle */}
                                {session.heightPx >= 45 && (
                                  <div className="text-[clamp(8.5px,8px_+_0.1vw,10px)] opacity-75 truncate">
                                    {session.subtitle || session.category}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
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
                          {/* Decline */}
                          <button
                            type="button"
                            onClick={() => handleDeclineRequest(req.id, req.clientName)}
                            className="text-[#ff8a8a] hover:bg-[#ff8a8a]/10 text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold px-[clamp(7px,6px_+_0.2vw,10px)] py-1 sm:py-1.5 rounded-full transition-colors cursor-pointer"
                          >
                            Decline
                          </button>

                          {/* Suggest new time */}
                          <button
                            type="button"
                            onClick={() => setRescheduleRequest(req)}
                            className="border border-white/20 hover:border-white/40 text-[#f3eefb] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold px-[clamp(8px,7px_+_0.3vw,12px)] py-1 sm:py-1.5 rounded-full transition-colors cursor-pointer"
                          >
                            Suggest new time
                          </button>

                          {/* Confirm */}
                          <button
                            type="button"
                            onClick={() => handleConfirmRequest(req)}
                            className="bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-bold px-[clamp(10px,8px_+_0.4vw,14px)] py-1 sm:py-1.5 rounded-full transition-all shadow-sm active:scale-95 cursor-pointer"
                          >
                            Confirm
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Card 2: SELECTED SESSION (Inspector) */}
            <section
              ref={selectedSessionRef}
              id="selected-session-card"
              className={`rounded-[clamp(12px,10px_+_0.5vw,18px)] border bg-white/[0.035] p-[clamp(0.75rem,0.55rem_+_0.7vw,1.25rem)] flex flex-col gap-[clamp(0.6rem,0.45rem_+_0.5vw,0.875rem)] shadow-[0_4px_24px_rgba(0,0,0,0.2)] scroll-mt-6 transition-all duration-500 ${
                highlightSelectedCard
                  ? 'border-[#fdd9a3] ring-2 ring-[#fdd9a3]/50 bg-white/[0.06] shadow-[0_0_25px_rgba(253,217,163,0.15)]'
                  : 'border-white/[0.12]'
              }`}
            >
              {/* Header Label */}
              <p className="text-[clamp(9.5px,9px_+_0.15vw,11px)] font-bold tracking-[2px] text-[#b9addb] uppercase m-0 leading-tight">
                SELECTED SESSION
              </p>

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
                  onClick={() => showToast(`Opened booking file for ${selectedSession.clientName}`)}
                  className="flex-1 h-[clamp(32px,30px_+_0.5vw,36px)] rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[#f3eefb] text-[clamp(11px,10.5px_+_0.1vw,12px)] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer px-[clamp(8px,6px_+_0.4vw,14px)]"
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

              {/* Category & Fee */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => {
                      const cat = e.target.value as ConsultationSession['category'];
                      setNewCategory(cat);
                      const matchingPrice = prices.find((p) => p.category === cat);
                      if (matchingPrice) setNewFee(`₹${matchingPrice.price}`);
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
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Fee</label>
                  <input
                    type="text"
                    value={newFee}
                    onChange={(e) => setNewFee(e.target.value)}
                    className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-white/[0.07] border border-white/20 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
              </div>

              {/* Date & Time Slot */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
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
                  {derivedDayInfo.isSunday && (
                    <p className="text-[10px] text-[#ffb480] m-0 font-medium leading-tight">
                      ⚠️ Sunday is usually marked as Day Off
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Time Slot</label>
                  <select
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-2.5 sm:px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-[#241748] border border-white/20 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                  >
                    <option value="9:00 AM">9:00 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="1:00 PM">1:00 PM</option>
                    <option value="2:00 PM">2:00 PM</option>
                    <option value="3:00 PM">3:00 PM</option>
                    <option value="4:00 PM">4:00 PM</option>
                    <option value="5:00 PM">5:00 PM</option>
                    <option value="6:00 PM">6:00 PM</option>
                    <option value="6:30 PM">6:30 PM</option>
                    <option value="7:00 PM">7:00 PM</option>
                  </select>
                </div>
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
                  className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  Confirm & Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Reschedule / Suggest New Time */}
      {rescheduleRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-[clamp(310px,94vw,440px)] rounded-[clamp(14px,12px_+_0.6vw,20px)] bg-[#1d143c] border border-[rgba(253,217,163,0.35)] shadow-2xl p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] space-y-[clamp(0.75rem,0.6rem_+_0.5vw,1rem)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <h3 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,20px)] text-[#f7d2a0] font-normal m-0 leading-tight">
                Suggest New Time
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleRequest(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReschedule} className="space-y-[clamp(0.6rem,0.45rem_+_0.4vw,0.875rem)]">
              <p className="text-[clamp(10.5px,10px_+_0.1vw,12px)] text-[#b9addb] m-0 leading-relaxed">
                Propose an alternate time slot for{' '}
                <strong className="text-white">{rescheduleRequest.clientName}</strong> (
                {rescheduleRequest.category}):
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Date *</label>
                  <input
                    type="date"
                    required
                    min={todayStr}
                    value={rescheduleDateOnly}
                    onChange={(e) => setRescheduleDateOnly(e.target.value)}
                    className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-[#241748] border border-white/20 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer [color-scheme:dark]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[clamp(10.5px,10px_+_0.1vw,12px)] font-semibold text-[#b9addb] block">Time Slot</label>
                  <select
                    value={rescheduleTimeSlot}
                    onChange={(e) => setRescheduleTimeSlot(e.target.value)}
                    className="w-full h-[clamp(34px,32px_+_0.4vw,40px)] px-2.5 sm:px-3 rounded-[clamp(8px,7px_+_0.2vw,12px)] bg-[#241748] border border-white/20 text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                  >
                    <option value="9:00 AM">9:00 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="1:00 PM">1:00 PM</option>
                    <option value="2:00 PM">2:00 PM</option>
                    <option value="3:00 PM">3:00 PM</option>
                    <option value="4:00 PM">4:00 PM</option>
                    <option value="5:00 PM">5:00 PM</option>
                    <option value="5:30 PM">5:30 PM</option>
                    <option value="6:00 PM">6:00 PM</option>
                    <option value="6:30 PM">6:30 PM</option>
                    <option value="7:00 PM">7:00 PM</option>
                  </select>
                </div>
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
                  className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-[clamp(10.5px,10px_+_0.1vw,12px)] font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  Send Proposal
                </button>
              </div>
            </form>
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
