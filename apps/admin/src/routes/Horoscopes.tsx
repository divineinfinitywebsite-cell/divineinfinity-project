import React, { useState, useMemo, useEffect } from 'react';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import {
  ZODIAC_SIGNS,
  loadHoroscopesFromStorage,
  saveHoroscopesToStorage,
  INITIAL_HOROSCOPES,
} from '../data/initialHoroscopes';
import { HoroscopeApiService } from '../services/horoscopeApi';
import {
  ZodiacSignInfo,
  SignForecast,
  HoroscopePeriod,
  HoroscopeStatus,
} from '../types/horoscope';
import {
  ExternalLink,
  AlertCircle,
  Copy,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  PenTool,
  Eye,
  Check,
  Calendar,
  X,
  Clock,
} from 'lucide-react';

export const Horoscopes: React.FC = () => {
  // Horizon Period (Daily, Weekly, Monthly, Yearly)
  const [period, setPeriod] = useState<HoroscopePeriod>('daily');

  // Base Selected Date (Default: Today)
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  // Calendar / Period Picker Popover Toggle
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);

  // Base decade year for Yearly schedule picker (e.g. 2020)
  const [yearPickerBase, setYearPickerBase] = useState<number>(() => {
    return Math.floor(new Date().getFullYear() / 12) * 12;
  });

  // Active Zodiac Sign (default: Aries to match active view)
  const [activeSignId, setActiveSignId] = useState<string>('aries');

  // View Mode: 'write' or 'preview'
  const [viewMode, setViewMode] = useState<'write' | 'preview'>('write');

  // Status Filter for Signs list ('All' | 'Live' | 'Scheduled' | 'Draft' | 'Missing')
  const [statusFilter, setStatusFilter] = useState<'All' | HoroscopeStatus>('All');

  // Validation errors list (tracks missing field keys)
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Horoscopes Catalog state
  const [forecasts, setForecasts] = useState<Record<string, SignForecast>>(() =>
    loadHoroscopesFromStorage()
  );

  // Sync / Fetch initial horoscopes catalog from PostgreSQL database on mount & poll every 30s
  useEffect(() => {
    let isMounted = true;
    const fetchCatalog = () => {
      HoroscopeApiService.getAllHoroscopes().then((data) => {
        if (isMounted && data && Object.keys(data).length > 0) {
          setForecasts(data);
        }
      });
    };

    fetchCatalog();
    const interval = setInterval(fetchCatalog, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // --- Date Math & Formatting Helpers (Pure JS, zero calendar API required) ---

  const toIsoDate = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Canonical start date (YYYY-MM-DD) for horizon period to govern 12:00 AM IST publishing
  const getPeriodTargetDate = (p: HoroscopePeriod, d: Date): string => {
    if (p === 'daily') return toIsoDate(d);
    if (p === 'weekly') {
      const day = d.getDay();
      const diffToMon = (day === 0 ? -6 : 1) - day;
      const mon = new Date(d);
      mon.setDate(d.getDate() + diffToMon);
      return toIsoDate(mon);
    }
    if (p === 'monthly') {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      return `${year}-${month}-01`;
    }
    // yearly
    return `${d.getFullYear()}-01-01`;
  };

  // ISO Week Number (1-53)
  const getWeekNumber = (d: Date) => {
    const target = new Date(d.valueOf());
    const dayNr = (d.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNr + 3);
    const firstThursday = target.valueOf();
    target.setMonth(0, 1);
    if (target.getDay() !== 4) {
      target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));
    }
    return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
  };

  // Week start (Monday) and end (Sunday)
  const getWeekRange = (d: Date) => {
    const day = d.getDay();
    const diffToMon = (day === 0 ? -6 : 1) - day;
    const mon = new Date(d);
    mon.setDate(d.getDate() + diffToMon);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);

    const monStr = mon.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    const sunStr = sun.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    return `${monStr} – ${sunStr}`;
  };

  // Generate unique forecast storage key per sign + horizon + period identifier
  const getForecastKey = (signId: string, p: HoroscopePeriod, d: Date) => {
    if (p === 'daily') return `${signId}_daily_${toIsoDate(d)}`;
    if (p === 'weekly') return `${signId}_weekly_${d.getFullYear()}_W${getWeekNumber(d)}`;
    if (p === 'monthly') return `${signId}_monthly_${d.getFullYear()}_${d.getMonth() + 1}`;
    return `${signId}_yearly_${d.getFullYear()}`;
  };

  // Active Period Identifier & Display Labels
  const periodKey = useMemo(() => {
    return getForecastKey(activeSignId, period, currentDate);
  }, [activeSignId, period, currentDate]);

  const activePeriodLabel = useMemo(() => {
    if (period === 'daily') {
      return currentDate.toLocaleDateString('en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
    }
    if (period === 'weekly') {
      return `Week ${getWeekNumber(currentDate)}: ${getWeekRange(currentDate)}`;
    }
    if (period === 'monthly') {
      return currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    return `Year ${currentDate.getFullYear()} Forecast`;
  }, [period, currentDate]);

  const activeShortDate = useMemo(() => {
    if (period === 'daily') {
      return currentDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    }
    if (period === 'weekly') {
      return `Week ${getWeekNumber(currentDate)}`;
    }
    if (period === 'monthly') {
      return currentDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }
    return String(currentDate.getFullYear());
  }, [period, currentDate]);

  const scheduleLiveDateLabel = useMemo(() => {
    if (period === 'daily') {
      return currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    if (period === 'weekly') {
      const day = currentDate.getDay();
      const diffToMon = (day === 0 ? -6 : 1) - day;
      const mon = new Date(currentDate);
      mon.setDate(currentDate.getDate() + diffToMon);
      return `${mon.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} (Mon, Week ${getWeekNumber(currentDate)})`;
    }
    if (period === 'monthly') {
      return `the 1st of ${currentDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
    }
    return `Jan 1, ${currentDate.getFullYear()}`;
  }, [period, currentDate]);

  // Check if current date is today
  const isSelectedToday = useMemo(() => {
    const today = new Date();
    return (
      currentDate.getDate() === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  }, [currentDate]);

  // Determine chronological relation to current time ('past' | 'current' | 'future')
  const timeRelation = useMemo((): 'past' | 'current' | 'future' => {
    const now = new Date();

    if (period === 'daily') {
      const currentIso = toIsoDate(currentDate);
      const todayIso = toIsoDate(now);
      if (currentIso < todayIso) return 'past';
      if (currentIso === todayIso) return 'current';
      return 'future';
    }

    if (period === 'weekly') {
      const nowScore = now.getFullYear() * 54 + getWeekNumber(now);
      const targetScore = currentDate.getFullYear() * 54 + getWeekNumber(currentDate);
      if (targetScore < nowScore) return 'past';
      if (targetScore === nowScore) return 'current';
      return 'future';
    }

    if (period === 'monthly') {
      const nowScore = now.getFullYear() * 12 + now.getMonth();
      const targetScore = currentDate.getFullYear() * 12 + currentDate.getMonth();
      if (targetScore < nowScore) return 'past';
      if (targetScore === nowScore) return 'current';
      return 'future';
    }

    // Yearly
    const nowYear = now.getFullYear();
    const targetYear = currentDate.getFullYear();
    if (targetYear < nowYear) return 'past';
    if (targetYear === nowYear) return 'current';
    return 'future';
  }, [period, currentDate]);

  // Helper to verify all 8 required forecast fields are non-empty
  const isForecastComplete = (fc: SignForecast | null | undefined): boolean => {
    if (!fc) return false;
    return Boolean(
      fc.overview?.trim() &&
      fc.career?.trim() &&
      fc.love?.trim() &&
      fc.finance?.trim() &&
      fc.luckyNumber?.trim() &&
      fc.luckyColor?.trim() &&
      fc.luckyDirection?.trim() &&
      fc.luckyDirection !== 'Choose…' &&
      fc.luckyTime?.trim()
    );
  };

  // Effective runtime status: as soon as the day changes (targetDate <= today in IST), scheduled horoscopes are automatically Live!
  const getEffectiveStatus = (
    fc: SignForecast | null | undefined,
    p: HoroscopePeriod,
    d: Date
  ): HoroscopeStatus => {
    if (!fc || fc.status === 'Missing' || !isForecastComplete(fc)) {
      return 'Missing';
    }
    if (fc.status === 'Scheduled') {
      const targetIso = fc.targetDate || getPeriodTargetDate(p, d);
      const todayIso = toIsoDate(new Date());
      if (targetIso <= todayIso) {
        return 'Live';
      }
      return 'Scheduled';
    }
    return fc.status;
  };

  // --- Step Forward / Backward in Time ---
  const handleStepDate = (direction: -1 | 1) => {
    const next = new Date(currentDate);
    if (period === 'daily') {
      next.setDate(currentDate.getDate() + direction);
    } else if (period === 'weekly') {
      next.setDate(currentDate.getDate() + direction * 7);
    } else if (period === 'monthly') {
      next.setMonth(currentDate.getMonth() + direction);
    } else {
      next.setFullYear(currentDate.getFullYear() + direction);
    }
    setCurrentDate(next);
  };

  // --- Exact Status Color Hierarchy (User Specification) ---
  // Green (#3fd07a)     - Live
  // Blue (#7fb3ff)      - Scheduled
  // Yellow (#f2c94c)    - Draft
  // Red (#ff7b7b)       - Missing
  //
  // Hierarchy Rule:
  // 1. Red: if any one data is missing
  // 2. Yellow: if everything is filled (no missing) but any one is draft
  // 3. Blue: if everything is scheduled (or scheduled/live, but not all live)
  // 4. Green: if and only if EVERY zodiac sign is live
  const getPeriodStatusSummary = (p: HoroscopePeriod, d: Date) => {
    let hasMissing = false;
    let hasDraft = false;
    let hasScheduled = false;
    let allLive = true;

    for (const sign of ZODIAC_SIGNS) {
      const k = getForecastKey(sign.id, p, d);
      const fc =
        forecasts[k] ||
        (p === 'daily' && toIsoDate(d) === '2026-10-30' ? forecasts[sign.id] : null);

      const st = getEffectiveStatus(fc, p, d);

      if (st === 'Missing') {
        hasMissing = true;
        allLive = false;
      } else if (st === 'Draft') {
        hasDraft = true;
        allLive = false;
      } else if (st === 'Scheduled') {
        hasScheduled = true;
        allLive = false;
      } else if (st === 'Live') {
        // live
      } else {
        hasMissing = true;
        allLive = false;
      }
    }

    if (hasMissing) {
      return {
        status: 'Missing' as HoroscopeStatus,
        colorBar: 'bg-[#ff7b7b]',
        colorHex: '#ff7b7b',
        textColor: 'text-[#ff7b7b]',
        label: 'Missing data',
      };
    }

    if (hasDraft) {
      return {
        status: 'Draft' as HoroscopeStatus,
        colorBar: 'bg-[#f2c94c]',
        colorHex: '#f2c94c',
        textColor: 'text-[#f2c94c]',
        label: 'Draft pending',
      };
    }

    if (hasScheduled) {
      return {
        status: 'Scheduled' as HoroscopeStatus,
        colorBar: 'bg-[#7fb3ff]',
        colorHex: '#7fb3ff',
        textColor: 'text-[#7fb3ff]',
        label: 'Scheduled',
      };
    }

    if (allLive) {
      return {
        status: 'Live' as HoroscopeStatus,
        colorBar: 'bg-[#3fd07a]',
        colorHex: '#3fd07a',
        textColor: 'text-[#3fd07a]',
        label: 'Live',
      };
    }

    return {
      status: 'Missing' as HoroscopeStatus,
      colorBar: 'bg-[#ff7b7b]',
      colorHex: '#ff7b7b',
      textColor: 'text-[#ff7b7b]',
      label: 'Missing data',
    };
  };

  const currentPeriodSummary = useMemo(() => {
    return getPeriodStatusSummary(period, currentDate);
  }, [period, currentDate, forecasts]);

  // --- Dynamic Carousel Strip tailored to current Horizon with Strict Color Hierarchy ---
  const carouselItems = useMemo(() => {
    if (period === 'daily') {
      // 7 Days: 1 day before selected, selected day, 5 days after
      const items = [];
      for (let i = -1; i <= 5; i++) {
        const d = new Date(currentDate);
        d.setDate(currentDate.getDate() + i);
        const isCurrent = i === 0;
        const summary = getPeriodStatusSummary('daily', d);

        items.push({
          key: `day_${i}`,
          labelTop: d.toLocaleDateString('en-US', { weekday: 'short' }),
          labelBottom: String(d.getDate()),
          isCurrent,
          colorBar: summary.colorBar,
          statusLabel: summary.label,
          onClick: () => setCurrentDate(d),
        });
      }
      return items;
    }

    if (period === 'weekly') {
      // 7 Weeks: 1 week before, current week, 5 weeks after
      const items = [];
      for (let i = -1; i <= 5; i++) {
        const d = new Date(currentDate);
        d.setDate(currentDate.getDate() + i * 7);
        const isCurrent = i === 0;
        const wNum = getWeekNumber(d);
        const summary = getPeriodStatusSummary('weekly', d);

        items.push({
          key: `week_${i}`,
          labelTop: `W${wNum}`,
          labelBottom: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
          isCurrent,
          colorBar: summary.colorBar,
          statusLabel: summary.label,
          onClick: () => setCurrentDate(d),
        });
      }
      return items;
    }

    if (period === 'monthly') {
      // 6 Months: 1 month before, current month, 4 months after
      const items = [];
      for (let i = -1; i <= 4; i++) {
        const d = new Date(currentDate);
        d.setMonth(currentDate.getMonth() + i);
        const isCurrent = i === 0;
        const summary = getPeriodStatusSummary('monthly', d);

        items.push({
          key: `month_${i}`,
          labelTop: d.toLocaleDateString('en-US', { month: 'short' }),
          labelBottom: String(d.getFullYear()).slice(2),
          isCurrent,
          colorBar: summary.colorBar,
          statusLabel: summary.label,
          onClick: () => setCurrentDate(d),
        });
      }
      return items;
    }

    // Yearly: 7 Years (1 before, current year, 5 after)
    const items = [];
    const baseYear = currentDate.getFullYear();
    for (let yr = baseYear - 1; yr <= baseYear + 5; yr++) {
      const d = new Date(yr, 0, 1);
      const isCurrent = yr === baseYear;
      const summary = getPeriodStatusSummary('yearly', d);
      items.push({
        key: `year_${yr}`,
        labelTop: 'Year',
        labelBottom: String(yr),
        isCurrent,
        colorBar: summary.colorBar,
        statusLabel: summary.label,
        onClick: () => setCurrentDate(d),
      });
    }
    return items;
  }, [period, currentDate, forecasts]);

  // Active Sign Metadata
  const activeSignInfo: ZodiacSignInfo = useMemo(() => {
    return ZODIAC_SIGNS.find((s) => s.id === activeSignId) || ZODIAC_SIGNS[4]; // Leo
  }, [activeSignId]);

  // Active Forecast for Selected Sign + Period + Date
  const activeForecast: SignForecast = useMemo(() => {
    // 1. Direct match by specific period key
    if (forecasts[periodKey]) {
      const fc = forecasts[periodKey];
      const effStatus = getEffectiveStatus(fc, period, currentDate);
      if (effStatus !== fc.status) {
        return { ...fc, status: effStatus };
      }
      return fc;
    }

    // 2. Fallback to default seed if daily on Oct 30, 2026
    if (period === 'daily' && toIsoDate(currentDate) === '2026-10-30' && forecasts[activeSignId]) {
      const fc = forecasts[activeSignId];
      const effStatus = getEffectiveStatus(fc, period, currentDate);
      if (effStatus !== fc.status) {
        return { ...fc, status: effStatus };
      }
      return fc;
    }

    // 3. Fallback blank template
    return {
      signId: activeSignId as any,
      period: period,
      targetDate: getPeriodTargetDate(period, currentDate),
      status: 'Missing',
      overview: '',
      career: '',
      love: '',
      finance: '',
      luckyNumber: '',
      luckyColor: '',
      luckyDirection: '',
      luckyTime: '',
      updatedAt: new Date().toISOString(),
    };
  }, [forecasts, periodKey, period, currentDate, activeSignId]);

  // Live count helper
  const countWords = (text: string) => {
    if (!text || !text.trim()) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  // Readiness count for current selected period & date (only counts signs that are complete and scheduled or live)
  const readyCount = useMemo(() => {
    return ZODIAC_SIGNS.filter((s) => {
      const k = getForecastKey(s.id, period, currentDate);
      const fc =
        forecasts[k] ||
        (period === 'daily' && toIsoDate(currentDate) === '2026-10-30' ? forecasts[s.id] : null);
      const st = getEffectiveStatus(fc, period, currentDate);
      return st === 'Scheduled' || st === 'Live';
    }).length;
  }, [forecasts, period, currentDate]);

  // Filtered signs list for the current period
  const filteredSigns = useMemo(() => {
    return ZODIAC_SIGNS.filter((s) => {
      const k = getForecastKey(s.id, period, currentDate);
      const fc =
        forecasts[k] ||
        (period === 'daily' && toIsoDate(currentDate) === '2026-10-30' ? forecasts[s.id] : null);
      const st = getEffectiveStatus(fc, period, currentDate);
      if (statusFilter === 'All') return true;
      return st === statusFilter;
    });
  }, [statusFilter, forecasts, period, currentDate]);

  // --- Time Range Helper Functions for From / To Time Pickers & Manual Entry ---
  const parseLuckyTimeParts = (str: string): { from: string; to: string } => {
    if (!str) return { from: '', to: '' };
    const parts = str.split(/[–—-]/);
    if (parts.length >= 2) {
      return {
        from: parts[0].trim(),
        to: parts[1].trim(),
      };
    }
    return {
      from: str.trim(),
      to: '',
    };
  };

  const to24Hour = (timeStr: string): string => {
    if (!timeStr) return '';
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
    if (!match) return '';
    let hours = parseInt(match[1], 10);
    const minutes = match[2];
    const meridiem = match[3]?.toLowerCase();
    if (meridiem === 'pm' && hours < 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
    return `${String(hours).padStart(2, '0')}:${minutes}`;
  };

  const to12Hour = (time24: string): string => {
    if (!time24) return '';
    const [hStr, mStr] = time24.split(':');
    let hours = parseInt(hStr, 10);
    const minutes = mStr || '00';
    const meridiem = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12;
    if (hours === 0) hours = 12;
    return `${hours}:${minutes} ${meridiem}`;
  };

  const timeParts = useMemo(() => {
    return parseLuckyTimeParts(activeForecast.luckyTime);
  }, [activeForecast.luckyTime]);

  const handleTimePartChange = (part: 'from' | 'to', value: string) => {
    setValidationErrors((prev) => prev.filter((f) => f !== 'luckyTime'));
    const current = parseLuckyTimeParts(activeForecast.luckyTime);
    const updatedFrom = part === 'from' ? value : current.from;
    const updatedTo = part === 'to' ? value : current.to;

    let combined = '';
    if (updatedFrom && updatedTo) {
      combined = `${updatedFrom} – ${updatedTo}`;
    } else if (updatedFrom) {
      combined = updatedFrom;
    } else if (updatedTo) {
      combined = updatedTo;
    }
    handleFieldChange('luckyTime', combined);
  };

  const handleTimePickerSelect = (part: 'from' | 'to', val24: string) => {
    if (!val24) return;
    const formatted12 = to12Hour(val24);
    handleTimePartChange(part, formatted12);
  };

  // Form Validation: returns whether all 8 fields are filled
  const validateForecast = (): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];
    if (!activeForecast.overview?.trim()) errors.push('overview');
    if (!activeForecast.career?.trim()) errors.push('career');
    if (!activeForecast.love?.trim()) errors.push('love');
    if (!activeForecast.finance?.trim()) errors.push('finance');
    if (!activeForecast.luckyNumber?.trim()) errors.push('luckyNumber');
    if (!activeForecast.luckyColor?.trim()) errors.push('luckyColor');
    if (!activeForecast.luckyDirection?.trim() || activeForecast.luckyDirection === 'Choose…') {
      errors.push('luckyDirection');
    }
    const currentParts = parseLuckyTimeParts(activeForecast.luckyTime);
    if (!activeForecast.luckyTime?.trim() || !currentParts.from?.trim() || !currentParts.to?.trim()) {
      errors.push('luckyTime');
    }
    return { isValid: errors.length === 0, errors };
  };

  // Update field in active forecast
  const handleFieldChange = (field: keyof SignForecast, value: string) => {
    // Clear validation error when user fills in field
    if (value.trim()) {
      setValidationErrors((prev) => prev.filter((errField) => errField !== field));
    }
    setForecasts((prev) => {
      const curr = activeForecast;
      const updated: SignForecast = {
        ...curr,
        period: period,
        targetDate: getPeriodTargetDate(period, currentDate),
        [field]: value,
        updatedAt: new Date().toISOString(),
      };
      if (curr.status === 'Missing' && value.trim()) {
        updated.status = 'Draft';
      }
      const next = { ...prev, [periodKey]: updated };
      saveHoroscopesToStorage(next);
      HoroscopeApiService.saveHoroscope(periodKey, updated);
      return next;
    });
  };

  // Update status with strict publishing rules:
  // - Past periods: neither Schedule nor Live allowed
  // - Current period: Schedule not allowed; Mark Live allowed
  // - Future periods: Mark Live not allowed; Schedule allowed
  // - Schedule and Live require ALL 8 fields to be non-empty
  const handleSaveStatus = (targetStatus: HoroscopeStatus) => {
    // 1. Past period restriction
    if (timeRelation === 'past') {
      if (targetStatus === 'Live' || targetStatus === 'Scheduled') {
        showToast('Cannot publish or schedule for past dates. Only Draft is permitted.');
        return;
      }
    }

    // 2. Current period restriction: Schedule is forbidden
    if (timeRelation === 'current' && targetStatus === 'Scheduled') {
      showToast('Cannot schedule for current period. Please use Mark Live.');
      return;
    }

    // 3. Future period restriction: Mark Live is forbidden
    if (timeRelation === 'future' && targetStatus === 'Live') {
      showToast('Cannot mark live for future periods. Please use Schedule.');
      return;
    }

    // 4. Strict validation for Scheduled and Live
    if (targetStatus === 'Scheduled' || targetStatus === 'Live') {
      const { isValid, errors } = validateForecast();
      if (!isValid) {
        setValidationErrors(errors);
        showToast(
          `Please fill all required fields before ${
            targetStatus === 'Live' ? 'publishing live' : 'scheduling'
          }!`
        );
        return;
      }
    }

    // Clear validation errors on successful submit
    setValidationErrors([]);

    setForecasts((prev) => {
      const curr = activeForecast;
      const updated: SignForecast = {
        ...curr,
        period: period,
        targetDate: getPeriodTargetDate(period, currentDate),
        status: targetStatus,
        updatedAt: new Date().toISOString(),
      };
      const next = { ...prev, [periodKey]: updated };
      saveHoroscopesToStorage(next);
      HoroscopeApiService.saveHoroscope(periodKey, updated);
      return next;
    });

    showToast(
      targetStatus === 'Draft'
        ? `Saved draft for ${activeSignInfo.name} (${activeShortDate})!`
        : targetStatus === 'Live'
        ? `Marked ${activeSignInfo.name} as LIVE for ${activeShortDate}!`
        : `Scheduled ${activeSignInfo.name} for ${activeShortDate}!`
    );
  };

  // Next sign button
  const handleNextSign = () => {
    const currentIndex = ZODIAC_SIGNS.findIndex((s) => s.id === activeSignId);
    const nextIndex = (currentIndex + 1) % ZODIAC_SIGNS.length;
    setActiveSignId(ZODIAC_SIGNS[nextIndex].id);
  };

  // Start from previous period's text of the SAME zodiac sign (supports Draft, Scheduled, or Live)
  const handleStartFromYesterday = () => {
    // 1. Calculate previous period's date
    const prevDate = new Date(currentDate);
    if (period === 'daily') {
      prevDate.setDate(prevDate.getDate() - 1);
    } else if (period === 'weekly') {
      prevDate.setDate(prevDate.getDate() - 7);
    } else if (period === 'monthly') {
      prevDate.setMonth(prevDate.getMonth() - 1);
    } else {
      prevDate.setFullYear(prevDate.getFullYear() - 1);
    }

    // 2. Check for forecast of the SAME sign in the previous period
    const prevKey = getForecastKey(activeSignId, period, prevDate);
    let prevFc = forecasts[prevKey];

    // 3. Fallback: check seed forecast for this sign if previous date was 2026-10-30
    if (!prevFc && period === 'daily' && toIsoDate(prevDate) === '2026-10-30') {
      prevFc = forecasts[activeSignId] || INITIAL_HOROSCOPES[activeSignId];
    }

    // 4. Fallback: search any other recent forecast of the SAME zodiac sign in forecasts
    if (!prevFc || (!prevFc.overview && !prevFc.career)) {
      const matchingKeys = Object.keys(forecasts).filter((k) => k.startsWith(`${activeSignId}_`));
      for (const k of matchingKeys.reverse()) {
        const candidate = forecasts[k];
        if (candidate && (candidate.overview?.trim() || candidate.career?.trim())) {
          prevFc = candidate;
          break;
        }
      }
    }

    // 5. Fallback to initial seed if still not found
    if (!prevFc || (!prevFc.overview && !prevFc.career)) {
      prevFc = forecasts[activeSignId] || INITIAL_HOROSCOPES[activeSignId];
    }

    if (prevFc && (prevFc.overview?.trim() || prevFc.career?.trim() || prevFc.luckyNumber)) {
      const updated: SignForecast = {
        ...activeForecast,
        period: period,
        targetDate: getPeriodTargetDate(period, currentDate),
        overview: prevFc.overview || '',
        career: prevFc.career || '',
        love: prevFc.love || '',
        finance: prevFc.finance || '',
        luckyNumber: prevFc.luckyNumber || '',
        luckyColor: prevFc.luckyColor || '',
        luckyDirection: prevFc.luckyDirection || '',
        luckyTime: prevFc.luckyTime || '',
        status: activeForecast.status === 'Missing' ? 'Draft' : activeForecast.status,
        updatedAt: new Date().toISOString(),
      };

      setForecasts((prev) => {
        const next = { ...prev, [periodKey]: updated };
        saveHoroscopesToStorage(next);
        HoroscopeApiService.saveHoroscope(periodKey, updated);
        return next;
      });

      setValidationErrors([]);
      showToast(
        `Loaded previous text for ${activeSignInfo.name} (${prevFc.status || 'saved'})!`
      );
    } else {
      showToast(`No previous forecast found for ${activeSignInfo.name}.`);
    }
  };

  // Clear fields: completely empties all 8 fields and sets status to Missing
  const handleClear = () => {
    if (confirm(`Clear all forecast fields for ${activeSignInfo.name}?`)) {
      setForecasts((prev) => {
        const updated: SignForecast = {
          signId: activeSignId as any,
          period: period,
          targetDate: getPeriodTargetDate(period, currentDate),
          status: 'Missing',
          overview: '',
          career: '',
          love: '',
          finance: '',
          luckyNumber: '',
          luckyColor: '',
          luckyDirection: '',
          luckyTime: '',
          updatedAt: new Date().toISOString(),
        };
        const next = { ...prev, [periodKey]: updated };
        saveHoroscopesToStorage(next);
        HoroscopeApiService.saveHoroscope(periodKey, updated);
        return next;
      });
      setValidationErrors([]);
      showToast(`Cleared all fields for ${activeSignInfo.name}`);
    }
  };

  // Dot color helper matching screenshot
  const getStatusDot = (st: HoroscopeStatus) => {
    switch (st) {
      case 'Live':
        return <span className="w-2 h-2 rounded-full bg-[#3fd07a] shrink-0" />;
      case 'Scheduled':
        return <span className="w-2 h-2 rounded-full bg-[#7fb3ff] shrink-0" />;
      case 'Draft':
        return <span className="w-2 h-2 rounded-full bg-[#f2c94c] shrink-0" />;
      case 'Missing':
      default:
        return <span className="w-2 h-2 rounded-full bg-[#ff7b7b] shrink-0" />;
    }
  };

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.625rem,0.4rem_+_1vw,1.75rem)] gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
      }}
    >
      {/* 1. Sidebar Navigation */}
      <AdminSidebar />

      {/* 2. Main Page Column */}
      <div className="flex-1 flex flex-col gap-4 sm:gap-5 min-w-0 max-w-[1340px] w-full mx-auto">
        {/* Top Navbar Header */}
        <AdminHeader title="Horoscopes" />

        {/* Page Content */}
        <main className="space-y-4 pb-16 min-w-0 w-full relative">
          {/* Header Title & Period Horizon Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="min-w-0">
              <h1 className="font-serif text-[clamp(1.5rem,1.25rem_+_1vw,2rem)] text-[#f7d2a0] font-normal leading-tight">
                Horoscopes
              </h1>
              <p className="text-[clamp(0.8125rem,0.75rem_+_0.2vw,0.875rem)] text-[#b9addb] mt-0.5">
                Write ahead, schedule, and make sure no sign is ever empty on the website.
              </p>
            </div>

            {/* 4 Horizon Pills: Daily, Weekly, Monthly, Yearly */}
            <div className="flex items-center bg-white/[0.04] p-1 rounded-full border border-white/[0.12] w-full sm:w-auto overflow-x-auto scrollbar-none justify-between sm:justify-start shrink-0">
              {(['daily', 'weekly', 'monthly', 'yearly'] as HoroscopePeriod[]).map((p) => {
                const label = p.charAt(0).toUpperCase() + p.slice(1);
                const isActive = period === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPeriod(p);
                      setIsPickerOpen(false);
                      showToast(`Switched horizon to ${label}`);
                    }}
                    className={`flex-1 sm:flex-initial px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap text-center ${
                      isActive
                        ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm'
                        : 'text-[#f3eefb] hover:text-[#fdd9a3] hover:bg-white/[0.05]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Selector Row with Arrows, Calendar Picker Button, Today Badge, and Timing Info */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1 relative">
            {/* Previous Period Arrow (<) */}
            <button
              type="button"
              onClick={() => handleStepDate(-1)}
              className="w-8 h-8 rounded-full border border-[rgba(253,217,163,0.5)] flex items-center justify-center text-[#fdd9a3] hover:bg-[#fdd9a3]/10 cursor-pointer transition-colors shrink-0"
              title={`Previous ${period}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Clickable Date/Period Title that opens the Calendar Picker with Underline */}
            <div className="flex flex-col min-w-0">
              <button
                type="button"
                onClick={() => {
                  setIsPickerOpen((prev) => {
                    if (!prev) {
                      setYearPickerBase(Math.floor(currentDate.getFullYear() / 12) * 12);
                    }
                    return !prev;
                  });
                }}
                className="group inline-flex items-center gap-2 font-serif text-[clamp(1.125rem,0.95rem_+_0.6vw,1.375rem)] font-bold text-white tracking-wide hover:text-[#fdd9a3] transition-colors cursor-pointer text-left truncate"
                title="Click to choose a specific date, week, month, or year"
              >
                <span className="truncate">{activePeriodLabel}</span>
                <Calendar className="w-4 h-4 text-[#fdd9a3]/70 group-hover:text-[#fdd9a3] transition-colors shrink-0" />
              </button>
              {/* Dynamic Status Underline Bar on active date */}
              <div className="flex items-center gap-2 mt-1">
                <div className={`h-[3.5px] w-20 sm:w-24 rounded-full ${currentPeriodSummary.colorBar}`} />
                <span className={`text-[10px] font-bold uppercase tracking-wider ${currentPeriodSummary.textColor}`}>
                  {currentPeriodSummary.label}
                </span>
              </div>
            </div>

            {/* Next Period Arrow (>) */}
            <button
              type="button"
              onClick={() => handleStepDate(1)}
              className="w-8 h-8 rounded-full border border-[rgba(253,217,163,0.5)] flex items-center justify-center text-[#fdd9a3] hover:bg-[#fdd9a3]/10 cursor-pointer transition-colors shrink-0"
              title={`Next ${period}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Today Pill Badge */}
            {isSelectedToday && (
              <span className="px-2.5 sm:px-3 py-0.5 rounded-full bg-[rgba(242,201,76,0.15)] text-[#f2c94c] border border-[#f2c94c]/60 font-bold text-xs shrink-0">
                Today
              </span>
            )}

            {/* Goes live subtext */}
            <span className="text-[11px] sm:text-xs text-[#b9addb]">Goes live at 12:00 AM on the day</span>

            {/* --- CALENDAR / WEEK / MONTH / YEAR PICKER POPOVER --- */}
            {isPickerOpen && (
              <div className="absolute top-14 left-0 sm:left-2 z-50 w-[clamp(280px,92vw,340px)] max-w-[calc(100vw-1.5rem)] p-3.5 sm:p-4 rounded-2xl bg-[#1b1238] border border-[#fdd9a3]/40 shadow-[0_10px_35px_rgba(0,0,0,0.5)] backdrop-blur-xl animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                  <span className="text-xs font-bold text-[#fdd9a3] uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Choose {period.toUpperCase()} Schedule</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsPickerOpen(false)}
                    className="p-1 text-[#b9addb] hover:text-white rounded-lg hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* 1. Daily Date Picker */}
                {period === 'daily' && (
                  <div className="space-y-3">
                    <label className="block text-xs text-[#b9addb]">Select exact day:</label>
                    <input
                      type="date"
                      value={toIsoDate(currentDate)}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) {
                          const [y, m, d] = val.split('-').map(Number);
                          setCurrentDate(new Date(y, m - 1, d));
                          setIsPickerOpen(false);
                          showToast(`Jumped to ${val}`);
                        }
                      }}
                      className="w-full h-10 px-3 rounded-xl bg-white/[0.08] border border-white/20 text-sm text-white focus:outline-none focus:border-[#fdd9a3] [color-scheme:dark]"
                    />
                    <div className="flex items-center gap-1.5 pt-1 text-xs">
                      {[
                        { label: 'Today', date: new Date() },
                        {
                          label: 'Tomorrow',
                          date: (() => {
                            const d = new Date();
                            d.setDate(d.getDate() + 1);
                            return d;
                          })(),
                        },
                        {
                          label: '+7 Days',
                          date: (() => {
                            const d = new Date();
                            d.setDate(d.getDate() + 7);
                            return d;
                          })(),
                        },
                      ].map((btn) => {
                        const st = getPeriodStatusSummary('daily', btn.date);
                        return (
                          <button
                            key={btn.label}
                            type="button"
                            onClick={() => {
                              setCurrentDate(btn.date);
                              setIsPickerOpen(false);
                            }}
                            className="flex-1 py-1.5 px-2 rounded-lg bg-white/[0.06] hover:bg-white/10 text-white flex flex-col items-center justify-between gap-1 transition-all cursor-pointer"
                          >
                            <span className="font-medium text-xs">{btn.label}</span>
                            <div className={`h-[2.5px] w-full rounded-full ${st.colorBar}`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Weekly Week Picker */}
                {period === 'weekly' && (
                  <div className="space-y-3">
                    <label className="block text-xs text-[#b9addb]">Select specific week:</label>
                    <input
                      type="week"
                      onChange={(e) => {
                        const val = e.target.value; // format: "2026-W44"
                        if (val) {
                          const [yearStr, weekStr] = val.split('-W');
                          const year = parseInt(yearStr);
                          const week = parseInt(weekStr);
                          const simple = new Date(year, 0, 1 + (week - 1) * 7);
                          setCurrentDate(simple);
                          setIsPickerOpen(false);
                          showToast(`Jumped to Week ${week}`);
                        }
                      }}
                      className="w-full h-10 px-3 rounded-xl bg-white/[0.08] border border-white/20 text-sm text-white focus:outline-none focus:border-[#fdd9a3] [color-scheme:dark]"
                    />
                    <div className="grid grid-cols-2 gap-1.5 pt-1 text-xs">
                      {[
                        { label: 'Current Week', date: new Date() },
                        {
                          label: 'Next Week',
                          date: (() => {
                            const d = new Date();
                            d.setDate(d.getDate() + 7);
                            return d;
                          })(),
                        },
                      ].map((btn) => {
                        const st = getPeriodStatusSummary('weekly', btn.date);
                        return (
                          <button
                            key={btn.label}
                            type="button"
                            onClick={() => {
                              setCurrentDate(btn.date);
                              setIsPickerOpen(false);
                            }}
                            className="py-1.5 px-2 rounded-lg bg-white/[0.06] hover:bg-white/10 text-white flex flex-col items-center justify-between gap-1 transition-all cursor-pointer"
                          >
                            <span className="font-medium text-xs">{btn.label}</span>
                            <div className={`h-[2.5px] w-full rounded-full ${st.colorBar}`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Monthly Month Picker */}
                {period === 'monthly' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date(currentDate);
                          d.setFullYear(d.getFullYear() - 1);
                          setCurrentDate(d);
                        }}
                        className="p-1 text-[#fdd9a3]"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-bold text-white">{currentDate.getFullYear()}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const d = new Date(currentDate);
                          d.setFullYear(d.getFullYear() + 1);
                          setCurrentDate(d);
                        }}
                        className="p-1 text-[#fdd9a3]"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
                      ].map((mName, mIdx) => {
                        const isCurrentM = currentDate.getMonth() === mIdx;
                        const mDate = new Date(currentDate.getFullYear(), mIdx, 1);
                        const st = getPeriodStatusSummary('monthly', mDate);
                        return (
                          <button
                            key={mName}
                            type="button"
                            onClick={() => {
                              const d = new Date(currentDate);
                              d.setMonth(mIdx);
                              setCurrentDate(d);
                              setIsPickerOpen(false);
                              showToast(`Selected ${mName} ${d.getFullYear()}`);
                            }}
                            className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex flex-col items-center justify-between gap-1 ${
                              isCurrentM
                                ? 'bg-[#fdd9a3] text-[#3a2468]'
                                : 'bg-white/[0.05] text-[#f3eefb] hover:bg-white/10'
                            }`}
                          >
                            <span>{mName}</span>
                            <div className={`h-[2.5px] w-full rounded-full ${st.colorBar}`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. Yearly Year Picker: Decade Browsing, 12-Year Grid & Custom Year Input */}
                {period === 'yearly' && (
                  <div className="space-y-3">
                    {/* Decade Navigation Header */}
                    <div className="flex items-center justify-between pb-1 border-b border-white/10">
                      <button
                        type="button"
                        onClick={() => setYearPickerBase((prev) => prev - 12)}
                        className="p-1 rounded-lg text-[#fdd9a3] hover:bg-white/10 cursor-pointer transition-colors"
                        title="Previous 12 years"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-bold text-white tracking-wide">
                        {yearPickerBase} – {yearPickerBase + 11}
                      </span>
                      <button
                        type="button"
                        onClick={() => setYearPickerBase((prev) => prev + 12)}
                        className="p-1 rounded-lg text-[#fdd9a3] hover:bg-white/10 cursor-pointer transition-colors"
                        title="Next 12 years"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* 12-Year Grid (3 columns x 4 rows) */}
                    <div className="grid grid-cols-3 gap-2">
                      {Array.from({ length: 12 }, (_, i) => yearPickerBase + i).map((yr) => {
                        const isCurrentYr = currentDate.getFullYear() === yr;
                        const yrDate = new Date(yr, 0, 1);
                        const st = getPeriodStatusSummary('yearly', yrDate);
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => {
                              const d = new Date(currentDate);
                              d.setFullYear(yr);
                              setCurrentDate(d);
                              setIsPickerOpen(false);
                              showToast(`Selected Year ${yr}`);
                            }}
                            className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-between gap-1 ${
                              isCurrentYr
                                ? 'bg-[#fdd9a3] text-[#3a2468] shadow-md scale-[1.03]'
                                : 'bg-white/[0.05] text-[#f3eefb] hover:bg-white/10'
                            }`}
                          >
                            <span>{yr}</span>
                            <div className={`h-[2.5px] w-full rounded-full ${st.colorBar}`} />
                          </button>
                        );
                      })}
                    </div>

                    {/* Quick presets & Custom Year Input */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px]">
                        {[
                          { label: 'Current (2026)', yr: 2026 },
                          { label: 'Next (2027)', yr: 2027 },
                          { label: '+5 Yrs', yr: 2031 },
                        ].map((btn) => (
                          <button
                            key={btn.label}
                            type="button"
                            onClick={() => {
                              const d = new Date(currentDate);
                              d.setFullYear(btn.yr);
                              setCurrentDate(d);
                              setYearPickerBase(Math.floor(btn.yr / 12) * 12);
                              setIsPickerOpen(false);
                              showToast(`Selected Year ${btn.yr}`);
                            }}
                            className="flex-1 py-1 px-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 text-white text-[11px] font-medium transition-colors cursor-pointer text-center"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#b9addb] shrink-0">Type Year:</span>
                        <input
                          type="number"
                          min="1900"
                          max="2100"
                          placeholder="e.g. 2035"
                          defaultValue={currentDate.getFullYear()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const val = parseInt((e.target as HTMLInputElement).value);
                              if (val >= 1900 && val <= 2100) {
                                const d = new Date(currentDate);
                                d.setFullYear(val);
                                setCurrentDate(d);
                                setYearPickerBase(Math.floor(val / 12) * 12);
                                setIsPickerOpen(false);
                                showToast(`Selected Year ${val}`);
                              }
                            }
                          }}
                          className="w-full h-8 px-2.5 rounded-lg bg-white/[0.08] border border-white/20 text-xs text-white focus:outline-none focus:border-[#fdd9a3] [color-scheme:dark]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Two-Box Row: NEXT 7 DAYS/WEEKS/MONTHS Strip (Left) + Warning Card (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            {/* NEXT 7 PERIODS Card */}
            <div className="lg:col-span-7 bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-2xl p-3 sm:p-4 shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0">
              <p className="text-[10.5px] sm:text-[11px] font-bold tracking-[1.5px] text-[#b9addb] uppercase mb-2">
                NEXT 7 {period === 'monthly' ? 'MONTHS' : period === 'weekly' ? 'WEEKS' : period === 'yearly' ? 'YEARS' : 'DAYS'} · {period.toUpperCase()}
              </p>
              <div className="flex sm:grid sm:grid-cols-7 gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
                {carouselItems.map((item) => {
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={item.onClick}
                      className={`min-w-[62px] sm:min-w-0 flex-1 h-[52px] sm:h-[56px] rounded-xl flex flex-col justify-between p-1.5 sm:p-2 transition-all cursor-pointer border relative overflow-hidden shrink-0 sm:shrink ${
                        item.isCurrent
                          ? 'border-[#fdd9a3] bg-[#fdd9a3]/10 text-white shadow-[0_0_12px_rgba(253,217,163,0.15)]'
                          : 'border-white/[0.08] bg-white/[0.025] text-[#f3eefb] hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="text-center w-full">
                        <span className="text-[10px] sm:text-[11px] block font-medium opacity-70 truncate">
                          {item.labelTop}
                        </span>
                        <span className="text-[13px] sm:text-[14px] font-bold block leading-tight mt-0.5 truncate">
                          {item.labelBottom}
                        </span>
                      </div>

                      {/* Color-coded Bottom Indicator Strip */}
                      <div className={`h-[3px] w-full rounded-full ${item.colorBar}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Warning / Readiness Card */}
            <div className="lg:col-span-5 bg-[rgba(255,255,255,0.03)] border border-white/[0.12] rounded-2xl p-3 sm:p-4 flex items-center gap-3 shadow-[0_4px_24px_rgba(0,0,0,0.18)]">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                  currentPeriodSummary.status === 'Live'
                    ? 'bg-[#3fd07a]/15 border-[#3fd07a]/30 text-[#3fd07a]'
                    : currentPeriodSummary.status === 'Scheduled'
                    ? 'bg-[#7fb3ff]/15 border-[#7fb3ff]/30 text-[#7fb3ff]'
                    : currentPeriodSummary.status === 'Draft'
                    ? 'bg-[#f2c94c]/15 border-[#f2c94c]/30 text-[#f2c94c]'
                    : 'bg-[#ff7b7b]/15 border-[#ff7b7b]/30 text-[#ff7b7b]'
                }`}
              >
                <AlertCircle className="w-4 h-4" />
              </div>
              <p className="text-[11.5px] sm:text-xs text-[#f3eefb] leading-relaxed">
                {readyCount === 12
                  ? currentPeriodSummary.status === 'Live'
                    ? `All 12 signs are Live for ${activeShortDate}!`
                    : `All 12 signs are ready and scheduled for ${activeShortDate}!`
                  : `${12 - readyCount} sign${12 - readyCount > 1 ? 's' : ''} aren’t ready for ${activeShortDate}. Signs left empty show “Updating soon” on the website.`}
              </p>
            </div>
          </div>

          {/* Main Layout: Signs on top & Form below on mobile, tablet, and Desktop 1024; side-by-side on xl (1280px+) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start min-w-0">
            {/* SIGNS COLUMN: Full width on mobile/tablet/1024, xl:col-span-5 on 1280px+ */}
            <div className="xl:col-span-5 bg-white/[0.035] backdrop-blur-md border border-white/[0.14] rounded-[24px] p-3.5 sm:p-4 shadow-[0_4px_24px_rgba(0,0,0,0.18)] flex flex-col justify-between">
              <div>
                {/* Header: Signs + 7/12 ready */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                  <h2 className="font-serif text-[18px] sm:text-[19px] text-[#f7d2a0] font-normal leading-tight">
                    Signs
                  </h2>
                  <span className="text-xs font-semibold text-[#b9addb]">
                    {readyCount}/12 ready
                  </span>
                </div>

                {/* Grid of Signs: 2 in a row on mobile, and 3 in a row on tablet, desktop 1024, and xl */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-3 gap-2">
                  {filteredSigns.map((sign) => {
                    const k = getForecastKey(sign.id, period, currentDate);
                    const fc =
                      forecasts[k] ||
                      (period === 'daily' && toIsoDate(currentDate) === '2026-10-30'
                        ? forecasts[sign.id]
                        : null);

                    const currentStatus: HoroscopeStatus = getEffectiveStatus(fc, period, currentDate);
                    const isSelected = sign.id === activeSignId;

                    const statusStyles = {
                      Live: {
                        dot: 'bg-[#3fd07a] shadow-[0_0_8px_#3fd07a]',
                        text: 'text-[#3fd07a]',
                        bar: 'bg-[#3fd07a]',
                      },
                      Scheduled: {
                        dot: 'bg-[#7fb3ff] shadow-[0_0_8px_#7fb3ff]',
                        text: 'text-[#7fb3ff]',
                        bar: 'bg-[#7fb3ff]',
                      },
                      Draft: {
                        dot: 'bg-[#f2c94c] shadow-[0_0_8px_#f2c94c]',
                        text: 'text-[#f2c94c]',
                        bar: 'bg-[#f2c94c]',
                      },
                      Missing: {
                        dot: 'bg-[#ff7b7b] shadow-[0_0_8px_#ff7b7b]',
                        text: 'text-[#ff7b7b]',
                        bar: 'bg-[#ff7b7b]',
                      },
                    }[currentStatus];

                    return (
                      <button
                        key={sign.id}
                        type="button"
                        onClick={() => {
                          setActiveSignId(sign.id);
                          setValidationErrors([]);
                        }}
                        className={`text-left p-2 sm:p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                          isSelected
                            ? 'border-2 border-[#fdd9a3] bg-[#fdd9a3]/10 shadow-[0_0_15px_rgba(253,217,163,0.15)] scale-[1.02]'
                            : 'border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                          {/* Zodiac Sign Icon from Public Website */}
                          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[rgba(253,217,163,0.08)] border border-[rgba(253,217,163,0.2)] flex items-center justify-center shrink-0 p-1">
                            <img
                              src={`/images/horoscope/zodiac-sign-icons/${sign.id}.svg`}
                              alt={sign.name}
                              className="w-full h-full object-contain select-none pointer-events-none"
                              onError={(e) => {
                                const parent = (e.target as HTMLElement).parentElement;
                                if (parent) {
                                  (e.target as HTMLElement).style.display = 'none';
                                  parent.innerText = sign.symbol;
                                }
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-xs sm:text-[13px] text-white truncate leading-tight">
                              {sign.name}
                            </p>
                            <p className={`text-[10px] sm:text-[10.5px] font-semibold truncate mt-0.5 ${statusStyles.text}`}>
                              {currentStatus}
                            </p>
                          </div>
                        </div>

                        {/* Status Dot with Glow beside each sign */}
                        <span className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0 ml-1 ${statusStyles.dot}`} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Status Legend matching screenshot */}
              <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#b9addb]">
                <button
                  type="button"
                  onClick={() => setStatusFilter(statusFilter === 'Live' ? 'All' : 'Live')}
                  className={`flex items-center gap-1.5 transition-colors cursor-pointer ${statusFilter === 'Live' ? 'text-[#3fd07a] font-bold' : 'hover:text-white'}`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#3fd07a]" />
                  <span>Live</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setStatusFilter(statusFilter === 'Scheduled' ? 'All' : 'Scheduled')
                  }
                  className={`flex items-center gap-1.5 transition-colors cursor-pointer ${statusFilter === 'Scheduled' ? 'text-[#7fb3ff] font-bold' : 'hover:text-white'}`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#7fb3ff]" />
                  <span>Scheduled</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter(statusFilter === 'Draft' ? 'All' : 'Draft')}
                  className={`flex items-center gap-1.5 transition-colors cursor-pointer ${statusFilter === 'Draft' ? 'text-[#f2c94c] font-bold' : 'hover:text-white'}`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#f2c94c]" />
                  <span>Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter(statusFilter === 'Missing' ? 'All' : 'Missing')}
                  className={`flex items-center gap-1.5 transition-colors cursor-pointer ${statusFilter === 'Missing' ? 'text-[#ff7b7b] font-bold' : 'hover:text-white'}`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#ff7b7b]" />
                  <span>Missing</span>
                </button>
              </div>
            </div>

            {/* RIGHT / BELOW COLUMN: Sign Forecast Editor Panel */}
            <div className="xl:col-span-7 bg-white/[0.035] backdrop-blur-md border border-white/[0.14] rounded-[24px] p-4 sm:p-5 lg:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0 space-y-4">
              {/* Selected Sign Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Big Zodiac Sign SVG Badge from Public Website */}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-[rgba(253,217,163,0.4)] bg-[rgba(253,217,163,0.1)] flex items-center justify-center p-2 shrink-0 shadow-[0_0_15px_rgba(253,217,163,0.15)]">
                    <img
                      src={`/images/horoscope/zodiac-sign-icons/${activeSignInfo.id}.svg`}
                      alt={activeSignInfo.name}
                      className="w-full h-full object-contain select-none pointer-events-none"
                      onError={(e) => {
                        const parent = (e.target as HTMLElement).parentElement;
                        if (parent) {
                          (e.target as HTMLElement).style.display = 'none';
                          parent.innerText = activeSignInfo.symbol;
                        }
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-serif text-[clamp(1.25rem,1.1rem_+_0.6vw,1.625rem)] text-white leading-tight font-normal truncate">
                      {activeSignInfo.name}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-[#b9addb] mt-0.5 truncate">
                      <span>
                        {activeSignInfo.element} · ruled by {activeSignInfo.rulingPlanet} ·{' '}
                        {activeSignInfo.quality} · {activePeriodLabel}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-2.5 self-start sm:self-auto shrink-0">
                  {/* Status Badge */}
                  <span
                    className={`px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border text-[11px] sm:text-xs font-bold ${
                      activeForecast.status === 'Scheduled'
                        ? 'bg-[#7fb3ff]/15 text-[#7fb3ff] border-[#7fb3ff]/40'
                        : activeForecast.status === 'Live'
                        ? 'bg-[#3fd07a]/15 text-[#3fd07a] border-[#3fd07a]/40'
                        : activeForecast.status === 'Draft'
                        ? 'bg-[rgba(242,201,76,0.15)] text-[#f2c94c] border-[#f2c94c]'
                        : 'bg-[#ff7b7b]/15 text-[#ff7b7b] border-[#ff7b7b]/40'
                    }`}
                  >
                    {activeForecast.status}
                  </span>

                  {/* Write vs Preview Toggle Pills */}
                  <div className="inline-flex bg-white/[0.05] p-0.5 rounded-full border border-white/10 text-xs">
                    <button
                      type="button"
                      onClick={() => setViewMode('write')}
                      className={`px-3 py-1 rounded-full font-bold transition-all cursor-pointer ${
                        viewMode === 'write'
                          ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm'
                          : 'text-[#b9addb] hover:text-white'
                      }`}
                    >
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      className={`px-3 py-1 rounded-full font-bold transition-all cursor-pointer ${
                        viewMode === 'preview'
                          ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm'
                          : 'text-[#b9addb] hover:text-white'
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                </div>
              </div>

              {/* Sub-toolbar: Start from yesterday's text & Clear */}
              <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={handleStartFromYesterday}
                  className="text-xs px-3 sm:px-3.5 py-1.5 rounded-full border border-white/20 bg-white/[0.04] text-[#f3eefb] hover:bg-white/[0.08] transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Copy forecast from previous period of this sign"
                >
                  <Copy className="w-3.5 h-3.5 text-[#fdd9a3] shrink-0" />
                  <span className="truncate">
                    {period === 'daily'
                      ? 'Start from yesterday’s text'
                      : period === 'weekly'
                      ? 'Start from last week’s text'
                      : period === 'monthly'
                      ? 'Start from last month’s text'
                      : 'Start from last year’s text'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  className="text-xs text-[#b9addb] hover:text-[#ff7b7b] cursor-pointer transition-colors px-2 py-1"
                  title="Empty all fields and set status to Missing"
                >
                  Clear
                </button>
              </div>

              {/* Form Content */}
              {viewMode === 'write' ? (
                <div className="space-y-4">
                  {/* 1. Overview */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[13.5px] font-bold text-white flex items-center gap-1.5">
                        <span>Overview</span>
                        {validationErrors.includes('overview') && (
                          <span className="text-[#ff7b7b] text-xs font-normal">*required</span>
                        )}
                      </label>
                      <span className="text-xs text-[#fdd9a3] font-medium">
                        {countWords(activeForecast.overview)} words
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={activeForecast.overview}
                      onChange={(e) => handleFieldChange('overview', e.target.value)}
                      placeholder={`Enter ${period} overview forecast for ${activeSignInfo.name}...`}
                      className={`w-full p-3.5 rounded-xl bg-[rgba(255,255,255,0.07)] border ${
                        validationErrors.includes('overview')
                          ? 'border-[#ff7b7b] ring-1 ring-[#ff7b7b]'
                          : 'border-[rgba(255,255,255,0.16)] focus:border-[#fdd9a3]'
                      } text-[14px] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none transition-all resize-y leading-relaxed`}
                    />
                    {validationErrors.includes('overview') && (
                      <p className="text-[11px] text-[#ff7b7b] font-medium">
                        Overview forecast is required before scheduling or going live.
                      </p>
                    )}
                  </div>

                  {/* 2. Career - Separate Line (One Below the Other) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[13.5px] font-bold text-white flex items-center gap-1.5">
                        <span>Career</span>
                        {validationErrors.includes('career') && (
                          <span className="text-[#ff7b7b] text-xs font-normal">*required</span>
                        )}
                      </label>
                      <span className="text-xs text-[#fdd9a3] font-medium">
                        {countWords(activeForecast.career)} words
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={activeForecast.career}
                      onChange={(e) => handleFieldChange('career', e.target.value)}
                      placeholder="Work, projects, and professional decisions…"
                      className={`w-full p-3.5 rounded-xl bg-[rgba(255,255,255,0.07)] border ${
                        validationErrors.includes('career')
                          ? 'border-[#ff7b7b] ring-1 ring-[#ff7b7b]'
                          : 'border-[rgba(255,255,255,0.16)] focus:border-[#fdd9a3]'
                      } text-[14px] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none transition-all resize-y leading-relaxed`}
                    />
                    {validationErrors.includes('career') && (
                      <p className="text-[11px] text-[#ff7b7b] font-medium">Career forecast is required</p>
                    )}
                  </div>

                  {/* 3. Love & relationships - Separate Line (One Below the Other) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[13.5px] font-bold text-white flex items-center gap-1.5">
                        <span>Love &amp; relationships</span>
                        {validationErrors.includes('love') && (
                          <span className="text-[#ff7b7b] text-xs font-normal">*required</span>
                        )}
                      </label>
                      <span className="text-xs text-[#fdd9a3] font-medium">
                        {countWords(activeForecast.love)} words
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={activeForecast.love}
                      onChange={(e) => handleFieldChange('love', e.target.value)}
                      placeholder="Partners, family, romance, and friendships…"
                      className={`w-full p-3.5 rounded-xl bg-[rgba(255,255,255,0.07)] border ${
                        validationErrors.includes('love')
                          ? 'border-[#ff7b7b] ring-1 ring-[#ff7b7b]'
                          : 'border-[rgba(255,255,255,0.16)] focus:border-[#fdd9a3]'
                      } text-[14px] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none transition-all resize-y leading-relaxed`}
                    />
                    {validationErrors.includes('love') && (
                      <p className="text-[11px] text-[#ff7b7b] font-medium">Love &amp; relationships forecast is required</p>
                    )}
                  </div>

                  {/* 4. Finance - Separate Line (One Below the Other) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[13.5px] font-bold text-white flex items-center gap-1.5">
                        <span>Finance</span>
                        {validationErrors.includes('finance') && (
                          <span className="text-[#ff7b7b] text-xs font-normal">*required</span>
                        )}
                      </label>
                      <span className="text-xs text-[#fdd9a3] font-medium">
                        {countWords(activeForecast.finance)} words
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={activeForecast.finance}
                      onChange={(e) => handleFieldChange('finance', e.target.value)}
                      placeholder="Money, investments, and spending forecast…"
                      className={`w-full p-3.5 rounded-xl bg-[rgba(255,255,255,0.07)] border ${
                        validationErrors.includes('finance')
                          ? 'border-[#ff7b7b] ring-1 ring-[#ff7b7b]'
                          : 'border-[rgba(255,255,255,0.16)] focus:border-[#fdd9a3]'
                      } text-[14px] text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none transition-all resize-y leading-relaxed`}
                    />
                    {validationErrors.includes('finance') && (
                      <p className="text-[11px] text-[#ff7b7b] font-medium">Finance forecast is required</p>
                    )}
                  </div>

                  {/* 3. Lucky Attributes Row (3 Columns: Number, Colour, Direction) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    {/* Lucky Number: NUMBERS ONLY */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs text-[#b9addb]">Lucky number</label>
                        {validationErrors.includes('luckyNumber') && (
                          <span className="text-[#ff7b7b] text-[10px] font-bold">*required</span>
                        )}
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={activeForecast.luckyNumber}
                        onChange={(e) => {
                          const numOnly = e.target.value.replace(/[^0-9]/g, '');
                          handleFieldChange('luckyNumber', numOnly);
                        }}
                        onKeyDown={(e) => {
                          if (
                            !/^[0-9]$/.test(e.key) &&
                            !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key) &&
                            !e.ctrlKey &&
                            !e.metaKey
                          ) {
                            e.preventDefault();
                          }
                        }}
                        placeholder="e.g. 7"
                        className={`w-full h-11 px-3.5 rounded-xl bg-[rgba(255,255,255,0.07)] border ${
                          validationErrors.includes('luckyNumber')
                            ? 'border-[#ff7b7b] ring-1 ring-[#ff7b7b]'
                            : 'border-[rgba(255,255,255,0.16)] focus:border-[#fdd9a3]'
                        } text-[14px] text-white font-bold focus:outline-none`}
                      />
                      {validationErrors.includes('luckyNumber') && (
                        <p className="text-[10px] text-[#ff7b7b] font-medium">Numbers only (required)</p>
                      )}
                    </div>

                    {/* Lucky Colour Dropdown */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs text-[#b9addb]">Lucky colour</label>
                        {validationErrors.includes('luckyColor') && (
                          <span className="text-[#ff7b7b] text-[10px] font-bold">*required</span>
                        )}
                      </div>
                      <select
                        value={activeForecast.luckyColor || 'Gold'}
                        onChange={(e) => handleFieldChange('luckyColor', e.target.value)}
                        className={`w-full h-11 px-3 rounded-xl bg-[#1d1238] border ${
                          validationErrors.includes('luckyColor')
                            ? 'border-[#ff7b7b] ring-1 ring-[#ff7b7b]'
                            : 'border-[rgba(255,255,255,0.16)] focus:border-[#fdd9a3]'
                        } text-[14px] text-white focus:outline-none cursor-pointer`}
                      >
                        <option value="Gold">Gold</option>
                        <option value="Silver">Silver</option>
                        <option value="Coral Red">Coral Red</option>
                        <option value="Emerald Green">Emerald Green</option>
                        <option value="Royal Blue">Royal Blue</option>
                        <option value="Sunny Yellow">Sunny Yellow</option>
                        <option value="Rose Quartz">Rose Quartz</option>
                        <option value="Deep Crimson">Deep Crimson</option>
                        <option value="Royal Purple">Royal Purple</option>
                      </select>
                      {validationErrors.includes('luckyColor') && (
                        <p className="text-[10px] text-[#ff7b7b] font-medium">Colour required</p>
                      )}
                    </div>

                    {/* Lucky Direction Dropdown */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs text-[#b9addb]">Lucky direction</label>
                        {validationErrors.includes('luckyDirection') && (
                          <span className="text-[#ff7b7b] text-[10px] font-bold">*required</span>
                        )}
                      </div>
                      <select
                        value={activeForecast.luckyDirection}
                        onChange={(e) => handleFieldChange('luckyDirection', e.target.value)}
                        className={`w-full h-11 px-3 rounded-xl bg-[#1d1238] border ${
                          validationErrors.includes('luckyDirection')
                            ? 'border-[#ff7b7b] ring-1 ring-[#ff7b7b]'
                            : 'border-[rgba(255,255,255,0.16)] focus:border-[#fdd9a3]'
                        } text-[14px] text-white focus:outline-none cursor-pointer`}
                      >
                        <option value="">Choose…</option>
                        <option value="East">East</option>
                        <option value="West">West</option>
                        <option value="North">North</option>
                        <option value="South">South</option>
                        <option value="North-East">North-East</option>
                        <option value="North-West">North-West</option>
                        <option value="South-East">South-East</option>
                        <option value="South-West">South-West</option>
                      </select>
                      {validationErrors.includes('luckyDirection') && (
                        <p className="text-[10px] text-[#ff7b7b] font-medium">Direction required</p>
                      )}
                    </div>
                  </div>

                  {/* 4. Lucky Time Range: Two Distinct Pickers (From Time & To Time) with Full Manual Entry */}
                  <div className="p-3.5 rounded-2xl bg-[rgba(255,255,255,0.03)] border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs text-[#b9addb] font-bold flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#fdd9a3]" />
                        <span>Lucky Time Window</span>
                        {validationErrors.includes('luckyTime') && (
                          <span className="text-[#ff7b7b] text-[10px] font-bold">*both required</span>
                        )}
                      </label>
                      {activeForecast.luckyTime && (
                        <span className="text-xs text-[#fdd9a3] font-semibold bg-[#fdd9a3]/10 px-2.5 py-0.5 rounded-full border border-[#fdd9a3]/30">
                          {activeForecast.luckyTime}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* From Time: Type manually OR click clock picker */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs text-[#b9addb]">From Time</label>
                          {validationErrors.includes('luckyTime') && !timeParts.from && (
                            <span className="text-[#ff7b7b] text-[10px] font-bold">*required</span>
                          )}
                        </div>
                        <div
                          className={`relative flex items-center h-11 rounded-xl bg-[rgba(255,255,255,0.07)] border transition-all ${
                            validationErrors.includes('luckyTime') && !timeParts.from
                              ? 'border-[#ff7b7b] ring-1 ring-[#ff7b7b]'
                              : 'border-[rgba(255,255,255,0.16)] focus-within:border-[#fdd9a3]'
                          }`}
                        >
                          <input
                            type="text"
                            value={timeParts.from}
                            onChange={(e) => handleTimePartChange('from', e.target.value)}
                            placeholder="e.g. 11:30 am"
                            className="w-full h-full pl-3.5 pr-10 bg-transparent text-[13px] text-white placeholder:text-[#b9addb]/40 focus:outline-none"
                            title="Type start time manually or click clock icon to pick"
                          />
                          <div
                            className="absolute right-2.5 w-7 h-7 flex items-center justify-center rounded-lg text-[#fdd9a3] hover:bg-white/10 transition-colors cursor-pointer"
                            title="Click to pick From Time"
                          >
                            <Clock className="w-4 h-4 pointer-events-none" />
                            <input
                              type="time"
                              value={to24Hour(timeParts.from)}
                              onChange={(e) => handleTimePickerSelect('from', e.target.value)}
                              className="absolute inset-0 opacity-0 cursor-pointer [color-scheme:dark]"
                              title="Pick From Time"
                            />
                          </div>
                        </div>
                        {validationErrors.includes('luckyTime') && !timeParts.from && (
                          <p className="text-[10px] text-[#ff7b7b] font-medium">Please enter From time</p>
                        )}
                      </div>

                      {/* To Time: Type manually OR click clock picker */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs text-[#b9addb]">To Time</label>
                          {validationErrors.includes('luckyTime') && !timeParts.to && (
                            <span className="text-[#ff7b7b] text-[10px] font-bold">*required</span>
                          )}
                        </div>
                        <div
                          className={`relative flex items-center h-11 rounded-xl bg-[rgba(255,255,255,0.07)] border transition-all ${
                            validationErrors.includes('luckyTime') && !timeParts.to
                              ? 'border-[#ff7b7b] ring-1 ring-[#ff7b7b]'
                              : 'border-[rgba(255,255,255,0.16)] focus-within:border-[#fdd9a3]'
                          }`}
                        >
                          <input
                            type="text"
                            value={timeParts.to}
                            onChange={(e) => handleTimePartChange('to', e.target.value)}
                            placeholder="e.g. 1:00 pm"
                            className="w-full h-full pl-3.5 pr-10 bg-transparent text-[13px] text-white placeholder:text-[#b9addb]/40 focus:outline-none"
                            title="Type end time manually or click clock icon to pick"
                          />
                          <div
                            className="absolute right-2.5 w-7 h-7 flex items-center justify-center rounded-lg text-[#fdd9a3] hover:bg-white/10 transition-colors cursor-pointer"
                            title="Click to pick To Time"
                          >
                            <Clock className="w-4 h-4 pointer-events-none" />
                            <input
                              type="time"
                              value={to24Hour(timeParts.to)}
                              onChange={(e) => handleTimePickerSelect('to', e.target.value)}
                              className="absolute inset-0 opacity-0 cursor-pointer [color-scheme:dark]"
                              title="Pick To Time"
                            />
                          </div>
                        </div>
                        {validationErrors.includes('luckyTime') && !timeParts.to && (
                          <p className="text-[10px] text-[#ff7b7b] font-medium">Please enter To time</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* PREVIEW MODE: EXACT WEBSITE ZODIAC DETAIL PANEL (Frame 264 between Choose Zodiac & What You Will Find) */
                <div className="space-y-2.5 animate-in fade-in">
                  <p className="text-[12px] text-[#b9addb] font-bold tracking-[1.5px] uppercase">
                    HOW IT LOOKS ON THE WEBSITE
                  </p>

                  <div
                    className="rounded-[18px] border border-[#655373] p-5 md:p-6 space-y-5 text-white shadow-2xl relative overflow-hidden"
                    style={{
                      background:
                        'radial-gradient(108.57% 108.57% at 50% -8.57%, rgba(81, 43, 88, 0.95) 0%, rgba(29, 27, 77, 0.98) 100%)',
                    }}
                  >
                    {/* Top Section: Left Sign Identity & Attributes + Vertical Divider + Right Content Area */}
                    <div className="flex flex-col md:flex-row items-stretch gap-6">
                      {/* 1. LEFT SIGN COLUMN: Icon, Name & Attributes */}
                      <div className="w-full md:w-[170px] flex flex-col items-center shrink-0 border-b md:border-b-0 md:border-r border-[rgba(255,240,219,0.18)] pb-5 md:pb-0 md:pr-6">
                        {/* Sign SVG Icon */}
                        <div className="w-[88px] h-[88px] flex items-center justify-center shrink-0 mb-1">
                          <img
                            src={`/images/horoscope/zodiac-sign-icons/${activeSignId}.svg`}
                            alt={activeSignInfo.name}
                            className="w-[84px] h-[84px] object-contain select-none pointer-events-none"
                            onError={(e) => {
                              const target = e.currentTarget;
                              target.style.display = 'none';
                              const parent = target.parentElement;
                              if (parent && !parent.querySelector('.fallback-symbol')) {
                                const span = document.createElement('span');
                                span.className = 'text-5xl text-[#fdd9a3] fallback-symbol';
                                span.innerText = activeSignInfo.symbol;
                                parent.appendChild(span);
                              }
                            }}
                          />
                        </div>

                        {/* Sign Name */}
                        <h3 className="font-serif text-[26px] leading-tight text-[#FFF0DB] text-center font-normal mb-4">
                          {activeSignInfo.name}
                        </h3>

                        {/* Attributes List */}
                        <div className="w-full space-y-2.5">
                          {/* Element */}
                          <div className="flex items-center gap-2.5 py-1.5 border-b border-[#655373]/30">
                            <img
                              src="/images/horoscope/zodiac-detail-panel/element.svg"
                              alt=""
                              className="w-[26px] h-[26px] object-contain shrink-0"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-[#FFF0DB] leading-none">Element</p>
                              <p className="text-[13px] text-[#ECECEC] font-medium leading-tight mt-0.5">
                                {activeSignInfo.element}
                              </p>
                            </div>
                          </div>

                          {/* Ruling Planet */}
                          <div className="flex items-center gap-2.5 py-1.5 border-b border-[#655373]/30">
                            <img
                              src="/images/horoscope/zodiac-detail-panel/ruling-planet.svg"
                              alt=""
                              className="w-[26px] h-[26px] object-contain shrink-0"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-[#FFF0DB] leading-none">Ruling planet</p>
                              <p className="text-[13px] text-[#ECECEC] font-medium leading-tight mt-0.5">
                                {activeSignInfo.rulingPlanet}
                              </p>
                            </div>
                          </div>

                          {/* Quality */}
                          <div className="flex items-center gap-2.5 py-1.5">
                            <img
                              src="/images/horoscope/zodiac-detail-panel/quality.svg"
                              alt=""
                              className="w-[26px] h-[26px] object-contain shrink-0"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-[#FFF0DB] leading-none">Quality</p>
                              <p className="text-[13px] text-[#ECECEC] font-medium leading-tight mt-0.5">
                                {activeSignInfo.quality}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 2. RIGHT CONTENT AREA: Period Tabs + Content Sections */}
                      <div className="flex-1 flex flex-col justify-between min-w-0">
                        <div>
                          {/* Period Horizon Tabs Strip matching website (Daily, Weekly, Monthly, Yearly) */}
                          <div className="flex flex-wrap sm:inline-flex min-h-[36px] items-center rounded-[8px] bg-[rgba(128,99,152,0.3)] p-0.5 mb-3.5 gap-1">
                            {(['daily', 'weekly', 'monthly', 'yearly'] as HoroscopePeriod[]).map((tab) => {
                              const isTabActive = period === tab;
                              return (
                                <button
                                  key={tab}
                                  type="button"
                                  onClick={() => setPeriod(tab)}
                                  className={`h-[30px] px-3.5 rounded-[6px] text-xs font-bold transition-all cursor-pointer ${
                                    isTabActive
                                      ? 'bg-[#FFD8A2] text-[#3a2468] shadow-sm'
                                      : 'text-[#ECECEC] hover:text-white hover:bg-white/[0.06]'
                                  }`}
                                >
                                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                                </button>
                              );
                            })}
                          </div>

                          {/* Heading */}
                          <h4 className="font-serif text-[22px] text-[#FFD8A2] font-normal leading-tight mb-2.5">
                            Today’s Horoscope
                          </h4>

                          {/* Overview paragraph - NO default fake text, says Updating soon... */}
                          <p className="text-[14px] leading-[22px] text-[#ECECEC] mb-3.5">
                            {activeForecast.overview?.trim() ? (
                              activeForecast.overview
                            ) : (
                              <span className="italic text-[#b9addb]/70 font-normal">
                                Updating soon...
                              </span>
                            )}
                          </p>

                          {/* Detailed inline sections - NO default fake text */}
                          <div className="space-y-2 text-[13px] leading-relaxed text-[#ECECEC]">
                            <p>
                              <strong className="text-[#FFD8A2] font-semibold">Career: </strong>
                              {activeForecast.career?.trim() ? (
                                activeForecast.career
                              ) : (
                                <span className="italic text-[#b9addb]/70 font-normal">
                                  Updating soon...
                                </span>
                              )}
                            </p>
                            <p>
                              <strong className="text-[#FFD8A2] font-semibold">Love &amp; relationships: </strong>
                              {activeForecast.love?.trim() ? (
                                activeForecast.love
                              ) : (
                                <span className="italic text-[#b9addb]/70 font-normal">
                                  Updating soon...
                                </span>
                              )}
                            </p>
                            <p>
                              <strong className="text-[#FFD8A2] font-semibold">Finance: </strong>
                              {activeForecast.finance?.trim() ? (
                                activeForecast.finance
                              ) : (
                                <span className="italic text-[#b9addb]/70 font-normal">
                                  Updating soon...
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 3. FOOTER STRIP: 4 Lucky Info items matching website */}
                    <div className="border-t border-[rgba(255,240,219,0.2)] pt-4 mt-2 grid grid-cols-2 md:grid-cols-4 gap-4">
                      {/* Lucky Number */}
                      <div className="flex items-center gap-3">
                        <div className="w-[38px] h-[38px] flex items-center justify-center shrink-0">
                          <img
                            src="/images/horoscope/zodiac-detail-panel/lucky-number.svg"
                            alt=""
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-bold text-[#FFF0DB] leading-tight">Lucky number</p>
                          <p className="text-[14px] font-bold text-[#FFD8A2] leading-tight mt-0.5">
                            {activeForecast.luckyNumber?.trim() || 'Updating soon...'}
                          </p>
                        </div>
                      </div>

                      {/* Lucky Colour */}
                      <div className="flex items-center gap-3">
                        <div className="w-[38px] h-[38px] flex items-center justify-center shrink-0">
                          <img
                            src="/images/horoscope/zodiac-detail-panel/lucky-color.svg"
                            alt=""
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-bold text-[#FFF0DB] leading-tight">Lucky colour</p>
                          <p className="text-[14px] font-medium text-[#ECECEC] leading-tight mt-0.5">
                            {activeForecast.luckyColor?.trim() || 'Updating soon...'}
                          </p>
                        </div>
                      </div>

                      {/* Lucky Direction */}
                      <div className="flex items-center gap-3">
                        <div className="w-[38px] h-[38px] flex items-center justify-center shrink-0">
                          <img
                            src="/images/horoscope/zodiac-detail-panel/lucky-direction.svg"
                            alt=""
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-bold text-[#FFF0DB] leading-tight">Lucky direction</p>
                          <p className="text-[14px] font-medium text-[#ECECEC] leading-tight mt-0.5">
                            {activeForecast.luckyDirection?.trim() || 'Updating soon...'}
                          </p>
                        </div>
                      </div>

                      {/* Lucky Time */}
                      <div className="flex items-center gap-3">
                        <div className="w-[38px] h-[38px] flex items-center justify-center shrink-0">
                          <img
                            src="/images/horoscope/zodiac-detail-panel/lucky-time.svg"
                            alt=""
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-bold text-[#FFF0DB] leading-tight">Lucky time</p>
                          <p className="text-[14px] font-medium text-[#ECECEC] leading-tight mt-0.5 truncate">
                            {activeForecast.luckyTime?.trim() || 'Updating soon...'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Validation Summary Warning Banner */}
              {validationErrors.length > 0 && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#ff7b7b]/15 border border-[#ff7b7b]/40 text-[#ff7b7b] text-xs font-semibold animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bold">Cannot publish or schedule incomplete forecast</p>
                    <p className="text-[#ff7b7b]/90 font-normal">
                      Please complete all required fields ({validationErrors.length} missing):{' '}
                      <span className="font-semibold underline">
                        {validationErrors
                          .map((k) => {
                            const labels: Record<string, string> = {
                              overview: 'Overview',
                              career: 'Career',
                              love: 'Love & relationships',
                              finance: 'Finance',
                              luckyNumber: 'Lucky number',
                              luckyColor: 'Lucky colour',
                              luckyDirection: 'Lucky direction',
                              luckyTime: 'Lucky time',
                            };
                            return labels[k] || k;
                          })
                          .join(', ')}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom Sticky Action Footer */}
              <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#b9addb] w-full sm:w-auto">
                  {timeRelation === 'past' ? (
                    <span className="text-[#ff7b7b]/90 font-semibold">
                      Past period: Publishing &amp; scheduling are disabled.
                    </span>
                  ) : timeRelation === 'current' ? (
                    <span>
                      Current period: Mark Live publishes immediately to the website.
                    </span>
                  ) : (
                    <span>
                      Scheduled posts go live automatically at 12:00 AM IST on {scheduleLiveDateLabel}.
                    </span>
                  )}
                </p>

                <div className="flex items-center flex-wrap gap-2 sm:gap-2.5 self-end sm:self-auto">
                  {/* 1. Save Draft: Always available across past, current, and future */}
                  <button
                    type="button"
                    onClick={() => handleSaveStatus('Draft')}
                    className="px-3.5 sm:px-4 py-2 sm:py-1.5 rounded-full border border-[rgba(242,201,76,0.6)] text-[#f2c94c] hover:bg-[#f2c94c]/10 text-xs font-semibold cursor-pointer transition-all"
                  >
                    Save draft
                  </button>

                  {/* 2. Schedule: ONLY available for FUTURE periods */}
                  {timeRelation === 'future' && (
                    <button
                      type="button"
                      onClick={() => handleSaveStatus('Scheduled')}
                      className="px-4 sm:px-5 py-2 sm:py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] hover:bg-[#ffd8a2] text-xs font-bold shadow-md cursor-pointer transition-all active:scale-95"
                    >
                      Schedule
                    </button>
                  )}

                  {/* 3. Mark Live: ONLY available for CURRENT period */}
                  {timeRelation === 'current' && (
                    <button
                      type="button"
                      onClick={() => handleSaveStatus('Live')}
                      className="px-4 sm:px-5 py-2 sm:py-1.5 rounded-full border border-[rgba(63,208,122,0.6)] text-[#3fd07a] hover:bg-[#3fd07a]/10 text-xs font-semibold cursor-pointer transition-all flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Mark Live</span>
                    </button>
                  )}

                  {/* 4. Next sign button */}
                  <button
                    type="button"
                    onClick={handleNextSign}
                    className="text-xs text-[#f3eefb] hover:text-[#fdd9a3] flex items-center gap-1 cursor-pointer transition-all px-2 py-1.5"
                  >
                    <span>Next sign</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#fdd9a3] text-[#3a2468] px-4 py-2.5 rounded-full font-bold text-[13px] shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <Check className="w-4 h-4 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
