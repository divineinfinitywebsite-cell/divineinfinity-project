import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { LiveClass } from '../types/liveClass';
import { LiveClassesApi } from '../services/liveClassesApi';
import {
  loadLiveClassesFromStorage,
  saveLiveClassesToStorage,
} from '../data/initialLiveClasses';

export const ScheduleLiveClass: React.FC = () => {
  const navigate = useNavigate();

  // --- Form State ---
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [whoCanJoin, setWhoCanJoin] = useState<'course' | 'all'>('course');
  const [course, setCourse] = useState('');

  const [date, setDate] = useState('2026-11-14');
  const [startTime, setStartTime] = useState('11:00 AM');
  const [length, setLength] = useState('60 min');
  const [repeat, setRepeat] = useState('Does not repeat');

  const [platform, setPlatform] = useState<'Google Meet' | 'Zoom' | 'My own link'>('Google Meet');
  const [customLink, setCustomLink] = useState('');

  // Reminders toggles
  const [reminder1Day, setReminder1Day] = useState(true);
  const [reminder1Hour, setReminder1Hour] = useState(true);
  const [emailInviteNow, setEmailInviteNow] = useState(true);

  // After the class toggles
  const [trackAttendance, setTrackAttendance] = useState(true);
  const [askFeedback, setAskFeedback] = useState(false);

  // Success toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Formatted Date for Summary & WhatsApp Preview
  const formattedDateInfo = useMemo(() => {
    if (!date) {
      return { shortDate: 'Sat 14 Nov', fullDate: 'Sat 14 Nov', dayOfWeek: 'SAT', dayNumber: '14', month: 'NOV' };
    }
    const [y, m, d] = date.split('-').map(Number);
    const parsed = new Date(y, (m || 1) - 1, d || 1);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dayOfWeek = days[parsed.getDay()] || 'Sat';
    const month = months[parsed.getMonth()] || 'Nov';
    const dayNum = String(parsed.getDate());
    return {
      shortDate: `${dayOfWeek} ${dayNum} ${month}`,
      fullDate: `${dayOfWeek} ${dayNum} ${month}`,
      dayOfWeek: dayOfWeek.toUpperCase(),
      dayNumber: dayNum,
      month: month.toUpperCase(),
    };
  }, [date]);

  // Audience count display based on course selection
  const audienceInfo = useMemo(() => {
    if (whoCanJoin === 'all') {
      return 'All active students invited';
    }
    const courseMap: Record<string, number> = {
      'Numerology Foundations': 238,
      'Advanced Chart Reading': 164,
      'Mastery Practitioner Series': 96,
      'Name Correction Masterclass': 118,
      'Business Numerology Workshop': 84,
    };
    if (!course) {
      return 'Select a course to invite its students';
    }
    const count = courseMap[course] || 238;
    return `${count} students of ${course} invited`;
  }, [whoCanJoin, course]);

  // Platform display text for summary
  const platformSummaryText = useMemo(() => {
    if (platform === 'Google Meet') return 'Google Meet · link created on save';
    if (platform === 'Zoom') return 'Zoom · link created on save';
    return customLink.trim() ? 'Custom link · link created on save' : 'My own link · paste link below';
  }, [platform, customLink]);

  // Validation
  const isTitleValid = Boolean(title.trim());

  // Handle Form Submission
  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!title.trim()) {
      alert('Please enter a class title before scheduling.');
      const titleInput = document.getElementById('class-title-input');
      if (titleInput) titleInput.focus();
      return;
    }

    if (whoCanJoin === 'course' && !course) {
      alert('Please select a course before scheduling.');
      const courseSelect = document.getElementById('class-course-select');
      if (courseSelect) courseSelect.focus();
      return;
    }

    // Calculate end time
    const [startHourStr, minuteAndPeriod] = startTime.split(':');
    const [minuteStr, period] = (minuteAndPeriod || '00 AM').split(' ');
    let hour = parseInt(startHourStr, 10);
    const minute = parseInt(minuteStr, 10);
    const lengthMinutes = parseInt(length, 10) || 60;

    let totalMinutes = (period === 'PM' && hour !== 12 ? hour + 12 : period === 'AM' && hour === 12 ? 0 : hour) * 60 + minute + lengthMinutes;
    const endHour24 = Math.floor(totalMinutes / 60) % 24;
    const endMin = totalMinutes % 60;
    const endPeriod = endHour24 >= 12 ? 'PM' : 'AM';
    const endHour12 = endHour24 % 12 === 0 ? 12 : endHour24 % 12;
    const endTimeFormatted = `${endHour12}:${String(endMin).padStart(2, '0')} ${endPeriod}`;

    let resolvedMeetingUrl = customLink.trim() || 'https://meet.google.com/new';
    if (platform === 'Zoom' && !customLink.trim()) {
      resolvedMeetingUrl = 'https://zoom.us/j/' + Math.floor(1000000000 + Math.random() * 9000000000);
    }

    const newClass: LiveClass = {
      id: `lc-${Date.now()}`,
      title: title.trim(),
      course: whoCanJoin === 'all' ? 'All active courses' : course,
      date,
      dayOfWeek: formattedDateInfo.dayOfWeek,
      dayNumber: formattedDateInfo.dayNumber,
      month: formattedDateInfo.month,
      startTime,
      endTime: endTimeFormatted,
      timeDisplay: `${startTime} – ${endTimeFormatted}`,
      registeredCount: whoCanJoin === 'all' ? 422 : 238,
      maxCapacity: 300,
      reminderText: reminder1Hour ? 'Reminder 1 hour before' : reminder1Day ? 'Reminder 1 day before' : 'Reminder scheduled',
      platform: platform === 'My own link' ? 'Other' : platform,
      meetingUrl: resolvedMeetingUrl,
      status: 'upcoming',
      notes: description.trim() || undefined,
    };

    // Dispatch to server (sends Resend email invites + prepares WhatsApp reminders)
    LiveClassesApi.scheduleClass({
      ...newClass,
      emailInviteNow,
      reminder1Day,
      reminder1Hour,
      trackAttendance,
      askFeedback,
    });

    const existing = loadLiveClassesFromStorage();
    const updated = [newClass, ...existing];
    saveLiveClassesToStorage(updated);

    showToast(`Class "${title.trim()}" scheduled successfully!`);
    setTimeout(() => {
      navigate('/live-classes');
    }, 700);
  };

  /**
   * Reusable Summary Card component
   * Renders in-flow after Class Details on <=1024px (1024, tablet, mobile),
   * and renders sticky in the right-hand column on desktop (>1024px, 1280px / 1440px).
   */
  const renderSummaryCard = () => (
    <section
      className="rounded-[14px] sm:rounded-[16px] border border-[rgba(253,217,163,0.45)] p-[clamp(0.875rem,0.75rem_+_0.5vw,1.125rem)] flex flex-col gap-2.5 sm:gap-3 w-full shadow-[0_4px_24px_rgba(0,0,0,0.25)] min-w-0"
      style={{
        backgroundImage:
          'linear-gradient(160deg, rgba(253, 217, 163, 0.12), rgba(154, 123, 214, 0.12))',
      }}
    >
      {/* SUMMARY Badge */}
      <p className="text-[11px] sm:text-[12px] font-bold tracking-[1px] text-[#fdd9a3] m-0 leading-tight uppercase">
        SUMMARY
      </p>

      {/* Class Title in Summary */}
      <h2 className="font-serif text-[clamp(1.25rem,1.1rem_+_0.6vw,1.5rem)] font-normal text-[#f7d2a0] leading-tight m-0 break-words">
        {title.trim() || 'Your class'}
      </h2>

      {/* Row 1: Invited students */}
      <div className="flex items-center gap-2 text-[13.5px] sm:text-[14.5px] text-[#f3eefb] leading-snug">
        <span className="shrink-0 text-[#f3eefb]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="9" cy="9" r="3.2" />
            <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
            <path d="M15.5 6.2a3 3 0 0 1 0 5.6M17.5 14.3c1.8.6 3 2.3 3 4.7" />
          </svg>
        </span>
        <span className="break-words">{audienceInfo}</span>
      </div>

      {/* Row 2: Platform */}
      <div className="flex items-center gap-2 text-[13.5px] sm:text-[14.5px] text-[#f3eefb] leading-snug">
        <span className="shrink-0 text-[#f3eefb]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3.5" y="6" width="12.5" height="12" rx="3" />
            <path d="m16 10.5 4.5-2.5v8L16 13.5" />
            <circle cx="9.7" cy="12" r="1.6" />
          </svg>
        </span>
        <span className="break-words">{platformSummaryText}</span>
      </div>

      {/* Divider */}
      <div className="h-[1px] bg-white/[0.14] my-0.5" />

      {/* Row 3: Session count & length */}
      <p className="text-[12.5px] sm:text-[13px] text-[#b9addb] m-0 leading-tight">
        1 session · {length}
      </p>

      {/* Row 4: Date & Time Card Pill */}
      <div className="bg-white/[0.06] rounded-[8px] p-[8px_10px] flex items-center justify-between text-[13px] sm:text-[14px] leading-tight">
        <span className="text-[#f3eefb] font-medium">
          {formattedDateInfo.shortDate}
        </span>
        <span className="text-[#b9addb]">
          {startTime}
        </span>
      </div>
    </section>
  );

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.5rem,0.3rem_+_1vw,1.75rem)] gap-[clamp(0.5rem,0.3rem_+_0.8vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
        fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif',
      }}
    >
      {/* 1. Admin Sidebar Navigation */}
      <AdminSidebar />

      {/* 2. Main Page Column */}
      <div className="flex-1 flex flex-col gap-4 sm:gap-5 min-w-0 max-w-[1271px] w-full mx-auto">
        {/* Top Header: Breadcrumb + Search + Bell + Avatar */}
        <header
          className="flex items-center justify-between gap-2.5 sm:gap-3.5 min-h-[56px] sm:h-[63.6px] px-3.5 sm:px-[22px] py-2 rounded-[20px] sm:rounded-[31px] border border-white/[0.22] bg-white/[0.03] backdrop-blur-md w-full shadow-[0_4px_24px_rgba(0,0,0,0.2)]"
        >
          {/* Breadcrumb Navigation */}
          <nav className="flex items-center text-[15px] sm:text-[17px] font-normal leading-normal min-w-0">
            <Link
              to="/live-classes"
              className="text-[#b9addb] hover:text-[#fdd9a3] transition-colors shrink-0"
            >
              Live classes
            </Link>
            <span className="text-[#b9addb] mx-1 sm:mx-1.5 shrink-0"> / </span>
            <span className="text-[#f3eefb] truncate">Schedule</span>
          </nav>

          {/* Right Header Tools: Search + Notification Bell + Profile Avatar */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Search Input Bar (Responsive on tablet/mobile) */}
            <label className="hidden md:flex items-center gap-2 h-9 sm:h-10 px-3 rounded-[10px] bg-white/[0.08] border border-transparent focus-within:border-white/[0.2] transition-all w-[180px] lg:w-[260px] xl:w-[340px]">
              <span className="text-[#b9addb] flex items-center justify-center shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="6" />
                  <path d="m20 20-4.5-4.5" />
                </svg>
              </span>
              <input
                type="text"
                placeholder="Search classes…"
                className="w-full bg-transparent border-none outline-none text-[13.5px] sm:text-[14.5px] text-[#f3eefb] placeholder:text-[#b9addb]/70 font-normal"
              />
            </label>

            {/* Notification Bell with Badge */}
            <button
              type="button"
              className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/[0.1] hover:bg-white/[0.15] text-[#f3eefb] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              aria-label="Notifications"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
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
              <span className="absolute -top-1 -right-1 bg-[#ee4d4d] text-white text-[9.5px] sm:text-[10px] font-bold px-[4px] sm:px-[5px] h-[16px] sm:h-[17.6px] min-w-[16px] sm:min-w-[17.6px] rounded-[9px] border-[1.6px] border-white flex items-center justify-center shadow-sm">
                10
              </span>
            </button>

            {/* Profile Avatar */}
            <div className="w-8 h-8 sm:w-[40px] sm:h-[40px] rounded-full overflow-hidden border border-white/20 shrink-0">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"
                alt="Admin Profile"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </header>

        {/* Back Link to Live Classes */}
        <Link
          to="/live-classes"
          className="flex items-center gap-1.5 text-[12.5px] sm:text-[13.5px] font-bold tracking-[1.5px] text-[#f3eefb] hover:text-[#fdd9a3] transition-colors uppercase w-fit cursor-pointer"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
          <span>BACK TO LIVE CLASSES</span>
        </Link>

        {/* Page Title & Subtitle */}
        <div className="min-w-0">
          <h1 className="font-serif text-[clamp(1.5rem,1.2rem_+_1.2vw,2rem)] font-normal text-[#f7d2a0] leading-tight m-0">
            Schedule a live class
          </h1>
          <p className="text-[clamp(0.85rem,0.8rem_+_0.3vw,0.97rem)] text-[#f3eefb] mt-1 sm:mt-1.5 mb-0 leading-normal font-normal">
            Set it up once. Invites, links and reminders go out automatically.
          </p>
        </div>

        {/* Fluid Responsive Layout:
            - Desktop (>1024px, 1280px / 1440px): 2-Column with Summary Box sticky beside the form cards on the right.
            - 1024 Laptop, Tablet (768px), and Mobile: Single column with Summary Box placed right after Class Details.
        */}
        <div className="flex flex-col xl:flex-row xl:items-start gap-4 sm:gap-5 w-full">
          {/* LEFT COLUMN: Form Cards */}
          <div className="flex flex-col gap-4 sm:gap-5 flex-1 min-w-0 w-full xl:max-w-[770px]">
            {/* CARD 1: Class details */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.5vw,1.25rem)] flex flex-col gap-3.5 sm:gap-4 min-w-0">
              {/* Heading */}
              <h2 className="flex items-center gap-2.5 text-[clamp(1.1rem,1rem_+_0.3vw,1.25rem)] font-normal text-[#f7d2a0] leading-snug m-0 font-sans">
                <span className="text-[#f7d2a0] flex items-center justify-center shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
                    <path d="M12 8v5M12 16.2h.01" />
                  </svg>
                </span>
                <span>Class details</span>
              </h2>

              {/* Class Title Input */}
              <div>
                <label
                  htmlFor="class-title-input"
                  className="block text-[13.5px] sm:text-[14.5px] text-[#f3eefb] mb-1.5 sm:mb-2 font-normal leading-tight"
                >
                  Class title<span className="text-[#ff5a5a]"> *</span>
                </label>
                <input
                  id="class-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Q&amp;A: Reading your first chart"
                  className="w-full h-[44px] sm:h-[46px] bg-white/[0.08] border border-white/[0.14] rounded-[10px] px-3 sm:px-[14px] text-[14px] sm:text-[15px] text-[#f3eefb] placeholder:text-[#b9addb]/60 font-sans outline-none focus:border-[#fdd9a3] transition-colors"
                />
              </div>

              {/* What You'll Cover Textarea */}
              <div>
                <label
                  htmlFor="class-cover-input"
                  className="block text-[13.5px] sm:text-[14.5px] text-[#f3eefb] mb-1.5 sm:mb-2 font-normal leading-tight"
                >
                  What you’ll cover
                </label>
                <textarea
                  id="class-cover-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="A line or two for the invite, so students know what to prepare."
                  className="w-full min-h-[85px] sm:h-[93.1px] bg-white/[0.08] border border-white/[0.14] rounded-[10px] p-3 sm:p-[12px_14px] text-[14px] sm:text-[15px] text-[#f3eefb] leading-[22.5px] placeholder:text-[#b9addb]/60 font-sans outline-none focus:border-[#fdd9a3] transition-colors resize-none"
                />
              </div>

              {/* Who Can Join Radio Cards */}
              <div>
                <p className="text-[13.5px] sm:text-[14.5px] text-[#f3eefb] mb-1.5 sm:mb-2 mt-0 font-normal leading-tight">
                  Who can join<span className="text-[#ff5a5a]"> *</span>
                </p>
                <div className="flex flex-col gap-2">
                  {/* Option 1: Students of one course */}
                  <div
                    onClick={() => setWhoCanJoin('course')}
                    className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-[10px_12px] rounded-[10px] border cursor-pointer transition-all ${
                      whoCanJoin === 'course'
                        ? 'bg-[rgba(253,217,163,0.08)] border-[rgba(253,217,163,0.6)]'
                        : 'bg-white/[0.04] border-white/[0.12] hover:bg-white/[0.07]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full shrink-0 transition-all ${
                        whoCanJoin === 'course'
                          ? 'border-[5px] sm:border-[5.6px] border-[#fdd9a3] bg-transparent'
                          : 'border-[1.6px] border-[#b9addb] bg-transparent'
                      }`}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] sm:text-[15px] text-[#f3eefb] leading-tight">
                        Students of one course
                      </span>
                      <span className="text-[12px] sm:text-[12.5px] text-[#b9addb] leading-tight mt-0.5">
                        Only students enrolled in one course are invited
                      </span>
                    </div>
                  </div>

                  {/* Option 2: Open to all students */}
                  <div
                    onClick={() => setWhoCanJoin('all')}
                    className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-[10px_12px] rounded-[10px] border cursor-pointer transition-all ${
                      whoCanJoin === 'all'
                        ? 'bg-[rgba(253,217,163,0.08)] border-[rgba(253,217,163,0.6)]'
                        : 'bg-white/[0.04] border-white/[0.12] hover:bg-white/[0.07]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full shrink-0 transition-all ${
                        whoCanJoin === 'all'
                          ? 'border-[5px] sm:border-[5.6px] border-[#fdd9a3] bg-transparent'
                          : 'border-[1.6px] border-[#b9addb] bg-transparent'
                      }`}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] sm:text-[15px] text-[#f3eefb] leading-tight">
                        Open to all students
                      </span>
                      <span className="text-[12px] sm:text-[12.5px] text-[#b9addb] leading-tight mt-0.5">
                        Every student with an active course is invited
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Course Dropdown (visible when "course" selected) */}
              {whoCanJoin === 'course' && (
                <div>
                  <label
                    htmlFor="class-course-select"
                    className="block text-[13.5px] sm:text-[14.5px] text-[#f3eefb] mb-1.5 sm:mb-2 font-normal leading-tight"
                  >
                    Course<span className="text-[#ff5a5a]"> *</span>
                  </label>
                  <div className="relative">
                    <select
                      id="class-course-select"
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      className="w-full h-[44px] sm:h-[46px] bg-[#3a256a] border border-white/[0.14] rounded-[10px] px-3 sm:px-[14px] pr-10 text-[14px] sm:text-[15px] text-[#f3eefb] outline-none focus:border-[#fdd9a3] appearance-none cursor-pointer"
                    >
                      <option value="" disabled className="bg-[#2a1c4a] text-[#b9addb]">
                        Select a course...
                      </option>
                      <option value="Numerology Foundations" className="bg-[#2a1c4a] text-[#f3eefb]">
                        Numerology Foundations
                      </option>
                      <option value="Advanced Chart Reading" className="bg-[#2a1c4a] text-[#f3eefb]">
                        Advanced Chart Reading
                      </option>
                      <option value="Mastery Practitioner Series" className="bg-[#2a1c4a] text-[#f3eefb]">
                        Mastery Practitioner Series
                      </option>
                      <option value="Name Correction Masterclass" className="bg-[#2a1c4a] text-[#f3eefb]">
                        Name Correction Masterclass
                      </option>
                      <option value="Business Numerology Workshop" className="bg-[#2a1c4a] text-[#f3eefb]">
                        Business Numerology Workshop
                      </option>
                    </select>
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#f3eefb]">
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
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* INLINED SUMMARY BOX: Visible ONLY on <=1024 (1024 Laptop, Tablet, Mobile) */}
            <div className="block xl:hidden w-full">
              {renderSummaryCard()}
            </div>

            {/* CARD 2: Date & time */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.5vw,1.25rem)] flex flex-col gap-3.5 sm:gap-4 min-w-0">
              <h2 className="flex items-center gap-2.5 text-[clamp(1.1rem,1rem_+_0.3vw,1.25rem)] font-normal text-[#f7d2a0] leading-snug m-0 font-sans">
                <span className="text-[#f7d2a0] flex items-center justify-center shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="4" y="5" width="16" height="15" rx="3" />
                    <path d="M4 10h16M9 3v4M15 3v4" />
                  </svg>
                </span>
                <span>Date &amp; time</span>
              </h2>
              <p className="text-[12.5px] sm:text-[13.5px] text-[#b9addb] -mt-1 sm:-mt-2 mb-0 leading-tight">
                Shown to students in their own time zone. You’re on India time (IST).
              </p>

              {/* Row 1: Date + Start Time + Length */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-[14px]">
                {/* Date */}
                <div>
                  <label className="block text-[13.5px] sm:text-[14.5px] text-[#f3eefb] mb-1.5 sm:mb-2 font-normal leading-tight">
                    Date<span className="text-[#ff5a5a]"> *</span>
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-[44px] sm:h-[46px] bg-white/[0.08] border border-white/[0.14] rounded-[10px] px-3 sm:px-[14px] text-[14px] sm:text-[15px] text-[#f3eefb] outline-none focus:border-[#fdd9a3] cursor-pointer"
                  />
                </div>

                {/* Start Time */}
                <div>
                  <label className="block text-[13.5px] sm:text-[14.5px] text-[#f3eefb] mb-1.5 sm:mb-2 font-normal leading-tight">
                    Start time<span className="text-[#ff5a5a]"> *</span>
                  </label>
                  <div className="relative">
                    <select
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full h-[44px] sm:h-[46px] bg-[#3a256a] border border-white/[0.14] rounded-[10px] px-3 sm:px-[14px] pr-10 text-[14px] sm:text-[15px] text-[#f3eefb] outline-none focus:border-[#fdd9a3] appearance-none cursor-pointer"
                    >
                      <option value="09:00 AM" className="bg-[#2a1c4a] text-[#f3eefb]">09:00 AM</option>
                      <option value="10:00 AM" className="bg-[#2a1c4a] text-[#f3eefb]">10:00 AM</option>
                      <option value="11:00 AM" className="bg-[#2a1c4a] text-[#f3eefb]">11:00 AM</option>
                      <option value="12:00 PM" className="bg-[#2a1c4a] text-[#f3eefb]">12:00 PM</option>
                      <option value="02:00 PM" className="bg-[#2a1c4a] text-[#f3eefb]">02:00 PM</option>
                      <option value="04:00 PM" className="bg-[#2a1c4a] text-[#f3eefb]">04:00 PM</option>
                      <option value="05:00 PM" className="bg-[#2a1c4a] text-[#f3eefb]">05:00 PM</option>
                      <option value="06:00 PM" className="bg-[#2a1c4a] text-[#f3eefb]">06:00 PM</option>
                      <option value="07:00 PM" className="bg-[#2a1c4a] text-[#f3eefb]">07:00 PM</option>
                      <option value="08:00 PM" className="bg-[#2a1c4a] text-[#f3eefb]">08:00 PM</option>
                    </select>
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#f3eefb]">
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
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </span>
                  </div>
                </div>

                {/* Length */}
                <div>
                  <label className="block text-[13.5px] sm:text-[14.5px] text-[#f3eefb] mb-1.5 sm:mb-2 font-normal leading-tight">
                    Length<span className="text-[#ff5a5a]"> *</span>
                  </label>
                  <div className="relative">
                    <select
                      value={length}
                      onChange={(e) => setLength(e.target.value)}
                      className="w-full h-[44px] sm:h-[46px] bg-[#3a256a] border border-white/[0.14] rounded-[10px] px-3 sm:px-[14px] pr-10 text-[14px] sm:text-[15px] text-[#f3eefb] outline-none focus:border-[#fdd9a3] appearance-none cursor-pointer"
                    >
                      <option value="30 min" className="bg-[#2a1c4a] text-[#f3eefb]">30 min</option>
                      <option value="45 min" className="bg-[#2a1c4a] text-[#f3eefb]">45 min</option>
                      <option value="60 min" className="bg-[#2a1c4a] text-[#f3eefb]">60 min</option>
                      <option value="90 min" className="bg-[#2a1c4a] text-[#f3eefb]">90 min</option>
                      <option value="120 min" className="bg-[#2a1c4a] text-[#f3eefb]">120 min</option>
                    </select>
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#f3eefb]">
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
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>

              {/* Row 2: Repeat */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-[14px]">
                <div>
                  <label className="block text-[13.5px] sm:text-[14.5px] text-[#f3eefb] mb-1.5 sm:mb-2 font-normal leading-tight">
                    Repeat
                  </label>
                  <div className="relative">
                    <select
                      value={repeat}
                      onChange={(e) => setRepeat(e.target.value)}
                      className="w-full h-[44px] sm:h-[46px] bg-[#3a256a] border border-white/[0.14] rounded-[10px] px-3 sm:px-[14px] pr-10 text-[14px] sm:text-[15px] text-[#f3eefb] outline-none focus:border-[#fdd9a3] appearance-none cursor-pointer"
                    >
                      <option value="Does not repeat" className="bg-[#2a1c4a] text-[#f3eefb]">Does not repeat</option>
                      <option value="Every week" className="bg-[#2a1c4a] text-[#f3eefb]">Every week</option>
                      <option value="Every 2 weeks" className="bg-[#2a1c4a] text-[#f3eefb]">Every 2 weeks</option>
                      <option value="Every month" className="bg-[#2a1c4a] text-[#f3eefb]">Every month</option>
                    </select>
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#f3eefb]">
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
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* CARD 3: Meeting link */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.5vw,1.25rem)] flex flex-col gap-3.5 sm:gap-4 min-w-0">
              <h2 className="flex items-center gap-2.5 text-[clamp(1.1rem,1rem_+_0.3vw,1.25rem)] font-normal text-[#f7d2a0] leading-snug m-0 font-sans">
                <span className="text-[#f7d2a0] flex items-center justify-center shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3.5" y="6" width="12.5" height="12" rx="3" />
                    <path d="m16 10.5 4.5-2.5v8L16 13.5" />
                    <circle cx="9.7" cy="12" r="1.6" />
                  </svg>
                </span>
                <span>Meeting link</span>
              </h2>

              <div className="flex flex-col gap-2">
                {/* 1. Google Meet */}
                <div
                  onClick={() => setPlatform('Google Meet')}
                  className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-[10px_12px] rounded-[10px] border cursor-pointer transition-all ${
                    platform === 'Google Meet'
                      ? 'bg-[rgba(253,217,163,0.08)] border-[rgba(253,217,163,0.6)]'
                      : 'bg-white/[0.04] border-white/[0.12] hover:bg-white/[0.07]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full shrink-0 transition-all ${
                      platform === 'Google Meet'
                        ? 'border-[5px] sm:border-[5.6px] border-[#fdd9a3] bg-transparent'
                        : 'border-[1.6px] border-[#b9addb] bg-transparent'
                    }`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] sm:text-[15px] text-[#f3eefb] leading-tight">Google Meet</span>
                    <span className="text-[12px] sm:text-[12.5px] text-[#b9addb] leading-tight mt-0.5">
                      Create a Meet in Google Calendar and paste the link below
                    </span>
                  </div>
                </div>

                {platform === 'Google Meet' && (
                  <div className="mt-1 pl-6 sm:pl-7 flex flex-col gap-2">
                    <a
                      href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                        title.trim() || 'Diviine Infinity Live Class'
                      )}&details=${encodeURIComponent(
                        `${course}${description.trim() ? ` — ${description.trim()}` : ''}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 self-start h-[36px] px-4 rounded-full border border-[#fdd9a3]/60 text-[#fdd9a3] hover:bg-[#fdd9a3]/10 text-[13px] font-bold no-underline transition-colors"
                    >
                      <span>Create Meet in Google Calendar ↗</span>
                    </a>
                    <input
                      type="url"
                      value={customLink}
                      onChange={(e) => setCustomLink(e.target.value)}
                      placeholder="Paste Google Meet link (https://meet.google.com/xxx-yyyy-zzz)"
                      className="w-full h-[44px] sm:h-[46px] bg-white/[0.08] border border-white/[0.14] rounded-[10px] px-3 sm:px-[14px] text-[14px] sm:text-[15px] text-[#f3eefb] placeholder:text-[#b9addb]/60 outline-none focus:border-[#fdd9a3]"
                    />
                  </div>
                )}

                {/* 2. Zoom */}
                <div
                  onClick={() => setPlatform('Zoom')}
                  className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-[10px_12px] rounded-[10px] border cursor-pointer transition-all ${
                    platform === 'Zoom'
                      ? 'bg-[rgba(253,217,163,0.08)] border-[rgba(253,217,163,0.6)]'
                      : 'bg-white/[0.04] border-white/[0.12] hover:bg-white/[0.07]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full shrink-0 transition-all ${
                      platform === 'Zoom'
                        ? 'border-[5px] sm:border-[5.6px] border-[#fdd9a3] bg-transparent'
                        : 'border-[1.6px] border-[#b9addb] bg-transparent'
                    }`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] sm:text-[15px] text-[#f3eefb] leading-tight">Zoom</span>
                    <span className="text-[12.5px] text-[#b9addb] leading-tight mt-0.5">
                      A link is created automatically
                    </span>
                  </div>
                </div>

                {/* 3. My own link */}
                <div
                  onClick={() => setPlatform('My own link')}
                  className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-[10px_12px] rounded-[10px] border cursor-pointer transition-all ${
                    platform === 'My own link'
                      ? 'bg-[rgba(253,217,163,0.08)] border-[rgba(253,217,163,0.6)]'
                      : 'bg-white/[0.04] border-white/[0.12] hover:bg-white/[0.07]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full shrink-0 transition-all ${
                      platform === 'My own link'
                        ? 'border-[5px] sm:border-[5.6px] border-[#fdd9a3] bg-transparent'
                        : 'border-[1.6px] border-[#b9addb] bg-transparent'
                    }`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] sm:text-[15px] text-[#f3eefb] leading-tight">My own link</span>
                    <span className="text-[12px] sm:text-[12.5px] text-[#b9addb] leading-tight mt-0.5">
                      Paste a link from any other app
                    </span>
                  </div>
                </div>

                {/* Custom URL Input when "My own link" is selected */}
                {platform === 'My own link' && (
                  <div className="mt-1 sm:mt-2 pl-6 sm:pl-7">
                    <input
                      type="url"
                      value={customLink}
                      onChange={(e) => setCustomLink(e.target.value)}
                      placeholder="https://zoom.us/j/... or meeting URL"
                      className="w-full h-[44px] sm:h-[46px] bg-white/[0.08] border border-white/[0.14] rounded-[10px] px-3 sm:px-[14px] text-[14px] sm:text-[15px] text-[#f3eefb] placeholder:text-[#b9addb]/60 outline-none focus:border-[#fdd9a3]"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* CARD 4: Reminders */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.5vw,1.25rem)] flex flex-col gap-3.5 sm:gap-4 min-w-0">
              <h2 className="flex items-center gap-2.5 text-[clamp(1.1rem,1rem_+_0.3vw,1.25rem)] font-normal text-[#f7d2a0] leading-snug m-0 font-sans">
                <span className="text-[#f7d2a0] flex items-center justify-center shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
                    <path d="M10 20a2 2 0 0 0 4 0" />
                  </svg>
                </span>
                <span>Reminders</span>
              </h2>

              {/* Reminder Row 1 */}
              <div className="flex items-center justify-between gap-3 py-1 sm:py-1.5">
                <div className="flex-1 min-w-0">
                  <span className="block text-[14px] sm:text-[15px] font-bold text-[#f3eefb] leading-tight">
                    WhatsApp, 1 day before
                  </span>
                  <span className="block text-[12px] sm:text-[13px] text-[#b9addb] leading-tight mt-0.5">
                    With the date, time and link
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReminder1Day(!reminder1Day)}
                  className={`w-[44px] h-[24px] sm:w-[48px] sm:h-[26px] rounded-[13px] p-[3px] transition-colors shrink-0 flex items-center cursor-pointer ${
                    reminder1Day ? 'bg-[#fdd9a3] justify-end' : 'bg-white/[0.18] justify-start'
                  }`}
                >
                  <span
                    className={`w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] rounded-full transition-transform ${
                      reminder1Day ? 'bg-[#3a2468]' : 'bg-[#f3eefb]'
                    }`}
                  />
                </button>
              </div>

              {/* Reminder Row 2 */}
              <div className="flex items-center justify-between gap-3 py-1 sm:py-1.5">
                <div className="flex-1 min-w-0">
                  <span className="block text-[14px] sm:text-[15px] font-bold text-[#f3eefb] leading-tight">
                    WhatsApp, 1 hour before
                  </span>
                  <span className="block text-[12px] sm:text-[13px] text-[#b9addb] leading-tight mt-0.5">
                    A short “starting soon” nudge with the link
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReminder1Hour(!reminder1Hour)}
                  className={`w-[44px] h-[24px] sm:w-[48px] sm:h-[26px] rounded-[13px] p-[3px] transition-colors shrink-0 flex items-center cursor-pointer ${
                    reminder1Hour ? 'bg-[#fdd9a3] justify-end' : 'bg-white/[0.18] justify-start'
                  }`}
                >
                  <span
                    className={`w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] rounded-full transition-transform ${
                      reminder1Hour ? 'bg-[#3a2468]' : 'bg-[#f3eefb]'
                    }`}
                  />
                </button>
              </div>

              {/* Reminder Row 3 */}
              <div className="flex items-center justify-between gap-3 py-1 sm:py-1.5">
                <div className="flex-1 min-w-0">
                  <span className="block text-[14px] sm:text-[15px] font-bold text-[#f3eefb] leading-tight">
                    Email invite now
                  </span>
                  <span className="block text-[12px] sm:text-[13px] text-[#b9addb] leading-tight mt-0.5">
                    Adds the class to their calendar
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailInviteNow(!emailInviteNow)}
                  className={`w-[44px] h-[24px] sm:w-[48px] sm:h-[26px] rounded-[13px] p-[3px] transition-colors shrink-0 flex items-center cursor-pointer ${
                    emailInviteNow ? 'bg-[#fdd9a3] justify-end' : 'bg-white/[0.18] justify-start'
                  }`}
                >
                  <span
                    className={`w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] rounded-full transition-transform ${
                      emailInviteNow ? 'bg-[#3a2468]' : 'bg-[#f3eefb]'
                    }`}
                  />
                </button>
              </div>

              {/* WhatsApp Preview Box */}
              <div className="bg-[#0b141a] rounded-[12px] sm:rounded-[14px] p-3 sm:p-3.5 mt-1">
                <p className="text-[11px] sm:text-[12px] font-bold tracking-[0.5px] text-[#8696a0] mt-0 mb-2 leading-tight">
                  WHATSAPP PREVIEW
                </p>
                <div className="bg-[#005c4b] text-[#e9edef] text-[13px] sm:text-[14px] leading-relaxed max-w-[360px] w-full p-2.5 sm:p-[10px_12px] rounded-[8px] whitespace-pre-line shadow-sm break-words">
                  {`Namaste,
Reminder: “${title.trim() || 'Your class'}” is on ${formattedDateInfo.shortDate} at ${startTime} (IST).
Join here: ${platform === 'Zoom' ? 'zoom.us/j/…' : 'meet.google.com/…'}
– Teejaswinni, Diviine Infinity`}
                </div>
              </div>
            </section>

            {/* CARD 5: After the class */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.5vw,1.25rem)] flex flex-col gap-3.5 sm:gap-4 min-w-0">
              <h2 className="flex items-center gap-2.5 text-[clamp(1.1rem,1rem_+_0.3vw,1.25rem)] font-normal text-[#f7d2a0] leading-snug m-0 font-sans">
                <span className="text-[#f7d2a0] flex items-center justify-center shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="8" />
                    <circle cx="12" cy="12" r="3" fill="currentColor" />
                  </svg>
                </span>
                <span>After the class</span>
              </h2>

              {/* Row 1: Track attendance */}
              <div className="flex items-center justify-between gap-3 py-1 sm:py-1.5">
                <div className="flex-1 min-w-0">
                  <span className="block text-[14px] sm:text-[15px] font-bold text-[#f3eefb] leading-tight">
                    Track attendance
                  </span>
                  <span className="block text-[12px] sm:text-[13px] text-[#b9addb] leading-tight mt-0.5">
                    See who joined, and message those who didn’t
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTrackAttendance(!trackAttendance)}
                  className={`w-[44px] h-[24px] sm:w-[48px] sm:h-[26px] rounded-[13px] p-[3px] transition-colors shrink-0 flex items-center cursor-pointer ${
                    trackAttendance ? 'bg-[#fdd9a3] justify-end' : 'bg-white/[0.18] justify-start'
                  }`}
                >
                  <span
                    className={`w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] rounded-full transition-transform ${
                      trackAttendance ? 'bg-[#3a2468]' : 'bg-[#f3eefb]'
                    }`}
                  />
                </button>
              </div>

              {/* Row 2: Ask for feedback */}
              <div className="flex items-center justify-between gap-3 py-1 sm:py-1.5">
                <div className="flex-1 min-w-0">
                  <span className="block text-[14px] sm:text-[15px] font-bold text-[#f3eefb] leading-tight">
                    Ask for feedback
                  </span>
                  <span className="block text-[12px] sm:text-[13px] text-[#b9addb] leading-tight mt-0.5">
                    A one-tap rating on WhatsApp after the class
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAskFeedback(!askFeedback)}
                  className={`w-[44px] h-[24px] sm:w-[48px] sm:h-[26px] rounded-[13px] p-[3px] transition-colors shrink-0 flex items-center cursor-pointer ${
                    askFeedback ? 'bg-[#fdd9a3] justify-end' : 'bg-white/[0.18] justify-start'
                  }`}
                >
                  <span
                    className={`w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] rounded-full transition-transform ${
                      askFeedback ? 'bg-[#3a2468]' : 'bg-[#f3eefb]'
                    }`}
                  />
                </button>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Summary Card (Visible ONLY on Desktop >1024px, 1280px / 1440px) */}
          <div className="hidden xl:block w-[360px] 2xl:w-[443px] sticky top-24 shrink-0">
            {renderSummaryCard()}
          </div>
        </div>

        {/* BOTTOM FLOATING ACTION BAR */}
        <div className="sticky bottom-3 sm:bottom-4 z-30 mt-4 w-full">
          <div
            className="flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 min-h-[50px] sm:h-[56px] py-2 sm:py-0 px-4 sm:px-[20px] pr-3 sm:pr-[14px] rounded-[24px] sm:rounded-full border border-[rgba(253,217,163,0.35)] shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-md w-full"
            style={{
              backgroundColor: 'rgba(34, 24, 78, 0.92)',
            }}
          >
            {/* Status Indicator */}
            <p className="text-[13px] sm:text-[14px] m-0 leading-tight">
              {isTitleValid ? (
                <span className="text-[#fdd9a3] font-bold">Ready to schedule</span>
              ) : (
                <span className="text-[#b9addb]">1 required detail left</span>
              )}
            </p>

            {/* Actions: Cancel & Schedule class */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/live-classes')}
                className="text-[#f3eefb] hover:text-[#fdd9a3] text-[14px] sm:text-[15px] font-normal px-3 sm:px-[18px] h-[38px] sm:h-[44px] flex items-center transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-[14px] sm:text-[15px] font-bold rounded-full px-4 sm:px-6 h-[38px] sm:h-[44px] flex items-center justify-center transition-all cursor-pointer shadow-md active:scale-95 whitespace-nowrap"
              >
                Schedule class
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#221c55] border border-[#fdd9a3] text-[#fdd9a3] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-fade-in text-[14.5px]">
          <span className="w-2 h-2 rounded-full bg-[#fdd9a3] animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
export default ScheduleLiveClass;
