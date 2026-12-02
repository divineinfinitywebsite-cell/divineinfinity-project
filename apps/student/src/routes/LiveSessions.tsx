import React, { useEffect, useState } from 'react';
import { StudentSidebar } from '../components/StudentSidebar';
import { StudentHeader } from '../components/StudentHeader';
import { StudentFooter } from '../components/StudentFooter';
import { apiFetch } from '../services/api';

type CourseFilter = 'All' | 'Foundations' | 'Chart Reading' | 'Open Q&A';
type SessionRsvp = 'going' | 'cant_make_it' | null;

interface LiveSessionItem {
  id: string;
  weekday: string;
  day: string;
  month: string;
  isoDate: string;
  badge: 'Q&A' | 'Class';
  courseLabel: string;
  filterKey: Exclude<CourseFilter, 'All'>;
  title: string;
  timeRange: string;
  platform: string;
  goingCount: number;
  description: string;
  defaultRsvp: SessionRsvp;
  hasAskAhead?: boolean;
  meetingUrl?: string;
  status?: 'upcoming' | 'live' | 'past';
}

type AttendanceStatus = 'attended' | 'missed' | 'before_joined';

interface PastRecordingItem {
  id: string;
  dateLabel: string;
  courseLabel: string;
  filterKey: Exclude<CourseFilter, 'All'>;
  title: string;
  duration: string;
  processing?: boolean;
  attendanceStatus: AttendanceStatus;
  ctaLabel?: string;
  processingNote?: string;
  thumbnail: string;
  summary: string;
  recordingUrl?: string;
}

const UPCOMING_SESSIONS: LiveSessionItem[] = [
  {
    id: 'live-1',
    weekday: 'SAT',
    day: '31',
    month: 'OCT',
    isoDate: '2026-10-31',
    badge: 'Q&A',
    courseLabel: 'Adv. Chart Reading',
    filterKey: 'Chart Reading',
    title: 'Q&A: Reading your first chart',
    timeRange: '11:00 AM – 12:00 PM',
    platform: 'Google Meet',
    goingCount: 24,
    description: 'Bring your own chart. We’ll read a few together and answer your questions.',
    defaultRsvp: 'going',
    hasAskAhead: true,
  },
  {
    id: 'live-2',
    weekday: 'TUE',
    day: '3',
    month: 'NOV',
    isoDate: '2026-11-03',
    badge: 'Class',
    courseLabel: 'Numerology Foundations',
    filterKey: 'Foundations',
    title: 'Name numbers in practice',
    timeRange: '7:00 – 8:00 PM',
    platform: 'Google Meet',
    goingCount: 35,
    description: 'Practise name calculations and corrections on real examples.',
    defaultRsvp: 'going',
    hasAskAhead: false,
  },
  {
    id: 'live-3',
    weekday: 'SAT',
    day: '7',
    month: 'NOV',
    isoDate: '2026-11-07',
    badge: 'Class',
    courseLabel: 'Adv. Chart Reading',
    filterKey: 'Chart Reading',
    title: 'Remedies clinic',
    timeRange: '11:00 AM – 12:30 PM',
    platform: 'Google Meet',
    goingCount: 22,
    description: 'Matching remedies to charts, with time for your case questions.',
    defaultRsvp: null,
    hasAskAhead: false,
  },
  {
    id: 'live-4',
    weekday: 'THU',
    day: '12',
    month: 'NOV',
    isoDate: '2026-11-12',
    badge: 'Q&A',
    courseLabel: 'Open to all',
    filterKey: 'Open Q&A',
    title: 'Monthly open Q&A',
    timeRange: '6:00 – 7:00 PM',
    platform: 'Google Meet',
    goingCount: 112,
    description: 'Free for every student. Ask anything about numerology or astrology.',
    defaultRsvp: null,
    hasAskAhead: true,
  },
];

const PAST_RECORDINGS: PastRecordingItem[] = [
  {
    id: 'rec-1',
    dateLabel: 'Sat 24 Oct',
    courseLabel: 'Numerology Foundations',
    filterKey: 'Foundations',
    title: 'Timing with numbers',
    duration: '58 min',
    attendanceStatus: 'attended',
    ctaLabel: 'Watch again',
    thumbnail: '/images/dashboard/course-1.jpg',
    summary: 'Personal year, month, and day cycles with live birth chart timing examples.',
  },
  {
    id: 'rec-2',
    dateLabel: 'Wed 21 Oct',
    courseLabel: 'Adv. Chart Reading',
    filterKey: 'Chart Reading',
    title: 'Chart basics Q&A',
    duration: 'Processing',
    processing: true,
    attendanceStatus: 'missed',
    processingNote: 'Recording coming soon. We’ll email you when it’s added to the course.',
    thumbnail: '/images/dashboard/course-2.jpg',
    summary: 'Recording coming soon. We’ll email you when it’s added to the course.',
  },
  {
    id: 'rec-3',
    dateLabel: 'Sat 17 Oct',
    courseLabel: 'Numerology Foundations',
    filterKey: 'Foundations',
    title: 'Compatibility live practice',
    duration: '64 min',
    attendanceStatus: 'attended',
    ctaLabel: 'Watch again',
    thumbnail: '/images/courses/course-numerology.webp',
    summary: 'Comparing birth date and Chaldean name harmonics across real student charts.',
  },
  {
    id: 'rec-4',
    dateLabel: 'Mon 12 Oct',
    courseLabel: 'Open to all',
    filterKey: 'Open Q&A',
    title: 'Monthly open Q&A',
    duration: '55 min',
    attendanceStatus: 'before_joined',
    ctaLabel: 'Watch recording',
    thumbnail: '/images/dashboard/course-3.jpg',
    summary: 'Open student Q&A covering career timing, partnerships, and practical remedies.',
  },
];

const FILTER_PILLS: CourseFilter[] = ['All', 'Foundations', 'Chart Reading', 'Open Q&A'];

function inferFilterKey(course: string, title: string): Exclude<CourseFilter, 'All'> {
  const c = `${course} ${title}`.toLowerCase();
  if (c.includes('open')) return 'Open Q&A';
  if (c.includes('chart')) return 'Chart Reading';
  return 'Foundations';
}

export const LiveSessions: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [activeFilter, setActiveFilter] = useState<CourseFilter>('All');
  const [jumpedTo352, setJumpedTo352] = useState(false);

  const [upcomingSessions, setUpcomingSessions] = useState<LiveSessionItem[]>(UPCOMING_SESSIONS);
  const [pastRecordings, setPastRecordings] = useState<PastRecordingItem[]>(PAST_RECORDINGS);
  const [nextUpSession, setNextUpSession] = useState<LiveSessionItem>({
    id: 'lc-1',
    weekday: 'FRI',
    day: '30',
    month: 'OCT',
    isoDate: '2026-10-30',
    badge: 'Class',
    courseLabel: 'Numerology Foundations',
    filterKey: 'Foundations',
    title: 'Life Path Numbers',
    timeRange: '4:00 – 5:00 PM IST',
    platform: 'Google Meet',
    goingCount: 38,
    description: 'Today’s live session on Life Path Numbers.',
    defaultRsvp: 'going',
    meetingUrl: 'https://meet.google.com/new',
    status: 'upcoming',
  });

  const [rsvps, setRsvps] = useState<Record<string, SessionRsvp>>({
    'live-1': 'going',
    'live-2': 'going',
    'live-3': null,
    'live-4': null,
  });

  const [reminders, setReminders] = useState<Record<string, boolean>>({
    'live-1': true,
    'live-2': true,
    'live-3': true,
    'live-4': true,
  });

  const [askQuestionSession, setAskQuestionSession] = useState<LiveSessionItem | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [activeRecording, setActiveRecording] = useState<PastRecordingItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    apiFetch<any[]>('/live-classes/student')
      .then((rows) => {
        if (!mounted || !Array.isArray(rows) || rows.length === 0) return;

        const upcomingList: LiveSessionItem[] = [];
        const pastList: PastRecordingItem[] = [];
        const nextRsvps: Record<string, SessionRsvp> = {};
        const nextReminders: Record<string, boolean> = {};
        let featuredNextUp: LiveSessionItem | null = null;

        for (const row of rows) {
          if (row.status === 'past') {
            const isPending = row.recordingStatus === 'pending';
            pastList.push({
              id: row.id,
              dateLabel: `${row.dayOfWeek ? row.dayOfWeek[0] + row.dayOfWeek.slice(1).toLowerCase() : ''} ${row.dayNumber} ${row.month ? row.month[0] + row.month.slice(1).toLowerCase() : ''}`.trim(),
              courseLabel: row.course || 'Numerology Foundations',
              filterKey: inferFilterKey(row.course || '', row.title || ''),
              title: row.title,
              duration: isPending ? 'Processing' : row.recordingDuration || '60 min',
              processing: isPending,
              attendanceStatus: isPending ? 'missed' : row.course === 'Open to all' ? 'before_joined' : 'attended',
              ctaLabel: row.course === 'Open to all' ? 'Watch recording' : 'Watch again',
              processingNote: isPending
                ? row.notes || 'Recording coming soon. We’ll email you when it’s added to the course.'
                : undefined,
              thumbnail: row.recordingThumbnail || '/images/dashboard/course-1.jpg',
              summary: row.notes || 'Recorded live session.',
              recordingUrl: row.recordingUrl,
            });
          } else {
            const item: LiveSessionItem = {
              id: row.id,
              weekday: row.dayOfWeek || 'SAT',
              day: row.dayNumber || '31',
              month: row.month || 'OCT',
              isoDate: row.date || '2026-10-31',
              badge: (row.title || '').toLowerCase().includes('q&a') ? 'Q&A' : 'Class',
              courseLabel: row.course || 'Numerology Foundations',
              filterKey: inferFilterKey(row.course || '', row.title || ''),
              title: row.title,
              timeRange: row.timeDisplay || `${row.startTime || '4:00 PM'} – ${row.endTime || '5:00 PM'}`,
              platform: row.platform || 'Google Meet',
              goingCount: Number(row.registeredCount) || 0,
              description: row.notes || 'Interactive live session with Teejaswinni.',
              defaultRsvp: row.myRsvp ?? null,
              hasAskAhead: (row.title || '').toLowerCase().includes('q&a'),
              meetingUrl: row.meetingUrl,
              status: row.status,
            };

            nextRsvps[item.id] = row.myRsvp ?? null;
            nextReminders[item.id] = row.myRemind1Hour ?? true;

            if (row.status === 'live' || (row.isNextUp && !featuredNextUp)) {
              featuredNextUp = item;
            } else {
              upcomingList.push(item);
            }
          }
        }

        if (featuredNextUp) {
          setNextUpSession(featuredNextUp);
        } else if (upcomingList.length > 0) {
          setNextUpSession(upcomingList[0]);
        }
        if (upcomingList.length > 0) setUpcomingSessions(upcomingList);
        if (pastList.length > 0) setPastRecordings(pastList);
        setRsvps((prev) => ({ ...prev, ...nextRsvps }));
        setReminders((prev) => ({ ...prev, ...nextReminders }));
      })
      .catch(() => {
        // Keep default fallback sessions if server is offline
      });

    return () => {
      mounted = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleRsvp = (sessionId: string, nextChoice: Exclude<SessionRsvp, null>) => {
    const resolved = rsvps[sessionId] === nextChoice ? null : nextChoice;
    setRsvps((prev) => ({
      ...prev,
      [sessionId]: resolved,
    }));
    apiFetch(`/live-classes/${sessionId}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ choice: resolved }),
    }).catch(() => {
      // keep optimistic UI
    });
  };

  const handleAddToCalendar = (item: LiveSessionItem) => {
    const cleanDate = item.isoDate.replace(/-/g, '');
    const title = encodeURIComponent(`${item.title} — Diviine Infinity`);
    const details = encodeURIComponent(
      `${item.courseLabel} (${item.timeRange}) on ${item.platform}. ${item.meetingUrl ? `Join: ${item.meetingUrl} ` : ''}${item.description}`
    );
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&dates=${cleanDate}T110000Z/${cleanDate}T120000Z`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyInviteLink = async () => {
    const inviteUrl = `${window.location.origin}/live-sessions?invite=open-qa`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // ignore clipboard fallback
    }
    showToast('Invite link copied! Share it with a friend for the Monthly open Q&A.');
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() || !askQuestionSession) return;
    try {
      await apiFetch(`/live-classes/${askQuestionSession.id}/question`, {
        method: 'POST',
        body: JSON.stringify({ question: questionText.trim() }),
      });
    } catch {
      // fallback toast
    }
    showToast(`Question sent ahead for "${askQuestionSession.title}".`);
    setQuestionText('');
    setAskQuestionSession(null);
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredUpcoming = upcomingSessions.filter((item) => {
    const matchesFilter = activeFilter === 'All' || item.filterKey === activeFilter;
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.courseLabel.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const filteredPast = pastRecordings.filter((item) => {
    const matchesFilter = activeFilter === 'All' || item.filterKey === activeFilter;
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.courseLabel.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  return (
    <div
      className="min-h-screen bg-[#fdf8ef] text-[#3d2352] flex flex-col overflow-x-hidden"
      style={{ fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif' }}
    >
      <div className="flex-1 flex p-[clamp(10px,4.1px_+_1.38vw,24px)] gap-[clamp(14px,10.6px_+_0.79vw,22px)] relative min-w-0">
        {/* 1. Left Sidebar Navigation */}
        <StudentSidebar
          isMobileOpen={mobileMenuOpen}
          onToggleMobile={() => setMobileMenuOpen(false)}
        />

        {/* 2. Main Live Sessions Column */}
        <main className="flex-1 flex flex-col gap-[clamp(14px,11.5px_+_0.59vw,20px)] min-w-0 max-w-[1130px] w-full mx-auto pb-[clamp(20px,15px_+_1.18vw,32px)]">
          {/* Top Header Bar */}
          <StudentHeader
            title="Live sessions"
            onToggleMobileMenu={() => setMobileMenuOpen(true)}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
          />

          {toastMessage && (
            <div className="rounded-[14px] bg-[#e7f6ec] border border-[#1f7a45]/20 text-[#1f7a45] px-4 py-2.5 text-[14px] font-bold flex items-center justify-between gap-3">
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="bg-transparent border-0 text-[#1f7a45] font-bold cursor-pointer p-0 shrink-0"
              >
                ✕
              </button>
            </div>
          )}

          {/* Page Title */}
          <div>
            <h2 className="font-lato font-black text-[clamp(23px,20.07px_+_0.69vw,30px)] leading-[1.2] text-[#3d2352] m-0">
              Live sessions
            </h2>
            <p className="text-[clamp(13.5px,12.87px_+_0.15vw,15px)] leading-[1.35] text-[#5d4d6e] mt-[6px] mb-0">
              Live classes and Q&amp;As with Teejaswinni for your courses, plus every recording.
            </p>
          </div>

          {/* Cosmic Dark-Purple Next Up Banner */}
          <section
            className="rounded-[20px] py-[clamp(18px,15.5px_+_0.59vw,24px)] px-[clamp(18px,14.6px_+_0.79vw,26px)] text-white flex flex-wrap items-center gap-[clamp(14px,10.6px_+_0.79vw,22px)] relative overflow-hidden"
            style={{
              backgroundImage:
                "url('/images/stars-bg.svg'), linear-gradient(135deg, #22133d 0%, #3d2168 55%, #552b7d 100%)",
              backgroundSize: '420px 420px, 100% 100%',
              backgroundRepeat: 'repeat, no-repeat',
            }}
          >
            {/* Broadcast Emblem Circle */}
            <span
              className={`w-[clamp(52px,46.1px_+_1.38vw,66px)] h-[clamp(52px,46.1px_+_1.38vw,66px)] rounded-full flex items-center justify-center shrink-0 relative z-10 transition-colors ${
                jumpedTo352 ? 'bg-[#ff5a5a] text-white' : 'bg-[#f6c27a]/[0.18] text-[#f6c27a]'
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="2.5" />
                <path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" />
              </svg>
            </span>

            {/* Center Event Details */}
            <div className="flex-1 min-w-[min(240px,100%)] relative z-10">
              <div className="inline-flex items-center gap-[8px] text-[clamp(11px,10.37px_+_0.15vw,12.5px)] font-bold tracking-[1.5px] text-[#f6c27a] uppercase leading-[14.4px]">
                {(jumpedTo352 || nextUpSession.status === 'live') && (
                  <span className="w-[9px] h-[9px] rounded-full bg-[#ff5a5a] inline-block shrink-0" />
                )}
                <span>
                  {nextUpSession.status === 'live'
                    ? 'LIVE NOW · JOIN CLASS'
                    : jumpedTo352
                      ? 'LIVE IN 8 MINUTES · JOIN NOW'
                      : 'NEXT UP · STARTS IN 1 H 40 MIN'}
                </span>
              </div>

              <h2 className="font-lato font-black text-[clamp(20px,16.6px_+_0.79vw,28px)] leading-[1.2] text-white mt-[6px] mb-0">
                {nextUpSession.title}
              </h2>

              <p className="text-[clamp(13px,12.16px_+_0.2vw,15px)] leading-[1.3] text-[#e8dcf5] mt-[6px] mb-0">
                Today · {nextUpSession.timeRange} · {nextUpSession.courseLabel} ·{' '}
                {nextUpSession.platform} · {nextUpSession.goingCount} going
              </p>
            </div>

            {/* Right Join Button + Email Note */}
            <div className="flex flex-col items-stretch sm:items-end gap-[8px] w-full sm:w-auto shrink-0 relative z-10">
              {jumpedTo352 || nextUpSession.status === 'live' ? (
                <a
                  href={nextUpSession.meetingUrl || 'https://meet.google.com/new'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-[clamp(42px,38.6px_+_0.79vw,50px)] px-[clamp(16px,13.5px_+_0.59vw,22px)] rounded-full bg-[#f6c27a] hover:bg-[#ffd8a2] text-[#3a2010] font-bold text-[clamp(14px,13.37px_+_0.15vw,15.5px)] inline-flex items-center justify-center gap-[8px] no-underline transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="19"
                    height="19"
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
                  <span>Join class</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="h-[clamp(42px,38.6px_+_0.79vw,50px)] px-[clamp(16px,13.5px_+_0.59vw,22px)] rounded-full bg-white/[0.14] text-white/75 font-bold text-[clamp(14px,13.37px_+_0.15vw,15.5px)] inline-flex items-center justify-center gap-[8px] border-0 cursor-not-allowed"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="19"
                    height="19"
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
                  <span>Join opens at 3:50 PM</span>
                </button>
              )}

              <span className="text-[clamp(11.5px,11.08px_+_0.1vw,12.5px)] leading-[14.4px] text-[#e8dcf5]">
                {jumpedTo352
                  ? 'Teejaswinni is setting up. Come in and say hello!'
                  : 'We’ll email you the link at 3:00 PM too.'}
              </span>
            </div>
          </section>

          {/* Prototype Time-Jump Toggle */}
          <div>
            <button
              type="button"
              onClick={() => setJumpedTo352((v) => !v)}
              className="py-[6px] px-[12px] rounded-[10px] border border-dashed border-[#cdb9dc] bg-transparent text-[#8a7e96] hover:text-[#3d2352] hover:border-[#7a5aa6] text-[12.5px] cursor-pointer transition-colors"
            >
              {jumpedTo352 ? 'Prototype only: reset to 2:20 PM' : 'Prototype only: jump to 3:52 PM'}
            </button>
          </div>

          {/* 2-Column Main Content: Sessions List + Right Info Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_clamp(275px,220px_+_7vw,320px)] gap-[clamp(16px,13.5px_+_0.59vw,22px)] items-start">
            {/* Left Column: Tabs + Filter Pills + Session Cards */}
            <div className="flex flex-col gap-[clamp(12px,11.16px_+_0.2vw,14px)] min-w-0">
              {/* Tabs & Filter Pills Row */}
              <div className="flex flex-wrap items-center justify-between gap-[clamp(8px,6.3px_+_0.39vw,12px)] border-b border-[#efe4d2]">
                {/* Left Tabs */}
                <div className="flex items-center gap-[4px] max-w-full overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setActiveTab('upcoming')}
                    className={`h-[clamp(38px,35.5px_+_0.59vw,44px)] px-[clamp(10px,8.3px_+_0.39vw,14px)] -mb-px flex items-center gap-[clamp(6px,5.16px_+_0.2vw,8px)] font-lato text-[clamp(13.5px,12.87px_+_0.15vw,15px)] whitespace-nowrap bg-transparent border-0 border-b-2 cursor-pointer transition-colors ${
                      activeTab === 'upcoming'
                        ? 'border-[#7a5aa6] text-[#3d2352] font-bold'
                        : 'border-transparent text-[#8a7e96] font-normal hover:text-[#3d2352]'
                    }`}
                  >
                    <span>Upcoming</span>
                    <span className="bg-[#f3ece1] rounded-full px-[7px] py-[1px] text-[12px] font-bold text-inherit">
                      {upcomingSessions.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('past')}
                    className={`h-[clamp(38px,35.5px_+_0.59vw,44px)] px-[clamp(10px,8.3px_+_0.39vw,14px)] -mb-px flex items-center gap-[clamp(6px,5.16px_+_0.2vw,8px)] font-lato text-[clamp(13.5px,12.87px_+_0.15vw,15px)] whitespace-nowrap bg-transparent border-0 border-b-2 cursor-pointer transition-colors ${
                      activeTab === 'past'
                        ? 'border-[#7a5aa6] text-[#3d2352] font-bold'
                        : 'border-transparent text-[#8a7e96] font-normal hover:text-[#3d2352]'
                    }`}
                  >
                    <span>Past &amp; recordings</span>
                    <span className="bg-[#f3ece1] rounded-full px-[7px] py-[1px] text-[12px] font-bold text-inherit">
                      {pastRecordings.length}
                    </span>
                  </button>
                </div>

                {/* Right Filter Pills */}
                <div className="flex flex-wrap gap-[6px] pb-[8px]">
                  {FILTER_PILLS.map((pill) => {
                    const isSelected = activeFilter === pill;
                    return (
                      <button
                        key={pill}
                        type="button"
                        onClick={() => setActiveFilter(pill)}
                        className={`h-[clamp(30px,28.3px_+_0.39vw,34px)] px-[clamp(10px,9.2px_+_0.2vw,12px)] rounded-full border font-lato text-[clamp(12px,11.58px_+_0.1vw,13px)] flex items-center justify-center cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#7a5aa6] border-[#7a5aa6] text-white font-bold'
                            : 'bg-white border-[#e2d3c0] text-[#3d2352] font-normal hover:border-[#7a5aa6]/50'
                        }`}
                      >
                        {pill}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Upcoming Sessions Cards */}
              {activeTab === 'upcoming' ? (
                <div className="flex flex-col gap-[12px]">
                  {filteredUpcoming.map((item) => {
                    const currentRsvp = rsvps[item.id] ?? null;
                    const delta =
                      currentRsvp === item.defaultRsvp
                        ? 0
                        : currentRsvp === 'going'
                          ? 1
                          : item.defaultRsvp === 'going'
                            ? -1
                            : 0;
                    const displayGoing = item.goingCount + delta;
                    const isReminderOn = reminders[item.id] ?? true;

                    return (
                      <article
                        key={item.id}
                        className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(14px,13.16px_+_0.2vw,16px)] px-[clamp(14px,12.3px_+_0.39vw,18px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[clamp(10px,9.16px_+_0.2vw,12px)]"
                      >
                        {/* Top Content Row */}
                        <div className="flex flex-wrap items-start gap-[clamp(12px,10.3px_+_0.39vw,16px)]">
                          {/* Date Tile */}
                          <span className="w-[clamp(50px,46.6px_+_0.79vw,58px)] py-[clamp(5px,4.16px_+_0.2vw,7px)] rounded-[12px] bg-[#f7f1e7] text-center shrink-0 block">
                            <span className="block text-[clamp(10.5px,10.08px_+_0.1vw,11.5px)] font-bold tracking-[1px] text-[#8a7e96] leading-[13.6px]">
                              {item.weekday}
                            </span>
                            <span className="block text-[clamp(20px,18.3px_+_0.39vw,24px)] font-black leading-[1.05] text-[#3d2352]">
                              {item.day}
                            </span>
                            <span className="block text-[clamp(10.5px,10.08px_+_0.1vw,11.5px)] text-[#8a7e96] leading-[13.6px]">
                              {item.month}
                            </span>
                          </span>

                          {/* Session Info */}
                          <div className="flex-1 min-w-[min(220px,100%)]">
                            <div className="flex flex-wrap items-center gap-[8px] text-[clamp(11.5px,11.08px_+_0.1vw,12.5px)]">
                              <span
                                className={`rounded-[6px] py-[2px] px-[9px] font-bold leading-[14.4px] ${
                                  item.badge === 'Q&A'
                                    ? 'bg-[#e8f1fd] text-[#2f6db0]'
                                    : 'bg-[#ece4f5] text-[#6a4f8f]'
                                }`}
                              >
                                {item.badge}
                              </span>
                              <span className="text-[#8a7e96] leading-[18.4px]">
                                {item.courseLabel}
                              </span>
                            </div>

                            <h3 className="font-lato font-black text-[clamp(16px,15.16px_+_0.2vw,18px)] leading-[1.2] text-[#3d2352] mt-[5px] mb-0">
                              {item.title}
                            </h3>

                            <p className="text-[clamp(13px,12.58px_+_0.1vw,14px)] leading-[1.25] text-[#5d4d6e] mt-[4px] mb-0">
                              {item.timeRange} · {item.platform} · {displayGoing} going
                            </p>

                            <p className="text-[clamp(13px,12.58px_+_0.1vw,14px)] leading-[1.5] text-[#5d4d6e] mt-[6px] mb-0">
                              {item.description}
                            </p>
                          </div>

                          {/* RSVP Pill Buttons */}
                          <div className="flex flex-wrap items-center gap-[6px] shrink-0 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => handleRsvp(item.id, 'going')}
                              className={`h-[clamp(32px,30.3px_+_0.39vw,36px)] px-[clamp(10px,9.2px_+_0.2vw,12px)] rounded-full border font-lato text-[clamp(12.5px,12.29px_+_0.05vw,13px)] flex items-center justify-center cursor-pointer transition-colors ${
                                currentRsvp === 'going'
                                  ? 'bg-[#3fae6b] border-[#3fae6b] text-white font-bold'
                                  : 'bg-white border-[#e2d3c0] text-[#3d2352] font-normal hover:border-[#3fae6b]'
                              }`}
                            >
                              I’ll be there
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRsvp(item.id, 'cant_make_it')}
                              className={`h-[clamp(32px,30.3px_+_0.39vw,36px)] px-[clamp(10px,9.2px_+_0.2vw,12px)] rounded-full border font-lato text-[clamp(12.5px,12.29px_+_0.05vw,13px)] flex items-center justify-center cursor-pointer transition-colors ${
                                currentRsvp === 'cant_make_it'
                                  ? 'bg-[#f3ece1] border-[#b7a7c2] text-[#3d2352] font-bold'
                                  : 'bg-white border-[#e2d3c0] text-[#3d2352] font-normal hover:border-[#7a5aa6]/50'
                              }`}
                            >
                              Can’t make it
                            </button>
                          </div>
                        </div>

                        {/* Bottom Action Strip */}
                        <div className="border-t border-[#efe4d2] pt-[12px] flex flex-wrap items-center gap-[clamp(10px,8.3px_+_0.39vw,14px)]">
                          <button
                            type="button"
                            onClick={() => handleAddToCalendar(item)}
                            className="h-[clamp(34px,32.3px_+_0.39vw,38px)] px-[clamp(12px,11.16px_+_0.2vw,14px)] rounded-full bg-transparent border border-[#7a5aa6] text-[#7a5aa6] hover:bg-[#faf5ff] text-[clamp(12.5px,12.08px_+_0.1vw,13.5px)] font-bold inline-flex items-center justify-center gap-[8px] cursor-pointer transition-colors"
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
                              <rect x="4" y="5" width="16" height="15" rx="3" />
                              <path d="M4 10h16M9 3v4M15 3v4M12 13v4M10 15h4" />
                            </svg>
                            <span>Add to calendar</span>
                          </button>

                          <label className="inline-flex items-center gap-[8px] text-[13.5px] text-[#4a3a5a] cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={isReminderOn}
                              onChange={() => {
                                setReminders((prev) => ({ ...prev, [item.id]: !isReminderOn }));
                                showToast(
                                  !isReminderOn
                                    ? `1-hour reminder enabled for "${item.title}".`
                                    : `1-hour reminder turned off for "${item.title}".`
                                );
                              }}
                              className="w-[17px] h-[17px] accent-[#7a5aa6] cursor-pointer rounded"
                            />
                            <span>Email me 1 hour before</span>
                          </label>

                          {item.hasAskAhead && (
                            <button
                              type="button"
                              onClick={() => {
                                setAskQuestionSession(item);
                                setQuestionText('');
                              }}
                              className="sm:ml-auto inline-flex items-center gap-[6px] text-[clamp(12.5px,12.08px_+_0.1vw,13.5px)] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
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
                                <path d="M4 5h16v11H9l-5 4z" />
                              </svg>
                              <span>Ask a question ahead</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}

                  {filteredUpcoming.length === 0 && (
                    <div className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-6 text-center text-[14px] text-[#8a7e96]">
                      No upcoming sessions match your filter.
                    </div>
                  )}
                </div>
              ) : (
                /* Past & Recordings Tab */
                <div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-[clamp(12px,10.3px_+_0.39vw,16px)]">
                    {filteredPast.map((rec) => (
                      <article
                        key={rec.id}
                        className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col overflow-hidden"
                      >
                        {/* Thumbnail Header */}
                        <div
                          className="h-[clamp(145px,136.6px_+_1.97vw,165px)] relative flex items-center justify-center overflow-hidden"
                          style={{
                            backgroundImage: 'linear-gradient(130deg, #2c1650, #5a2f86)',
                          }}
                        >
                          <img
                            src={rec.thumbnail}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover opacity-[0.55]"
                          />

                          {rec.processing ? (
                            <span className="w-[clamp(48px,44.6px_+_0.79vw,56px)] h-[clamp(48px,44.6px_+_0.79vw,56px)] rounded-full bg-white/20 text-white flex items-center justify-center relative z-10">
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <circle cx="12" cy="12" r="8" />
                                <path d="M12 8v4l3 2" />
                              </svg>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setActiveRecording(rec)}
                              aria-label={`Play ${rec.title}`}
                              className="w-[clamp(48px,44.6px_+_0.79vw,56px)] h-[clamp(48px,44.6px_+_0.79vw,56px)] rounded-full bg-white/[0.92] hover:bg-white text-[#3d2352] flex items-center justify-center pl-[4px] relative z-10 border-0 cursor-pointer transition-transform hover:scale-105"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                              >
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            </button>
                          )}

                          <span className="absolute bottom-[10px] right-[10px] z-10 bg-black/60 text-white text-[12px] leading-[14.4px] rounded-[6px] py-[3px] px-[8px]">
                            {rec.duration}
                          </span>
                        </div>

                        {/* Card Body */}
                        <div className="py-[clamp(12px,11.16px_+_0.2vw,14px)] px-[clamp(14px,13.16px_+_0.2vw,16px)] pb-[clamp(14px,13.16px_+_0.2vw,16px)] flex flex-col gap-[6px] flex-1">
                          <p className="text-[clamp(11.5px,11.08px_+_0.1vw,12.5px)] leading-[14.4px] text-[#8a7e96] m-0 flex items-center gap-[5px] flex-wrap">
                            <span>{rec.dateLabel}</span>
                            <span>·</span>
                            <span>{rec.courseLabel}</span>
                          </p>

                          <h3 className="font-lato font-black text-[clamp(16px,15.16px_+_0.2vw,18px)] leading-[1.2] text-[#3d2352] m-0">
                            {rec.title}
                          </h3>

                          {rec.attendanceStatus === 'attended' && (
                            <div className="flex items-center gap-[6px] text-[clamp(12px,11.58px_+_0.1vw,13px)] leading-[17.6px] text-[#1f7a45]">
                              <span>✓ Attended</span>
                            </div>
                          )}
                          {rec.attendanceStatus === 'missed' && (
                            <div className="flex items-center gap-[6px] text-[clamp(12px,11.58px_+_0.1vw,13px)] leading-[15.2px] text-[#b46a12]">
                              <span>You missed this one</span>
                            </div>
                          )}
                          {rec.attendanceStatus === 'before_joined' && (
                            <div className="flex items-center gap-[6px] text-[clamp(12px,11.58px_+_0.1vw,13px)] leading-[15.2px] text-[#8a7e96]">
                              <span>Before you joined</span>
                            </div>
                          )}

                          <div className="mt-auto pt-[10px]">
                            {rec.processing ? (
                              <p className="text-[clamp(12.5px,12.08px_+_0.1vw,13.5px)] leading-[1.3] text-[#8a7e96] m-0">
                                {rec.processingNote}
                              </p>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setActiveRecording(rec)}
                                className="h-[clamp(36px,34.3px_+_0.39vw,40px)] px-[clamp(16px,13.5px_+_0.59vw,22px)] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[clamp(13px,12.58px_+_0.1vw,14px)] inline-flex items-center justify-center gap-[8px] border-0 cursor-pointer transition-colors"
                              >
                                <span>{rec.ctaLabel}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>

                  {filteredPast.length === 0 && (
                    <div className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-6 text-center text-[14px] text-[#8a7e96]">
                      No past recordings match your filter.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Sidebar Cards */}
            <aside className="flex flex-col gap-[clamp(14px,12.3px_+_0.39vw,18px)]">
              {/* Card 1: Your attendance */}
              <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(15px,13.7px_+_0.3vw,18px)] px-[clamp(16px,14.3px_+_0.39vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[10px]">
                <h2 className="font-lato font-black text-[clamp(16.5px,15.87px_+_0.15vw,18px)] leading-[21.6px] text-[#3d2352] m-0">
                  Your attendance
                </h2>

                <p className="text-[clamp(25px,22.9px_+_0.49vw,30px)] font-black leading-[1.2] text-[#3d2352] m-0">
                  2{' '}
                  <span className="text-[clamp(13.5px,12.87px_+_0.15vw,15px)] font-normal text-[#8a7e96]">
                    of 3 classes since you joined
                  </span>
                </p>

                <div className="flex gap-[6px] h-[8px]">
                  <span className="flex-1 h-[8px] rounded-[4px] bg-[#3fae6b] block" />
                  <span className="flex-1 h-[8px] rounded-[4px] bg-[#efc98c] block" />
                  <span className="flex-1 h-[8px] rounded-[4px] bg-[#3fae6b] block" />
                </div>

                <p className="text-[clamp(12.5px,12.08px_+_0.1vw,13.5px)] leading-[1.5] text-[#5d4d6e] m-0">
                  Missed one? Every class is recorded and added to your course.
                </p>
              </section>

              {/* Card 2: Joining a live class */}
              <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(15px,13.7px_+_0.3vw,18px)] px-[clamp(16px,14.3px_+_0.39vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[10px]">
                <h2 className="font-lato font-black text-[clamp(16.5px,15.87px_+_0.15vw,18px)] leading-[21.6px] text-[#3d2352] m-0">
                  Joining a live class
                </h2>

                <ul className="pl-[20px] m-0 text-[clamp(13px,12.58px_+_0.1vw,14px)] leading-[1.7] text-[#4a3a5a] list-disc">
                  <li>The Join button turns on 10 minutes before.</li>
                  <li>Use Chrome or the Google Meet app.</li>
                  <li>Keep your notebook and chart handy.</li>
                  <li>Mic off when you join. Raise your hand to speak.</li>
                </ul>
              </section>

              {/* Card 3: Cosmic Purple OPEN TO EVERYONE Card */}
              <section
                className="rounded-[16px] py-[clamp(15px,13.7px_+_0.3vw,18px)] px-[clamp(16px,14.3px_+_0.39vw,20px)] text-white flex flex-col gap-[8px]"
                style={{
                  backgroundImage: 'linear-gradient(140deg, rgb(44, 22, 80), rgb(74, 36, 112))',
                }}
              >
                <p className="text-[12px] font-bold tracking-[1.5px] text-[#f6c27a] uppercase m-0 leading-[14.4px]">
                  OPEN TO EVERYONE
                </p>
                <p className="text-[clamp(14px,13.58px_+_0.1vw,15px)] leading-[1.5] text-white m-0">
                  The monthly open Q&amp;A is free for all students. Bring a friend who’s curious!
                </p>
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="inline-flex items-center justify-center h-[38px] px-[16px] mt-[4px] rounded-full bg-[#f6c27a] hover:bg-[#ffd8a2] text-[#3a2010] font-bold text-[14px] self-start border-0 cursor-pointer transition-colors"
                >
                  Copy invite link
                </button>
              </section>
            </aside>
          </div>
        </main>
      </div>

      {/* Footer */}
      <StudentFooter />

      {/* Modal: Ask a Question Ahead */}
      {askQuestionSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <div>
                <p className="text-[11.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0">
                  ASK A QUESTION AHEAD
                </p>
                <h3 className="font-lato font-black text-[19px] mt-1 mb-0">
                  {askQuestionSession.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAskQuestionSession(null)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitQuestion} className="mt-4 flex flex-col gap-4">
              <textarea
                rows={4}
                required
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Share your chart question for Teejaswinni..."
                className="w-full rounded-[12px] bg-white border border-[#e6d9c6] p-3 text-[14px] text-[#3d2352] outline-none focus:border-[#7a5aa6] resize-none"
              />
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAskQuestionSession(null)}
                  className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#3d2352] font-bold text-[14px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
                >
                  Submit question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Recording Preview */}
      {activeRecording && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <div>
                <p className="text-[11.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0">
                  SESSION RECORDING · {activeRecording.duration}
                </p>
                <h3 className="font-lato font-black text-[20px] mt-1 mb-0">
                  {activeRecording.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveRecording(null)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 rounded-[14px] bg-[#22133d] text-white p-8 text-center flex flex-col items-center gap-3">
              <span className="w-14 h-14 rounded-full bg-[#f6c27a]/20 text-[#f6c27a] flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
              </span>
              <p className="text-[14.5px] text-[#e8dcf5] m-0 max-w-sm">
                {activeRecording.summary}
              </p>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              {activeRecording.recordingUrl && (
                <a
                  href={activeRecording.recordingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 h-[40px] rounded-full bg-[#f6c27a] hover:bg-[#ffd8a2] text-[#3a2010] font-bold text-[14px] inline-flex items-center no-underline"
                >
                  Open video ↗
                </a>
              )}
              <button
                type="button"
                onClick={() => setActiveRecording(null)}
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
