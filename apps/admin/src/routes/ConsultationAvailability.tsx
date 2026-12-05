import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { useSidebar } from '../context/SidebarContext';
import { AdminService } from '../services/admin.service';
import {
  DayAvailability,
  BlockedDateRange,
  BookingRulesConfig,
  ConsultationTypeDetail,
  loadAvailabilityFromStorage,
  saveAvailabilityToStorage,
  INITIAL_WEEKLY_HOURS,
  INITIAL_BLOCKED_DATES,
  INITIAL_BOOKING_RULES,
  INITIAL_CONSULTATION_TYPES,
} from '../data/initialAvailability';
import { savePricesToStorage } from '../data/initialConsultations';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Eye,
  Info,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';

const TIME_OPTIONS = [
  '8:00 AM',
  '8:30 AM',
  '9:00 AM',
  '9:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '3:30 PM',
  '4:00 PM',
  '4:30 PM',
  '5:00 PM',
  '5:30 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
];

const DURATION_OPTIONS = [
  { label: '30 min', val: 30 },
  { label: '45 min', val: 45 },
  { label: '60 min', val: 60 },
  { label: '90 min', val: 90 },
];

function timeToMinutes(t: string): number {
  const parts = t.trim().split(' ');
  if (parts.length < 2) return 0;
  const [hStr, mStr] = parts[0].split(':');
  let h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10) || 0;
  const isPM = parts[1].toUpperCase() === 'PM';
  if (isPM && h !== 12) h += 12;
  if (!isPM && h === 12) h = 0;
  return h * 60 + m;
}

export const ConsultationAvailability: React.FC = () => {
  const { toggleMobile } = useSidebar();

  // Load persisted settings or defaults
  const [weeklyHours, setWeeklyHours] = useState<DayAvailability[]>(() => {
    return loadAvailabilityFromStorage().weeklyHours;
  });

  const [blockedDates, setBlockedDates] = useState<BlockedDateRange[]>(() => {
    return loadAvailabilityFromStorage().blockedDates;
  });

  const [bookingRules, setBookingRules] = useState<BookingRulesConfig>(() => {
    return loadAvailabilityFromStorage().bookingRules;
  });

  const [consultationTypes, setConsultationTypes] = useState<ConsultationTypeDetail[]>(() => {
    return loadAvailabilityFromStorage().consultationTypes;
  });

  // Track if changes are unsaved
  const [isDirty, setIsDirty] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New blocked date form
  const [newReason, setNewReason] = useState('');
  const [newFromDate, setNewFromDate] = useState('');
  const [newToDate, setNewToDate] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Compute total weekly hours dynamically
  const totalWeeklyHours = useMemo(() => {
    let totalMinutes = 0;
    weeklyHours.forEach((d) => {
      if (d.enabled) {
        d.ranges.forEach((r) => {
          const start = timeToMinutes(r.from);
          const end = timeToMinutes(r.to);
          if (end > start) {
            totalMinutes += end - start;
          }
        });
      }
    });
    const hours = (totalMinutes / 60).toFixed(1);
    return hours.endsWith('.0') ? hours.slice(0, -2) : hours;
  }, [weeklyHours]);

  // Handler: toggle day enabled/disabled
  const handleToggleDay = (dayIndex: number) => {
    setWeeklyHours((prev) => {
      const updated = [...prev];
      const target = { ...updated[dayIndex] };
      target.enabled = !target.enabled;
      if (target.enabled && target.ranges.length === 0) {
        target.ranges = [{ id: `${target.day.toLowerCase()}-${Date.now()}`, from: '10:00 AM', to: '1:00 PM' }];
      }
      updated[dayIndex] = target;
      return updated;
    });
    setIsDirty(true);
  };

  // Helper: check if [fromMin, toMin] overlaps any other range in the same day
  const hasOverlapWithOthers = (
    ranges: DayAvailability['ranges'],
    ignoreIdx: number,
    fromMin: number,
    toMin: number
  ) =>
    ranges.some((r, idx) => {
      if (idx === ignoreIdx) return false;
      const rStart = timeToMinutes(r.from);
      const rEnd = timeToMinutes(r.to);
      return fromMin < rEnd && toMin > rStart;
    });

  // Handler: update a time range (prevents invalid or overlapping ranges)
  const handleUpdateRange = (dayIndex: number, rangeIndex: number, field: 'from' | 'to', val: string) => {
    const targetDay = weeklyHours[dayIndex];
    const currentRange = targetDay.ranges[rangeIndex];
    const nextFrom = field === 'from' ? val : currentRange.from;
    let nextTo = field === 'to' ? val : currentRange.to;

    const fromMin = timeToMinutes(nextFrom);
    let toMin = timeToMinutes(nextTo);

    if (field === 'from' && toMin <= fromMin) {
      const nextValidTo = TIME_OPTIONS.find((opt) => {
        const optMin = timeToMinutes(opt);
        return optMin > fromMin && !hasOverlapWithOthers(targetDay.ranges, rangeIndex, fromMin, optMin);
      });
      if (!nextValidTo) {
        showToast('No valid non-overlapping end time available after this start time.');
        return;
      }
      nextTo = nextValidTo;
      toMin = timeToMinutes(nextTo);
    }

    if (toMin <= fromMin) {
      showToast('End time must be after start time.');
      return;
    }

    if (hasOverlapWithOthers(targetDay.ranges, rangeIndex, fromMin, toMin)) {
      showToast('Time ranges on the same day cannot overlap.');
      return;
    }

    setWeeklyHours((prev) => {
      const updated = [...prev];
      const dayCopy = { ...updated[dayIndex] };
      const updatedRanges = [...dayCopy.ranges];
      updatedRanges[rangeIndex] = {
        ...updatedRanges[rangeIndex],
        from: nextFrom,
        to: nextTo,
      };
      dayCopy.ranges = updatedRanges;
      updated[dayIndex] = dayCopy;
      return updated;
    });
    setIsDirty(true);
  };

  // Handler: add another non-overlapping time range to a day
  const handleAddRange = (dayIndex: number) => {
    const targetDay = weeklyHours[dayIndex];
    let pickedFrom = '';
    let pickedTo = '';

    for (let i = 0; i < TIME_OPTIONS.length - 1; i++) {
      const candidateFrom = TIME_OPTIONS[i];
      const fromMin = timeToMinutes(candidateFrom);
      const isStartInsideExisting = targetDay.ranges.some((r) => {
        const rStart = timeToMinutes(r.from);
        const rEnd = timeToMinutes(r.to);
        return fromMin >= rStart && fromMin < rEnd;
      });
      if (isStartInsideExisting) continue;

      const candidateTo = TIME_OPTIONS.find((opt) => {
        const toMin = timeToMinutes(opt);
        return toMin > fromMin && !hasOverlapWithOthers(targetDay.ranges, -1, fromMin, toMin);
      });
      if (candidateTo) {
        pickedFrom = candidateFrom;
        pickedTo = candidateTo;
        break;
      }
    }

    if (!pickedFrom || !pickedTo) {
      showToast(`No non-overlapping time slots left for ${targetDay.day}.`);
      return;
    }

    setWeeklyHours((prev) => {
      const updated = [...prev];
      const dayCopy = { ...updated[dayIndex] };
      const newId = `${dayCopy.day.toLowerCase()}-${Date.now()}`;
      dayCopy.ranges = [...dayCopy.ranges, { id: newId, from: pickedFrom, to: pickedTo }];
      updated[dayIndex] = dayCopy;
      return updated;
    });
    setIsDirty(true);
  };

  // Handler: remove a time range
  const handleRemoveRange = (dayIndex: number, rangeIndex: number) => {
    setWeeklyHours((prev) => {
      const updated = [...prev];
      const targetDay = { ...updated[dayIndex] };
      const updatedRanges = targetDay.ranges.filter((_, idx) => idx !== rangeIndex);
      targetDay.ranges = updatedRanges;
      if (updatedRanges.length === 0) {
        targetDay.enabled = false;
      }
      updated[dayIndex] = targetDay;
      return updated;
    });
    setIsDirty(true);
  };

  // Handler: Copy Monday to all working days (Tue-Fri)
  const handleCopyMonday = () => {
    const monday = weeklyHours.find((d) => d.day === 'Monday');
    if (!monday) return;

    setWeeklyHours((prev) => {
      return prev.map((dayItem) => {
        if (['Tuesday', 'Wednesday', 'Thursday', 'Friday'].includes(dayItem.day)) {
          return {
            ...dayItem,
            enabled: monday.enabled,
            ranges: monday.ranges.map((r, idx) => ({
              id: `${dayItem.day.toLowerCase()}-${idx}-${Date.now()}`,
              from: r.from,
              to: r.to,
            })),
          };
        }
        return dayItem;
      });
    });
    setIsDirty(true);
    showToast('Copied Monday’s time ranges to Tuesday through Friday!');
  };

  // Handler: add blocked date
  const handleAddBlockedDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReason.trim()) {
      showToast('Please specify a reason for blocking dates.');
      return;
    }
    if (!newFromDate) {
      showToast('Please select a starting date.');
      return;
    }

    const fromParts = newFromDate.split('-').map(Number);
    const toParts = (newToDate || newFromDate).split('-').map(Number);
    const fromD = new Date(fromParts[0], fromParts[1] - 1, fromParts[2]);
    const toD = new Date(toParts[0], toParts[1] - 1, toParts[2]);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const fromStr = `${fromD.getDate()} ${months[fromD.getMonth()]} ${fromD.getFullYear()}`;
    const toStr = `${toD.getDate()} ${months[toD.getMonth()]} ${toD.getFullYear()}`;
    const displayRange = fromStr === toStr ? fromStr : `${fromStr} – ${toStr}`;

    const newBlock: BlockedDateRange = {
      id: `blk-${Date.now()}`,
      reason: newReason.trim(),
      displayRange,
      from: newFromDate,
      to: newToDate || newFromDate,
    };

    const nextBlocks = [...blockedDates, newBlock];
    setBlockedDates(nextBlocks);
    setNewReason('');
    setNewFromDate('');
    setNewToDate('');
    saveAvailabilityToStorage({ weeklyHours, blockedDates: nextBlocks, bookingRules, consultationTypes });
    AdminService.saveConsultationSettings({ blockedDates: nextBlocks }).catch((err) =>
      console.error('Failed to persist blocked dates to DB:', err)
    );
    showToast(`Blocked dates for "${newBlock.reason}" saved!`);
  };

  // Handler: remove blocked date
  const handleRemoveBlockedDate = (id: string, reason: string) => {
    const nextBlocks = blockedDates.filter((b) => b.id !== id);
    setBlockedDates(nextBlocks);
    saveAvailabilityToStorage({ weeklyHours, blockedDates: nextBlocks, bookingRules, consultationTypes });
    AdminService.saveConsultationSettings({ blockedDates: nextBlocks }).catch((err) =>
      console.error('Failed to persist blocked dates removal to DB:', err)
    );
    showToast(`Removed blocked dates for "${reason}".`);
  };

  // Handler: update consultation type
  const handleUpdateType = (
    id: string,
    field: 'onWebsite' | 'price' | 'lengthMin' | 'description',
    val: any
  ) => {
    setConsultationTypes((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: val } : t))
    );
    setIsDirty(true);
  };

  // Load availability & prices from PostgreSQL on mount
  useEffect(() => {
    let active = true;
    AdminService.getConsultationSettings()
      .then((dbSettings) => {
        if (!active || !dbSettings) return;
        if (Array.isArray(dbSettings.weeklyHours)) setWeeklyHours(dbSettings.weeklyHours);
        if (Array.isArray(dbSettings.blockedDates)) setBlockedDates(dbSettings.blockedDates);
        if (dbSettings.bookingRules && typeof dbSettings.bookingRules === 'object') {
          setBookingRules(dbSettings.bookingRules);
        }
        if (Array.isArray(dbSettings.categoryPrices) && dbSettings.categoryPrices.length > 0) {
          setConsultationTypes((prev) =>
            prev.map((baseItem) => {
              const found = dbSettings.categoryPrices.find(
                (p: any) =>
                  p.id === baseItem.id ||
                  String(p.category || '').toLowerCase() === baseItem.category.toLowerCase()
              );
              if (!found) return baseItem;
              return {
                ...baseItem,
                price: Number(found.price ?? baseItem.price),
                lengthMin: Number(found.lengthMin ?? found.durationMin ?? baseItem.lengthMin),
                onWebsite: found.onWebsite ?? found.active ?? baseItem.onWebsite,
                description: found.description ?? baseItem.description,
              };
            })
          );
        }
      })
      .catch((err) => console.error('Failed to load consultation settings from DB:', err));
    return () => {
      active = false;
    };
  }, []);

  // Save all settings to PostgreSQL + local storage
  const handleSaveAll = () => {
    const payload = {
      weeklyHours,
      blockedDates,
      bookingRules,
      consultationTypes,
    };

    saveAvailabilityToStorage(payload);

    // Also sync consultation prices with the existing Consultation view storage
    const syncPrices = consultationTypes.map((t) => ({
      category: t.category,
      price: t.price,
      durationMin: t.lengthMin,
      color: t.color,
      active: t.onWebsite,
    }));
    savePricesToStorage(syncPrices);

    AdminService.saveConsultationSettings({
      weeklyHours,
      blockedDates,
      bookingRules,
      categoryPrices: consultationTypes,
    }).catch((err) => console.error('Failed to save consultation settings to DB:', err));

    setIsDirty(false);
    showToast('All availability schedule, booking rules, and consultation prices saved to database!');
  };

  const nextOpenSlotPreview = useMemo(() => {
    const now = new Date();
    const noticeMatch = String(bookingRules.minimumNotice || '').match(/(\d+)/);
    const noticeHours = noticeMatch ? parseInt(noticeMatch[1], 10) : 0;
    const earliestMs = now.getTime() + noticeHours * 3600 * 1000;

    const advMatch = String(bookingRules.clientsCanBookUpTo || '').match(/(\d+)/);
    const advVal = advMatch ? parseInt(advMatch[1], 10) : 30;
    const maxDays = String(bookingRules.clientsCanBookUpTo || '').toLowerCase().includes('week')
      ? advVal * 7
      : String(bookingRules.clientsCanBookUpTo || '').toLowerCase().includes('month')
      ? advVal * 30
      : 60;

    const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let offset = 0; offset <= Math.min(maxDays, 90); offset++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const isBlocked = blockedDates.some((b) => iso >= b.from && iso <= b.to);
      if (isBlocked) continue;

      const dayAvail = weeklyHours.find((w) => w.day === DAY_NAMES[d.getDay()]);
      if (!dayAvail || !dayAvail.enabled || dayAvail.ranges.length === 0) continue;

      const sortedRanges = [...dayAvail.ranges].sort((a, b) => timeToMinutes(a.from) - timeToMinutes(b.from));
      for (const r of sortedRanges) {
        const sMin = timeToMinutes(r.from);
        const eMin = timeToMinutes(r.to);
        for (let m = sMin; m + 30 <= eMin; m += 15) {
          const slotMs = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60).getTime();
          if (slotMs >= earliestMs) {
            let h = Math.floor(m / 60) % 24;
            const min = m % 60;
            const period = h >= 12 ? 'PM' : 'AM';
            if (h === 0) h = 12;
            else if (h > 12) h -= 12;
            const timeLabel = `${h}:${String(min).padStart(2, '0')} ${period}`;
            return `${SHORT_DAYS[d.getDay()]} ${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}, ${timeLabel}`;
          }
        }
      }
    }
    return 'No open slots';
  }, [weeklyHours, blockedDates, bookingRules.minimumNotice, bookingRules.clientsCanBookUpTo]);

  // Discard all unsaved changes
  const handleDiscard = () => {
    const loaded = loadAvailabilityFromStorage();
    setWeeklyHours(loaded.weeklyHours);
    setBlockedDates(loaded.blockedDates);
    setBookingRules(loaded.bookingRules);
    setConsultationTypes(loaded.consultationTypes);
    setIsDirty(false);
    showToast('Changes discarded.');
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
      <div className="flex-1 flex flex-col gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] min-w-0 max-w-[1320px] w-full mx-auto pb-24">
        {/* Top Header Bar */}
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

            {/* Breadcrumb Path */}
            <div className="flex items-center gap-1.5 text-xs sm:text-sm text-[#b9addb] truncate">
              <Link to="/consultations" className="hover:text-[#fdd9a3] transition-colors">
                Consultations
              </Link>
              <span>/</span>
              <span className="text-[#fdd9a3] font-semibold truncate">Availability & prices</span>
            </div>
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
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-[#f3eefb] flex items-center justify-center transition-colors cursor-pointer relative shrink-0"
              title="Notifications"
            >
              <Clock className="w-4 h-4 text-[#b9addb]" />
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#7a4bcb] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-[#241d54]">
                2
              </span>
            </button>

            {/* Admin Profile Avatar */}
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-white/30 overflow-hidden shrink-0 cursor-pointer shadow-md bg-cover bg-center"
              style={{
                backgroundImage:
                  'url("https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80")',
              }}
              title="Teejaswinni (Admin)"
            />
          </div>
        </header>

        {/* Back Link & Title Header */}
        <div className="space-y-1.5 sm:space-y-2">
          <Link
            to="/consultations"
            className="inline-flex items-center gap-1.5 text-[clamp(11px,10.5px_+_0.15vw,12.5px)] font-bold text-[#b9addb] hover:text-[#fdd9a3] transition-colors uppercase tracking-[1.5px] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>BACK TO CONSULTATIONS</span>
          </Link>

          <div>
            <h1 className="font-serif text-[clamp(1.4rem,1.15rem_+_1vw,2.125rem)] font-normal text-[#f7d2a0] m-0 leading-tight">
              Availability & prices
            </h1>
            <p className="text-[clamp(11.5px,11px_+_0.15vw,13.5px)] text-[#b9addb] mt-1 mb-0 leading-relaxed max-w-2xl">
              Set when clients can book you, and what each consultation costs on the website.
            </p>
          </div>
        </div>

        {/* Main 2-Column Workspace Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_420px] 2xl:grid-cols-[1fr_460px] gap-[clamp(1rem,0.8rem_+_0.6vw,1.375rem)] items-start">
          {/* LEFT COLUMN: Settings Cards */}
          <div className="space-y-[clamp(1rem,0.8rem_+_0.6vw,1.375rem)] min-w-0">
            {/* Card 1: Weekly Hours */}
            <section className="rounded-[clamp(14px,12px_+_0.5vw,18px)] border border-white/[0.12] bg-white/[0.035] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] flex flex-col gap-4 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#fdd9a3]" />
                  <h2 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,20px)] font-normal text-[#f7d2a0] m-0">
                    Weekly hours
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#b9addb] bg-white/[0.06] px-3 py-1 rounded-full border border-white/10">
                  <span className="font-bold text-[#fdd9a3]">{totalWeeklyHours}</span>
                  <span>hours a week · India time (IST)</span>
                </div>
              </div>

              {/* Day by Day List */}
              <div className="space-y-3.5 divide-y divide-white/5">
                {weeklyHours.map((dayItem, dayIdx) => (
                  <div key={dayItem.day} className={`pt-3 first:pt-0 space-y-2.5`}>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      {/* Day Label with Toggle Switch */}
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleDay(dayIdx)}
                          className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer relative shrink-0 ${
                            dayItem.enabled ? 'bg-[#fdd9a3]' : 'bg-white/20'
                          }`}
                          aria-label={`Toggle ${dayItem.day}`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full bg-[#1b1238] transition-transform ${
                              dayItem.enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>

                        <span
                          className={`text-sm font-semibold select-none ${
                            dayItem.enabled ? 'text-[#f3eefb]' : 'text-[#b9addb]/50'
                          }`}
                        >
                          {dayItem.day}
                        </span>
                      </div>

                      {/* Monday Special Action: Copy Monday to all working days */}
                      {dayItem.day === 'Monday' && dayItem.enabled && (
                        <button
                          type="button"
                          onClick={handleCopyMonday}
                          className="flex items-center gap-1.5 text-xs text-[#fdd9a3] hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy Monday to all working days</span>
                        </button>
                      )}
                    </div>

                    {/* Day Content: Ranges or Day Off */}
                    {dayItem.enabled ? (
                      <div className="space-y-2 pl-12">
                        {dayItem.ranges.map((range, rangeIdx) => (
                          <div
                            key={range.id}
                            className="flex items-center gap-2 flex-wrap text-xs text-[#b9addb]"
                          >
                            {/* From Time Select */}
                            <div className="relative">
                              <select
                                value={range.from}
                                onChange={(e) =>
                                  handleUpdateRange(dayIdx, rangeIdx, 'from', e.target.value)
                                }
                                className="appearance-none bg-white/[0.08] hover:bg-white/[0.14] text-[#f3eefb] px-3 pr-7 py-1.5 rounded-lg border border-white/15 focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                              >
                                {TIME_OPTIONS.map((opt) => {
                                  const optMin = timeToMinutes(opt);
                                  const isBlockedFrom = dayItem.ranges.some((r, idx) => {
                                    if (idx === rangeIdx) return false;
                                    return optMin >= timeToMinutes(r.from) && optMin < timeToMinutes(r.to);
                                  });
                                  return (
                                    <option
                                      key={`from-${opt}`}
                                      value={opt}
                                      disabled={isBlockedFrom}
                                      className="bg-[#241748] disabled:text-white/30"
                                    >
                                      {opt}
                                    </option>
                                  );
                                })}
                              </select>
                              <ChevronDown className="w-3.5 h-3.5 text-[#b9addb] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>

                            <span className="text-[#b9addb]">to</span>

                            {/* To Time Select */}
                            <div className="relative">
                              <select
                                value={range.to}
                                onChange={(e) =>
                                  handleUpdateRange(dayIdx, rangeIdx, 'to', e.target.value)
                                }
                                className="appearance-none bg-white/[0.08] hover:bg-white/[0.14] text-[#f3eefb] px-3 pr-7 py-1.5 rounded-lg border border-white/15 focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                              >
                                {TIME_OPTIONS.map((opt) => {
                                  const optMin = timeToMinutes(opt);
                                  const fromMin = timeToMinutes(range.from);
                                  const isBlockedTo =
                                    optMin <= fromMin ||
                                    hasOverlapWithOthers(dayItem.ranges, rangeIdx, fromMin, optMin);
                                  return (
                                    <option
                                      key={`to-${opt}`}
                                      value={opt}
                                      disabled={isBlockedTo}
                                      className="bg-[#241748] disabled:text-white/30"
                                    >
                                      {opt}
                                    </option>
                                  );
                                })}
                              </select>
                              <ChevronDown className="w-3.5 h-3.5 text-[#b9addb] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>

                            {/* Remove range button */}
                            <button
                              type="button"
                              onClick={() => handleRemoveRange(dayIdx, rangeIdx)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#b9addb] hover:text-[#ff8a8a] hover:bg-white/[0.08] transition-colors cursor-pointer"
                              title="Remove time slot"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        {/* Add Another Time Range button */}
                        <button
                          type="button"
                          onClick={() => handleAddRange(dayIdx)}
                          className="flex items-center gap-1 text-xs text-[#fdd9a3] hover:text-white transition-colors cursor-pointer pt-0.5"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add another time range</span>
                        </button>
                      </div>
                    ) : (
                      <div className="pl-12 flex items-center gap-2 text-xs text-[#b9addb]/60">
                        <Moon className="w-3.5 h-3.5 text-[#b9addb]/40" />
                        <span>Day off. No bookings.</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Card 2: Holidays & Blocked Dates */}
            <section className="rounded-[clamp(14px,12px_+_0.5vw,18px)] border border-white/[0.12] bg-white/[0.035] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] flex flex-col gap-4 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
              {/* Header */}
              <div className="space-y-1 pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#fdd9a3]" />
                  <h2 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,20px)] font-normal text-[#f7d2a0] m-0">
                    Holidays & blocked dates
                  </h2>
                </div>
                <p className="text-xs text-[#b9addb] m-0">
                  Clients can’t book on these days. Existing bookings stay, so reschedule them if needed.
                </p>
              </div>

              {/* Blocked Dates List */}
              <div className="space-y-2">
                {blockedDates.length === 0 ? (
                  <p className="text-xs text-[#b9addb]/60 italic m-0 py-2">
                    No holidays or blocked dates configured.
                  </p>
                ) : (
                  blockedDates.map((block) => (
                    <div
                      key={block.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.04] border border-white/10"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#f3eefb] m-0 truncate">
                          {block.reason}
                        </p>
                        <p className="text-[11.5px] text-[#b9addb] m-0 mt-0.5">
                          {block.displayRange}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveBlockedDate(block.id, block.reason)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#b9addb] hover:text-[#ff8a8a] hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
                        title="Delete blocked date"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Add Block Form */}
              <form
                onSubmit={handleAddBlockedDate}
                className="pt-2 border-t border-white/10 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#b9addb] block">Reason</label>
                    <input
                      type="text"
                      required
                      value={newReason}
                      onChange={(e) => setNewReason(e.target.value)}
                      placeholder="e.g. Family function"
                      className="w-full h-9 px-3 rounded-xl bg-white/[0.07] border border-white/20 text-xs text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#b9addb] block">From</label>
                    <input
                      type="date"
                      required
                      value={newFromDate}
                      onChange={(e) => setNewFromDate(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl bg-[#241748] border border-white/20 text-xs text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer [color-scheme:dark]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#b9addb] block">To</label>
                    <input
                      type="date"
                      value={newToDate}
                      onChange={(e) => setNewToDate(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl bg-[#241748] border border-white/20 text-xs text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 bg-white/[0.08] hover:bg-white/[0.14] text-[#fdd9a3] hover:text-white px-4 py-2 rounded-full text-xs font-semibold border border-white/10 hover:border-[#fdd9a3]/40 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Block dates</span>
                  </button>
                </div>
              </form>
            </section>

            {/* Card 3: Booking Rules */}
            <section className="rounded-[clamp(14px,12px_+_0.5vw,18px)] border border-white/[0.12] bg-white/[0.035] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] flex flex-col gap-4 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
              {/* Header */}
              <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                <Sliders className="w-4 h-4 text-[#fdd9a3]" />
                <h2 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,20px)] font-normal text-[#f7d2a0] m-0">
                  Booking rules
                </h2>
              </div>

              {/* 4 Rules Form Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* 1. Break between sessions */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#b9addb] block">
                    Break between sessions
                  </label>
                  <div className="relative">
                    <select
                      value={bookingRules.breakBetweenSessions}
                      onChange={(e) => {
                        setBookingRules((prev) => ({ ...prev, breakBetweenSessions: e.target.value }));
                        setIsDirty(true);
                      }}
                      className="w-full appearance-none h-10 px-3 pr-8 rounded-xl bg-[#241748] border border-white/20 text-xs sm:text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                    >
                      <option value="0 minutes">0 minutes</option>
                      <option value="10 minutes">10 minutes</option>
                      <option value="15 minutes">15 minutes</option>
                      <option value="30 minutes">30 minutes</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* 2. Minimum notice before a booking */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#b9addb] block">
                    Minimum notice before a booking
                  </label>
                  <div className="relative">
                    <select
                      value={bookingRules.minimumNotice}
                      onChange={(e) => {
                        setBookingRules((prev) => ({ ...prev, minimumNotice: e.target.value }));
                        setIsDirty(true);
                      }}
                      className="w-full appearance-none h-10 px-3 pr-8 rounded-xl bg-[#241748] border border-white/20 text-xs sm:text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                    >
                      <option value="2 hours">2 hours</option>
                      <option value="6 hours">6 hours</option>
                      <option value="12 hours">12 hours</option>
                      <option value="24 hours">24 hours</option>
                      <option value="48 hours">48 hours</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* 3. Clients can book up to */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#b9addb] block">
                    Clients can book up to
                  </label>
                  <div className="relative">
                    <select
                      value={bookingRules.clientsCanBookUpTo}
                      onChange={(e) => {
                        setBookingRules((prev) => ({ ...prev, clientsCanBookUpTo: e.target.value }));
                        setIsDirty(true);
                      }}
                      className="w-full appearance-none h-10 px-3 pr-8 rounded-xl bg-[#241748] border border-white/20 text-xs sm:text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                    >
                      <option value="2 weeks ahead">2 weeks ahead</option>
                      <option value="1 month ahead">1 month ahead</option>
                      <option value="2 months ahead">2 months ahead</option>
                      <option value="3 months ahead">3 months ahead</option>
                      <option value="6 months ahead">6 months ahead</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* 4. Most sessions in one day */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#b9addb] block">
                    Most sessions in one day
                  </label>
                  <div className="relative">
                    <select
                      value={bookingRules.mostSessionsInOneDay}
                      onChange={(e) => {
                        setBookingRules((prev) => ({ ...prev, mostSessionsInOneDay: e.target.value }));
                        setIsDirty(true);
                      }}
                      className="w-full appearance-none h-10 px-3 pr-8 rounded-xl bg-[#241748] border border-white/20 text-xs sm:text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                    >
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5">5</option>
                      <option value="6">6</option>
                      <option value="8">8</option>
                      <option value="Unlimited">Unlimited</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* How Bookings Are Confirmed: Radio Cards */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <label className="text-xs font-semibold text-[#b9addb] block">
                  How bookings are confirmed
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option 1: Confirm Automatically */}
                  <div
                    onClick={() => {
                      setBookingRules((prev) => ({ ...prev, confirmationMode: 'auto' }));
                      setIsDirty(true);
                    }}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                      bookingRules.confirmationMode === 'auto'
                        ? 'border-[#fdd9a3] bg-white/[0.08] shadow-sm'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full mt-0.5 border flex items-center justify-center shrink-0 ${
                        bookingRules.confirmationMode === 'auto'
                          ? 'border-[#fdd9a3]'
                          : 'border-white/30'
                      }`}
                    >
                      {bookingRules.confirmationMode === 'auto' && (
                        <div className="w-2 h-2 rounded-full bg-[#fdd9a3]" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#f3eefb] m-0">Confirm automatically</p>
                      <p className="text-[11px] text-[#b9addb] m-0 mt-0.5 leading-snug">
                        Open slots are booked straight away
                      </p>
                    </div>
                  </div>

                  {/* Option 2: I'll confirm each request */}
                  <div
                    onClick={() => {
                      setBookingRules((prev) => ({ ...prev, confirmationMode: 'manual' }));
                      setIsDirty(true);
                    }}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                      bookingRules.confirmationMode === 'manual'
                        ? 'border-[#fdd9a3] bg-white/[0.08] shadow-sm'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full mt-0.5 border flex items-center justify-center shrink-0 ${
                        bookingRules.confirmationMode === 'manual'
                          ? 'border-[#fdd9a3]'
                          : 'border-white/30'
                      }`}
                    >
                      {bookingRules.confirmationMode === 'manual' && (
                        <div className="w-2 h-2 rounded-full bg-[#fdd9a3]" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#f3eefb] m-0">I’ll confirm each request</p>
                      <p className="text-[11px] text-[#b9addb] m-0 mt-0.5 leading-snug">
                        Requests wait in Consultations until you confirm
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Card 4: Consultation Types & Prices */}
            <section className="rounded-[clamp(14px,12px_+_0.5vw,18px)] border border-white/[0.12] bg-white/[0.035] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] flex flex-col gap-4 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
              {/* Header */}
              <div className="space-y-1 pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#fdd9a3]" />
                  <h2 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,20px)] font-normal text-[#f7d2a0] m-0">
                    Consultation types & prices
                  </h2>
                </div>
                <p className="text-xs text-[#b9addb] m-0">
                  Switch a type off to hide it from the website without losing its settings.
                </p>
              </div>

              {/* Types List */}
              <div className="space-y-4">
                {consultationTypes.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 sm:p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3"
                  >
                    {/* Top Row: Title + On Website Toggle */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                        <h3 className="text-[14.5px] font-bold text-[#f3eefb] m-0">
                          {t.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#b9addb]">On website</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateType(t.id, 'onWebsite', !t.onWebsite)}
                          className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer relative shrink-0 ${
                            t.onWebsite ? 'bg-[#fdd9a3]' : 'bg-white/20'
                          }`}
                          aria-label={`Toggle ${t.title}`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full bg-[#1b1238] transition-transform ${
                              t.onWebsite ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Price and Length Row */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#b9addb] block">
                          Price (₹)
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            value={t.price}
                            onChange={(e) =>
                              handleUpdateType(t.id, 'price', Number(e.target.value) || 0)
                            }
                            className="w-full h-9 px-3 rounded-xl bg-white/[0.07] border border-white/20 text-xs sm:text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[#b9addb] block">
                          Length
                        </label>
                        <div className="relative">
                          <select
                            value={t.lengthMin}
                            onChange={(e) =>
                              handleUpdateType(t.id, 'lengthMin', Number(e.target.value))
                            }
                            className="w-full appearance-none h-9 px-3 pr-8 rounded-xl bg-[#241748] border border-white/20 text-xs sm:text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                          >
                            {DURATION_OPTIONS.map((opt) => (
                              <option key={opt.val} value={opt.val}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-[#b9addb] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    {/* Description Textarea */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#b9addb] block">
                        Description on the website
                      </label>
                      <textarea
                        rows={2}
                        value={t.description}
                        onChange={(e) => handleUpdateType(t.id, 'description', e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-white/[0.07] border border-white/20 text-xs text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] resize-none leading-relaxed"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: How Clients See It (Sticky Live Preview Card) */}
          <div className="sticky top-6 space-y-4">
            <section className="rounded-[clamp(14px,12px_+_0.5vw,18px)] border border-white/[0.12] bg-white/[0.035] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] flex flex-col gap-4 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
              {/* Header */}
              <div className="space-y-1 pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#fdd9a3]" />
                  <h2 className="font-serif text-[clamp(17px,15.5px_+_0.4vw,20px)] font-normal text-[#f7d2a0] m-0">
                    How clients see it
                  </h2>
                </div>
                <p className="text-xs text-[#b9addb] m-0">Updates as you change prices and types.</p>
              </div>

              {/* Client Preview Booking Box */}
              <div className="rounded-[14px] p-4 bg-gradient-to-b from-[#3f2870] to-[#2e1c55] border border-[rgba(120,80,210,0.6)] shadow-xl flex flex-col gap-3.5">
                <div className="flex items-center justify-between pb-1 border-b border-white/10">
                  <h3 className="font-serif text-[18px] font-normal text-[#f7d2a0] m-0">
                    Book a consultation
                  </h3>
                  <span className="text-[10.5px] uppercase tracking-wider text-[#b9addb] font-bold">
                    Live preview
                  </span>
                </div>

                {/* Active Consultation Types */}
                <div className="space-y-2">
                  {consultationTypes
                    .filter((t) => t.onWebsite)
                    .map((item) => (
                      <div
                        key={`preview-${item.id}`}
                        className="p-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 transition-colors cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-bold text-white m-0 truncate">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#b9addb] mt-0.5">
                            <Video className="w-3 h-3 text-[#fdd9a3]" />
                            <span>{item.lengthMin} min · video call</span>
                          </div>
                        </div>

                        <span className="text-[14px] font-bold text-[#f7d2a0] shrink-0 font-serif">
                          ₹{item.price.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                </div>

                {/* Next Open Slot Strip */}
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between text-xs text-[#b9addb]">
                  <div className="flex items-center gap-1.5 truncate">
                    <Clock className="w-3.5 h-3.5 text-[#fdd9a3] shrink-0" />
                    <span>Next open slot:</span>
                  </div>
                  <span className="font-semibold text-white truncate text-right">
                    {nextOpenSlotPreview}{' '}
                    <span className="text-[#fdd9a3]/90 text-[11px]">
                      {bookingRules.confirmationMode === 'auto' ? '(instant)' : '(on request)'}
                    </span>
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* 3. Floating Bottom Action Bar */}
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-40 bg-[#1e153f]/95 border border-[rgba(253,217,163,0.35)] backdrop-blur-md rounded-2xl p-3 sm:px-5 sm:py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3 max-w-full sm:max-w-xl sm:ml-auto">
          {/* Status Indicator */}
          <div className="flex items-center gap-2">
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                isDirty ? 'bg-[#ffb480] animate-pulse' : 'bg-[#3fd07a]'
              }`}
            />
            <span className="text-xs font-semibold text-[#b9addb]">
              {isDirty ? 'Unsaved changes' : 'All changes saved'}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDiscard}
              disabled={!isDirty}
              className="px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-white/20 text-xs font-semibold text-[#b9addb] hover:text-white hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Discard changes
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
            >
              Save changes
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-20 right-6 z-50 bg-[#fdd9a3] text-[#3a2468] px-4 py-2.5 rounded-full font-bold text-[13px] shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 max-w-[90vw]">
            <Check className="w-4 h-4 stroke-[3] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
};
