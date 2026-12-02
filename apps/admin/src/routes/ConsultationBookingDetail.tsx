import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { useSidebar } from '../context/SidebarContext';
import { loadSessionsFromStorage } from '../data/initialConsultations';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  HelpCircle,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Phone,
  Search,
  Sparkles,
  User,
  Video,
  X,
  CreditCard,
  List,
  Edit2,
  Plus,
} from 'lucide-react';

export const ConsultationBookingDetail: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { toggleMobile } = useSidebar();

  // Load existing session if ID matches
  const session = useMemo(() => {
    const all = loadSessionsFromStorage();
    if (id) {
      const found = all.find((s) => s.id === id || s.clientName.toLowerCase().includes(id.toLowerCase()));
      if (found) return found;
    }
    // Default to Rahul Mehta (Booking BK-2318) matching html-code.md specification
    return (
      all.find((s) => s.clientName === 'Rahul Mehta') || {
        id: 'BK-2318',
        clientName: 'Rahul Mehta',
        clientInitials: 'RM',
        clientPhone: '+91 98201 66xxx',
        clientEmail: 'rahul.mehta@example.com',
        category: 'Career' as const,
        day: 'WED' as const,
        date: '28',
        fullDate: '2026-10-28',
        time: '6:30 PM',
        timeDisplay: 'Today, 6:30 PM',
        duration: '30 min',
        format: 'Video call' as const,
        fee: '₹2,499',
        paymentStatus: 'paid' as const,
        status: 'confirmed' as const,
        question:
          '“I’ve been offered a partnership to open a second branch of my business in Pune. I want to know if the timing is right in the next 6 months, and whether the partner’s numbers are compatible with mine.”',
        topPx: 406,
        heightPx: 41,
      }
    );
  }, [id]);

  const bookingCode = useMemo(() => {
    if (session.id.startsWith('BK-')) return session.id;
    return 'BK-2318';
  }, [session.id]);

  // Session details in state so reschedule updates it dynamically
  const [consultationDate, setConsultationDate] = useState(session.fullDate || '2026-10-28');
  const [consultationTime, setConsultationTime] = useState(session.time || '6:30 PM');
  const [consultationTimeDisplay, setConsultationTimeDisplay] = useState(session.timeDisplay || 'Today, 6:30 PM');
  const [isRescheduled, setIsRescheduled] = useState(false);

  // Google Meet link with local persistence and dynamic live creation
  const meetStorageKey = `divine_meet_link_${session.id || 'BK-2318'}`;
  const [meetingUrl, setMeetingUrl] = useState(() => {
    return localStorage.getItem(meetStorageKey) || 'meet.google.com/dvn-kqpt-rhm';
  });

  const [isEditingMeetLink, setIsEditingMeetLink] = useState(false);
  const [tempMeetInput, setTempMeetInput] = useState(meetingUrl);

  const fullMeetUrl = meetingUrl.startsWith('http') ? meetingUrl : `https://${meetingUrl}`;

  // Save customized or live-generated Google Meet URL
  const handleSaveMeetLink = (customUrl?: string) => {
    const raw = (customUrl !== undefined ? customUrl : tempMeetInput).trim();
    if (!raw) {
      showToast('Please enter a valid Google Meet link or code');
      return;
    }
    let clean = raw.replace(/^https?:\/\//i, '').replace(/\/$/, '');
    if (!clean.includes('meet.google.com') && !clean.includes('/')) {
      clean = `meet.google.com/${clean}`;
    }
    setMeetingUrl(clean);
    localStorage.setItem(meetStorageKey, clean);
    setIsEditingMeetLink(false);
    showToast(`Google Meet link saved: ${clean}`);
  };

  // Launch official Google Meet live meeting creator
  const handleCreateOnGoogleMeet = () => {
    window.open('https://meet.google.com/new', '_blank', 'noopener,noreferrer');
    setIsEditingMeetLink(true);
    showToast('Google Meet opened in a new tab! Once created, paste your meeting link here.');
  };

  // Activity Timeline State
  const [activities, setActivities] = useState<
    Array<{ id: string; title: string; time: string; color: string; isUpcoming?: boolean }>
  >([
    {
      id: 'act-1',
      title: 'Reminder scheduled for 5:30 PM today',
      time: 'Upcoming',
      color: '#c49bff',
      isUpcoming: true,
    },
    {
      id: 'act-2',
      title: 'Confirmed and meeting link sent on WhatsApp',
      time: '26 Oct, 10:02 AM',
      color: '#7fb3ff',
    },
    {
      id: 'act-3',
      title: 'Payment of ₹2,499 received',
      time: '25 Oct, 9:12 PM',
      color: '#3fd07a',
    },
    {
      id: 'act-4',
      title: 'Booked on the website',
      time: '25 Oct, 9:10 PM',
      color: '#fdd9a3',
    },
  ]);

  // Session Notes state with localStorage persistence
  const storageKey = `divine_booking_notes_${session.id || 'BK-2318'}`;
  const [notes, setNotes] = useState(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) return saved;
    return 'Prep: Life Path 2 vs partner’s 6, generally supportive. Personal year 9 ends in Aug, so new ventures fit better after that. Check the name number for the new branch.';
  });
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Handle note change with autosave
  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNotes(val);
    setSaveStatus('saving');
    localStorage.setItem(storageKey, val);
    setTimeout(() => {
      setSaveStatus('saved');
    }, 600);
  };

  // Reschedule Modal
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [newDate, setNewDate] = useState('2026-10-29');
  const [newTime, setNewTime] = useState('6:30 PM');

  // Copy Meeting Link
  const handleCopyMeetingLink = () => {
    navigator.clipboard?.writeText(fullMeetUrl);
    showToast('Meeting link copied to clipboard!');
  };

  // Helper to extract a usable WhatsApp phone number
  const getWhatsAppPhone = () => {
    let digits = (session.clientPhone || '').replace(/[^0-9]/g, '');
    if (digits.length < 10) {
      digits = '919820166000';
    } else if (!digits.startsWith('91') && digits.length === 10) {
      digits = '91' + digits;
    }
    return digits;
  };

  // Send WhatsApp Link Again
  const handleSendLinkAgain = () => {
    const phone = getWhatsAppPhone();
    const text = encodeURIComponent(
      `Namaste ${session.clientName},\n\nHere is the Google Meet link for our upcoming Divine Infinity numerology consultation (${consultationTimeDisplay}):\n\n🔗 ${fullMeetUrl}\n\nLooking forward to our session!`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
    showToast(`Opening WhatsApp to send link to ${session.clientName}...`);
  };

  // Confirm Reschedule and automatically trigger WhatsApp message
  const handleConfirmReschedule = () => {
    setIsRescheduleOpen(false);

    // Format new date into readable display (e.g., Thursday, 29 Oct 2026)
    let formattedDate = newDate;
    try {
      const d = new Date(newDate + 'T00:00:00');
      formattedDate = d.toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      // fallback
    }

    const newTimeDisplay = `${formattedDate}, ${newTime}`;
    setConsultationDate(newDate);
    setConsultationTime(newTime);
    setConsultationTimeDisplay(newTimeDisplay);
    setIsRescheduled(true);

    // Prepend new activity
    const now = new Date();
    const timeStr = `Today, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    setActivities((prev) => [
      {
        id: `resched-${Date.now()}`,
        title: `Rescheduled to ${formattedDate} at ${newTime} (WhatsApp notification sent)`,
        time: timeStr,
        color: '#fdd9a3',
      },
      ...prev,
    ]);

    // Automatically trigger WhatsApp reschedule message
    const phone = getWhatsAppPhone();
    const message = `Namaste ${session.clientName},\n\nYour Divine Infinity numerology consultation has been rescheduled.\n\n📅 New Date & Time: ${formattedDate} at ${newTime}\n🔗 Google Meet Link: ${fullMeetUrl}\n📹 Format: Google Meet video call\n\nPlease let us know if this works well for you or if you need any adjustments. Looking forward to our session!`;

    const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    showToast(`Consultation rescheduled to ${formattedDate} at ${newTime}. WhatsApp notification opened!`);
  };

  // Download Invoice
  const handleDownloadInvoice = (e: React.MouseEvent) => {
    e.preventDefault();
    showToast(`Downloading invoice INV-2052 for ${session.clientName}...`);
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
      <div className="flex-1 flex flex-col gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] min-w-0 max-w-[1320px] w-full mx-auto pb-16">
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
            <div className="flex items-center gap-2 truncate">
              <Link
                to="/consultations"
                className="text-[clamp(0.9rem,0.85rem_+_0.25vw,1.05rem)] text-[#b9addb] hover:text-[#fdd9a3] transition-colors truncate"
              >
                Consultations
              </Link>
              <span className="text-white/40">/</span>
              <h1 className="text-[clamp(1rem,0.92rem_+_0.35vw,1.25rem)] font-normal text-[#f3eefb] m-0 truncate">
                Booking {bookingCode}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Search Input Bar */}
            <label className="hidden md:flex items-center gap-2 h-9 sm:h-10 px-3 rounded-[10px] bg-white/[0.08] border border-transparent focus-within:border-white/[0.2] transition-all w-[clamp(150px,120px_+_6vw,260px)]">
              <Search className="w-4 h-4 text-[#b9addb] shrink-0" />
              <input
                type="text"
                placeholder="Search clients, bookings…"
                className="bg-transparent text-xs sm:text-sm text-[#f3eefb] placeholder-[#b9addb]/60 outline-none w-full"
              />
            </label>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={() => showToast('10 new booking notifications')}
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-[10px] bg-white/[0.08] hover:bg-white/[0.14] flex items-center justify-center text-[#f3eefb] transition-colors cursor-pointer shrink-0"
              title="Notifications"
            >
              <Clock className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 bg-[#ff6b6b] text-white text-[10px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
                10
              </span>
            </button>

            {/* Avatar Pill */}
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-white/20 bg-[#fdd9a3]/20 flex items-center justify-center text-[#fdd9a3] font-bold text-xs shrink-0">
              TM
            </div>
          </div>
        </header>

        {/* Back Link to Consultations */}
        <div>
          <Link
            to="/consultations"
            className="inline-flex items-center gap-2 text-[clamp(11px,10.5px_+_0.1vw,12.5px)] font-bold uppercase tracking-[1.5px] text-[#b9addb] hover:text-[#fdd9a3] transition-colors group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span>BACK TO CONSULTATIONS</span>
          </Link>
        </div>

        {/* Section 0: Hero Booking Card */}
        <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-[18px] shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
          {/* Left Info: Avatar + Title + Status + Countdown */}
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            {/* Initials Avatar */}
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#fdd9a3]/15 border border-[#fdd9a3]/40 text-[#fdd9a3] font-serif font-bold text-lg sm:text-xl flex items-center justify-center shrink-0 shadow-sm">
              {session.clientInitials || 'RM'}
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              {/* Name & Confirmed Badge */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-serif text-[clamp(20px,18px_+_0.5vw,26px)] font-normal text-[#f3eefb] m-0 leading-tight">
                  {session.clientName}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#3fd07a]/15 text-[#3fd07a] border border-[#3fd07a]/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3fd07a] animate-pulse" />
                  Confirmed
                </span>
              </div>

              {/* Subtitle */}
              <p className="text-[clamp(12px,11.5px_+_0.1vw,13.5px)] text-[#b9addb] m-0">
                {session.category} consultation ·{' '}
                <strong className="text-[#f7d2a0] font-bold">{consultationTimeDisplay}</strong> ·{' '}
                {session.duration} · Booking {bookingCode}
              </p>

              {/* Countdown Strip */}
              <p className="text-[clamp(11.5px,11px_+_0.1vw,12.5px)] text-[#b9addb]/80 m-0 flex items-center gap-1.5 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-[#fdd9a3] shrink-0" />
                <span>
                  {isRescheduled
                    ? `Rescheduled to ${consultationDate} at ${consultationTime}. Reminder scheduled 1 hour before.`
                    : 'Starts in 4 h 10 min. Reminder goes out at 5:30 PM.'}
                </span>
              </p>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap shrink-0">
            {/* Join Call */}
            <a
              href={fullMeetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial h-10 px-4 sm:px-5 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-95"
            >
              <Video className="w-4 h-4" />
              <span>Join call</span>
            </a>

            {/* Reschedule */}
            <button
              type="button"
              onClick={() => setIsRescheduleOpen(true)}
              className="flex-1 sm:flex-initial h-10 px-4 sm:px-5 rounded-full border border-white/20 hover:border-white/40 bg-white/[0.05] hover:bg-white/[0.1] text-[#f3eefb] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <Calendar className="w-4 h-4 text-[#fdd9a3]" />
              <span>Reschedule</span>
            </button>

            {/* More Options */}
            <button
              type="button"
              onClick={() => showToast('Booking options menu')}
              className="w-10 h-10 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] flex items-center justify-center text-[#b9addb] hover:text-white transition-colors cursor-pointer shrink-0"
              title="More options"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
        </section>

        {/* 2-Column Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4 sm:gap-5 items-start">
          {/* LEFT COLUMN: Question & Details + Session Notes */}
          <div className="flex flex-col gap-4 sm:gap-5 min-w-0">
            {/* Section 1: Their question & DETAILS FOR THE READING */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              {/* Header */}
              <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </span>
                <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                  Their question
                </h2>
              </div>

              {/* Quote Block */}
              <p className="text-[clamp(13px,12.5px_+_0.15vw,14.5px)] text-[#f3eefb] m-0 italic bg-white/[0.03] p-3.5 sm:p-4 rounded-xl border border-white/5 leading-relaxed">
                {session.question ||
                  '“I’ve been offered a partnership to open a second branch of my business in Pune. I want to know if the timing is right in the next 6 months, and whether the partner’s numbers are compatible with mine.”'}
              </p>

              {/* Subheading: DETAILS FOR THE READING */}
              <p className="text-[11px] font-bold uppercase tracking-[2px] text-[#b9addb]/70 pt-2 border-t border-white/10 m-0">
                DETAILS FOR THE READING
              </p>

              {/* 6-Grid Detail Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {/* 1. Full birth name */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Full birth name</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0 truncate">Rahul Ashok Mehta</p>
                </div>

                {/* 2. Date of birth */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Date of birth</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0">12 Aug 1988</p>
                </div>

                {/* 3. Time of birth */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Time of birth</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0">6:45 AM</p>
                </div>

                {/* 4. Place of birth */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Place of birth</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0 truncate">Mumbai, Maharashtra</p>
                </div>

                {/* 5. Partner's name */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Partner’s name</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0 truncate">Nikhil Sharma</p>
                </div>

                {/* 6. Partner's date of birth */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Partner’s date of birth</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0">3 Jan 1986</p>
                </div>
              </div>

              {/* Category Focus Area Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#7fb3ff]/15 text-[#7fb3ff] border border-[#7fb3ff]/30">
                  Business expansion
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#c49bff]/15 text-[#c49bff] border border-[#c49bff]/30">
                  Partnership
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#fdd9a3]/15 text-[#fdd9a3] border border-[#fdd9a3]/30">
                  Timing
                </span>
              </div>
            </section>

            {/* Section 2: Session Notes */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              {/* Header */}
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                    <FileText className="w-4 h-4" />
                  </span>
                  <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                    Session notes
                  </h2>
                </div>
                {/* Auto-save status */}
                <span
                  className={`text-xs font-semibold flex items-center gap-1 transition-opacity ${
                    saveStatus === 'saved' ? 'text-[#3fd07a]' : 'text-[#fdd9a3] opacity-80'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{saveStatus === 'saved' ? '✓ Saved' : 'Saving...'}</span>
                </span>
              </div>

              <p className="text-xs text-[#b9addb]/75 m-0 -mt-1">
                Private. Only admins see these. They’re saved as you type.
              </p>

              {/* Textarea Editor */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-[#b9addb] font-medium sr-only">Session notes</label>
                <textarea
                  value={notes}
                  onChange={handleNotesChange}
                  rows={4}
                  placeholder="Add private observations, chart interpretations, or remedy recommendations..."
                  className="w-full min-h-[110px] p-3 sm:p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.12] text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] transition-colors leading-relaxed resize-y placeholder-[#b9addb]/40"
                />
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Meeting + Payment + About Client + Activity */}
          <div className="flex flex-col gap-4 sm:gap-5 min-w-0">
            {/* Section 3: Meeting Card */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                    <Video className="w-4 h-4" />
                  </span>
                  <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                    Meeting
                  </h2>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Create Live Room on Google Meet */}
                  <button
                    type="button"
                    onClick={handleCreateOnGoogleMeet}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-[#fdd9a3] hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                    title="Open Google Meet to create an official live meeting room"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#fdd9a3]" />
                    <span>Create on Google</span>
                  </button>

                  {/* Edit link button */}
                  {!isEditingMeetLink && (
                    <button
                      type="button"
                      onClick={() => {
                        setTempMeetInput(meetingUrl);
                        setIsEditingMeetLink(true);
                      }}
                      className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-[#b9addb] hover:text-[#fdd9a3] transition-colors cursor-pointer"
                      title="Edit or paste your Google Meet link"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Meeting Link Box (Display or Edit mode) */}
              {isEditingMeetLink ? (
                <div className="bg-white/[0.06] border border-[#fdd9a3]/40 rounded-xl p-3 flex flex-col gap-2">
                  <label className="text-[11.5px] text-[#b9addb] font-medium">
                    Paste your working Google Meet link / code:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tempMeetInput}
                      onChange={(e) => setTempMeetInput(e.target.value)}
                      placeholder="meet.google.com/xxx-yyyy-zzz"
                      className="flex-1 h-9 px-3 rounded-lg bg-black/40 border border-white/20 text-xs font-mono text-[#fdd9a3] focus:outline-none focus:border-[#fdd9a3]"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveMeetLink()}
                      className="h-9 px-3.5 rounded-lg bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-xs shadow-sm transition-all cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTempMeetInput(meetingUrl);
                        setIsEditingMeetLink(false);
                      }}
                      className="h-9 px-2.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs text-[#b9addb] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#b9addb]/80 pt-1 border-t border-white/5">
                    <span>Need a new meeting on Google?</span>
                    <button
                      type="button"
                      onClick={handleCreateOnGoogleMeet}
                      className="text-[#fdd9a3] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <span>Open meet.google.com/new</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white/[0.05] border border-white/10 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <a
                    href={fullMeetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs sm:text-[12.5px] text-[#fdd9a3] hover:underline truncate"
                    title="Open working Google Meet call"
                  >
                    {meetingUrl}
                  </a>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyMeetingLink}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-[#b9addb] hover:text-white transition-colors cursor-pointer"
                      title="Copy meeting link"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTempMeetInput(meetingUrl);
                        setIsEditingMeetLink(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-[#b9addb] hover:text-[#fdd9a3] transition-colors cursor-pointer"
                      title="Edit meeting link"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={fullMeetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg hover:bg-white/10 text-[#b9addb] hover:text-white transition-colors cursor-pointer"
                      title="Open Google Meet in new tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}

              {/* Format & Reminder 2-column info */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Format</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5 truncate">Google Meet video call</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Reminder</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5 truncate">WhatsApp, 1 hour before</p>
                </div>
              </div>

              {/* Send link again button with authentic WhatsApp icon */}
              <button
                type="button"
                onClick={handleSendLinkAgain}
                className="w-full h-9 rounded-full border border-[#25D366]/30 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-xs font-semibold text-[#f3eefb] flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-95 shadow-sm"
              >
                <svg
                  className="w-4 h-4 text-[#25D366] fill-current shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.28-2.42 5.84a8.18 8.18 0 0 1-5.82 2.41h-.01c-1.42 0-2.82-.37-4.04-1.08l-.29-.17-3.03.8 0.81-2.96-.19-.3a8.19 8.19 0 0 1-1.28-4.54c0-4.54 3.7-8.24 8.24-8.24zm-3.57 4.14c-.2 0-.43.08-.66.33-.23.25-.87.85-.87 2.08 0 1.22.89 2.41 1.02 2.58.12.17 1.76 2.68 4.25 3.76.59.26 1.06.41 1.42.53.6.19 1.14.16 1.57.1.48-.07 1.48-.6 1.69-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.17-.48-.29-.26-.12-1.48-.73-1.71-.81-.23-.08-.39-.12-.56.12-.17.25-.66.81-.81.98-.15.17-.3.19-.55.07-.26-.12-1.08-.4-2.06-1.27-.76-.68-1.28-1.51-1.43-1.77-.15-.25-.02-.39.11-.51.11-.11.26-.3.39-.45.12-.15.17-.26.26-.43.08-.17.04-.32-.02-.45-.06-.12-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43-.14-.01-.31-.01-.48-.01z" />
                </svg>
                <span>Send link again</span>
              </button>
            </section>

            {/* Section 4: Payment Card */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                  <CreditCard className="w-4 h-4" />
                </span>
                <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                  Payment
                </h2>
              </div>

              {/* 4-Grid Payment Info */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Amount</p>
                  <p className="text-sm font-bold text-[#f3eefb] m-0 mt-0.5">{session.fee || '₹2,499'}</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Method</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5 truncate">UPI · 25 Oct, 9:12 PM</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Invoice</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5">INV-2052</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Status</p>
                  <p className="m-0 mt-0.5">
                    <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-[#3fd07a]/20 text-[#3fd07a]">
                      Paid
                    </span>
                  </p>
                </div>
              </div>

              {/* Download Invoice button */}
              <button
                type="button"
                onClick={handleDownloadInvoice}
                className="w-full h-9 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-semibold text-[#f3eefb] flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-95"
              >
                <Download className="w-3.5 h-3.5 text-[#fdd9a3]" />
                <span>Download invoice</span>
              </button>
            </section>

            {/* Section 5: About Client Card */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                  <User className="w-4 h-4" />
                </span>
                <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                  About {session.clientName.split(' ')[0]}
                </h2>
              </div>

              {/* 4-Grid Client Summary */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Phone</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5 truncate">{session.clientPhone || '+91 98201 66xxx'}</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Client since</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5">Jul 2026</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Consultations</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5">2 (this is the 2nd)</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Total spent</p>
                  <p className="text-[#f7d2a0] font-bold m-0 mt-0.5">₹27,497</p>
                </div>
              </div>

              {/* Mini History */}
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
                <p className="text-xs font-semibold text-[#b9addb] m-0">History</p>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-white/5">
                  <span className="text-[#f3eefb] font-medium">Career Consultation</span>
                  <span className="text-[#3fd07a] text-[11px]">2 Oct · completed</span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-white/5">
                  <span className="text-[#f3eefb] font-medium">Advanced Chart Reading</span>
                  <span className="text-[#fdd9a3] text-[11px]">76% complete</span>
                </div>
              </div>

              {/* Link to full profile */}
              <div className="flex justify-end pt-0.5">
                <Link
                  to="/students/STU-1029"
                  className="text-xs font-semibold text-[#fdd9a3] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>View full profile</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </section>

            {/* Section 6: Activity Timeline Card */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                  <List className="w-4 h-4" />
                </span>
                <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                  Activity
                </h2>
              </div>

              {/* Ordered Timeline */}
              <ol className="relative border-l border-white/15 ml-3 space-y-4 py-1">
                {activities.map((act) => (
                  <li key={act.id} className="ml-4 relative">
                    <span
                      className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border border-[#241a4a] ${
                        act.isUpcoming ? 'animate-pulse' : ''
                      }`}
                      style={{ backgroundColor: act.color }}
                    />
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <span className="text-xs font-semibold text-[#f3eefb]">{act.title}</span>
                      {act.isUpcoming && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#c49bff]/20 text-[#c49bff]">
                          Upcoming
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#b9addb]">{act.time}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </div>

      {/* Reschedule Modal */}
      {isRescheduleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl bg-[#1e153e] border border-[#fdd9a3]/30 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="font-serif text-lg text-[#f7d2a0] m-0">Reschedule Consultation</h3>
              <button
                type="button"
                onClick={() => setIsRescheduleOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-[#b9addb]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#b9addb] m-0">
              Select a new date and time slot for <strong>{session.clientName}</strong>. A WhatsApp notification will
              be automatically opened with the updated meeting details.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-[#b9addb] block mb-1">New Date</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>

              <div>
                <label className="text-xs text-[#b9addb] block mb-1">New Time Slot</label>
                <select
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#241748] border border-white/15 text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                >
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="11:30 AM">11:30 AM</option>
                  <option value="2:00 PM">2:00 PM</option>
                  <option value="4:00 PM">4:00 PM</option>
                  <option value="5:30 PM">5:30 PM</option>
                  <option value="6:30 PM">6:30 PM</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-[#b9addb]">Google Meet Link</label>
                  <button
                    type="button"
                    onClick={handleCreateOnGoogleMeet}
                    className="text-[11px] text-[#fdd9a3] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <span>Create on Google</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                <input
                  type="text"
                  value={meetingUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMeetingUrl(val);
                    localStorage.setItem(meetStorageKey, val);
                  }}
                  placeholder="meet.google.com/xxx-yyyy-zzz"
                  className="w-full h-10 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-mono text-[#fdd9a3] focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setIsRescheduleOpen(false)}
                className="px-4 py-2 rounded-full border border-white/20 text-xs text-[#b9addb] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReschedule}
                className="px-5 py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-xs shadow-md transition-all cursor-pointer active:scale-95 flex items-center gap-1.5"
              >
                <svg
                  className="w-3.5 h-3.5 text-[#25D366] fill-current shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.28-2.42 5.84a8.18 8.18 0 0 1-5.82 2.41h-.01c-1.42 0-2.82-.37-4.04-1.08l-.29-.17-3.03.8 0.81-2.96-.19-.3a8.19 8.19 0 0 1-1.28-4.54c0-4.54 3.7-8.24 8.24-8.24zm-3.57 4.14c-.2 0-.43.08-.66.33-.23.25-.87.85-.87 2.08 0 1.22.89 2.41 1.02 2.58.12.17 1.76 2.68 4.25 3.76.59.26 1.06.41 1.42.53.6.19 1.14.16 1.57.1.48-.07 1.48-.6 1.69-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.17-.48-.29-.26-.12-1.48-.73-1.71-.81-.23-.08-.39-.12-.56.12-.17.25-.66.81-.81.98-.15.17-.3.19-.55.07-.26-.12-1.08-.4-2.06-1.27-.76-.68-1.28-1.51-1.43-1.77-.15-.25-.02-.39.11-.51.11-.11.26-.3.39-.45.12-.15.17-.26.26-.43.08-.17.04-.32-.02-.45-.06-.12-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43-.14-.01-.31-.01-.48-.01z" />
                </svg>
                <span>Confirm Reschedule</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 bg-[#fdd9a3] text-[#3a2468] px-4 py-2.5 rounded-full font-bold text-xs sm:text-sm shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 max-w-[90vw]">
          <Check className="w-4 h-4 stroke-[3] shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
