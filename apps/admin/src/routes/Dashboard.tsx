import React, { useState } from 'react';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import {
  IconRevenue,
  IconTrendingUp,
  IconTrendingDown,
  IconEnrollments,
  IconActiveStudents,
  IconConsultations,
  IconAvgCompletion,
  IconAttentionPayment,
  IconAttentionQuestion,
  IconAttentionConsultation,
  IconAttentionInactive,
  IconScheduleUser,
  IconScheduleLive,
  IconStar,
  IconSyncRefresh,
  IconDownload,
  IconAdminGuide,
  IconHelp,
} from '../components/AdminIcons';
import { Link } from 'react-router-dom';

export const Dashboard: React.FC = () => {
  const [period, setPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [chartWeeks, setChartWeeks] = useState<'4' | '8'>('4');
  const [activityTab, setActivityTab] = useState<'all' | 'enrollments' | 'payments' | 'bookings'>('all');
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 800);
  };

  // Activity feed items
  const activities = [
    {
      id: 1,
      type: 'enrollments',
      name: 'Rohit Menon',
      avatar: 'RM',
      action: 'Enrolled · Numerology Foundations',
      time: 'Today, 11:42 AM',
      amount: '₹14,999',
      status: 'Paid',
      statusColor: '#3fd07a',
    },
    {
      id: 2,
      type: 'bookings',
      name: 'Ananya Rao',
      avatar: 'AR',
      action: 'Booked · Love Consultation',
      time: 'Today, 10:05 AM',
      amount: '₹2,499',
      status: 'Paid',
      statusColor: '#3fd07a',
    },
    {
      id: 3,
      type: 'enrollments',
      name: 'Shalini Iyer',
      avatar: 'SI',
      action: 'Enrolled · Numerology Foundations',
      time: 'Today, 9:15 AM',
      amount: '₹24,999',
      status: 'Paid',
      statusColor: '#3fd07a',
    },
    {
      id: 4,
      type: 'payments',
      name: 'Rohit Menon',
      avatar: 'RM',
      action: 'Payment · Name Correction Masterclass',
      time: 'Yesterday',
      amount: '₹7,999',
      status: 'Pending',
      statusColor: '#ff8a8a',
    },
    {
      id: 5,
      type: 'bookings',
      name: 'Rahul Mehta',
      avatar: 'RM',
      action: 'Booked · Career Consultation',
      time: 'Yesterday',
      amount: '₹3,499',
      status: 'Paid',
      statusColor: '#3fd07a',
    },
  ];

  const filteredActivities = activities.filter(
    (a) => activityTab === 'all' || a.type === activityTab
  );

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.625rem,0.4rem_+_1vw,1.75rem)] gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
      }}
    >
      {/* 1. Glassmorphic Sidebar (Off-canvas drawer on mobile/tablet, sticky column on desktop) */}
      <AdminSidebar />

      {/* 2. Main Content Wrapper */}
      <div className="flex-1 flex flex-col gap-[clamp(1.5rem,1.2rem_+_1vw,2.5rem)] min-w-0 max-w-[1281px] w-full mx-auto overflow-x-hidden">
        {/* Floating Header */}
        <AdminHeader title="Overview" />

        {/* Dashboard Main Scrollable Area */}
        <main className="space-y-[clamp(1.25rem,1rem_+_0.8vw,1.625rem)] pb-8 min-w-0 w-full overflow-x-hidden">
          {/* Row 1: Greeting Banner & Period Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-1 min-w-0">
            <div className="min-w-0">
              <h2 className="font-serif text-[clamp(1.3rem,1.1rem_+_0.8vw,1.875rem)] text-[#f7d2a0] font-normal tracking-wide truncate">
                Good afternoon, Teejaswinni
              </h2>
              <p className="text-[clamp(0.813rem,0.75rem_+_0.2vw,0.938rem)] text-[#b9addb] mt-0.5">
                Here’s how the academy is doing this month. You have{' '}
                <span className="text-[#f7d2a0] font-semibold">3 sessions</span> today and{' '}
                <span className="text-[#f7d2a0] font-semibold">4 items</span> that need you.
              </p>
            </div>

            {/* Period Filter Buttons */}
            <div className="flex items-center gap-1.5 p-1 bg-white/[0.06] border border-white/[0.12] rounded-full self-start sm:self-auto shrink-0">
              {(['month', 'quarter', 'year'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[clamp(0.72rem,0.68rem_+_0.15vw,0.813rem)] font-semibold capitalize transition-all cursor-pointer ${period === p
                    ? 'bg-[#fdd9a3] text-[#3a2468] shadow-sm font-bold'
                    : 'text-[#b9addb] hover:text-[#f3eefb]'
                    }`}
                >
                  {p === 'month' ? 'This month' : p}
                </button>
              ))}
            </div>
          </div>

          {/* Row 2: Top 5 Key Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-[clamp(0.75rem,0.5rem_+_0.6vw,1rem)] min-w-0">
            {/* Card 1: REVENUE */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.4vw,1rem)] hover:border-white/[0.22] transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[134px] min-w-0">
              <div>
                <div className="flex items-center justify-between text-[#f3eefb] text-[12px] font-bold tracking-wider mb-1">
                  <span className="truncate">REVENUE</span>
                  <div className="w-[30px] h-[30px] rounded-full bg-[#fdd9a3]/12 border border-[#fdd9a3] flex items-center justify-center text-[#fdd9a3] shrink-0">
                    <IconRevenue size={16} />
                  </div>
                </div>
                <div className="text-[clamp(1.5rem,1.3rem_+_0.5vw,1.875rem)] font-serif text-[#f7d2a0] leading-tight font-normal truncate">
                  ₹3,66,999
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[#3fd07a] text-[13px] sm:text-[13.5px] font-medium leading-none mb-1 truncate">
                  <IconTrendingUp size={15} className="shrink-0" />
                  <span className="truncate">18% vs last month</span>
                </div>
                <svg className="w-full h-[18px]" viewBox="0 0 100 30" preserveAspectRatio="none">
                  <polyline
                    points="0.0,28.0 14.3,23.9 28.6,26.5 42.9,19.5 57.1,13.8 71.4,17.4 85.7,9.4 100.0,4.0"
                    fill="none"
                    stroke="#d9b98f"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Card 2: NEW ENROLLMENTS */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.4vw,1rem)] hover:border-white/[0.22] transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[134px] min-w-0">
              <div>
                <div className="flex items-center justify-between text-[#f3eefb] text-[12px] font-bold tracking-wider mb-1">
                  <span className="truncate">NEW ENROLLMENTS</span>
                  <div className="w-[30px] h-[30px] rounded-full bg-[#fdd9a3]/12 border border-[#fdd9a3] flex items-center justify-center text-[#fdd9a3] shrink-0">
                    <IconEnrollments size={16} />
                  </div>
                </div>
                <div className="text-[clamp(1.5rem,1.3rem_+_0.5vw,1.875rem)] font-serif text-[#f7d2a0] leading-tight font-normal truncate">
                  63
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[#3fd07a] text-[13px] sm:text-[13.5px] font-medium leading-none mb-1 truncate">
                  <IconTrendingUp size={15} className="shrink-0" />
                  <span className="truncate">22 this week</span>
                </div>
                <svg className="w-full h-[18px]" viewBox="0 0 100 30" preserveAspectRatio="none">
                  <polyline
                    points="0.0,28.0 14.3,23.5 28.6,26.5 42.9,20.5 57.1,19.0 71.4,16.0 85.7,14.5 100.0,4.0"
                    fill="none"
                    stroke="#d9b98f"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Card 3: ACTIVE STUDENTS */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.4vw,1rem)] hover:border-white/[0.22] transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[134px] min-w-0">
              <div>
                <div className="flex items-center justify-between text-[#f3eefb] text-[12px] font-bold tracking-wider mb-1">
                  <span className="truncate">ACTIVE STUDENTS</span>
                  <div className="w-[30px] h-[30px] rounded-full bg-[#fdd9a3]/12 border border-[#fdd9a3] flex items-center justify-center text-[#fdd9a3] shrink-0">
                    <IconActiveStudents size={16} />
                  </div>
                </div>
                <div className="text-[clamp(1.5rem,1.3rem_+_0.5vw,1.875rem)] font-serif text-[#f7d2a0] leading-tight font-normal truncate">
                  619
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[#3fd07a] text-[13px] sm:text-[13.5px] font-medium leading-none mb-1 truncate">
                  <IconTrendingUp size={15} className="shrink-0" />
                  <span className="truncate">268 active in 7 days</span>
                </div>
                <svg className="w-full h-[18px]" viewBox="0 0 100 30" preserveAspectRatio="none">
                  <polyline
                    points="0.0,28.0 14.3,23.5 28.6,19.9 42.9,16.6 57.1,13.4 71.4,10.5 85.7,7.8 100.0,4.0"
                    fill="none"
                    stroke="#d9b98f"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Card 4: CONSULTATIONS */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.4vw,1rem)] hover:border-white/[0.22] transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[134px] min-w-0">
              <div>
                <div className="flex items-center justify-between text-[#f3eefb] text-[12px] font-bold tracking-wider mb-1">
                  <span className="truncate">CONSULTATIONS</span>
                  <div className="w-[30px] h-[30px] rounded-full bg-[#fdd9a3]/12 border border-[#fdd9a3] flex items-center justify-center text-[#fdd9a3] shrink-0">
                    <IconConsultations size={16} />
                  </div>
                </div>
                <div className="text-[clamp(1.5rem,1.3rem_+_0.5vw,1.875rem)] font-serif text-[#f7d2a0] leading-tight font-normal truncate">
                  24
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[#3fd07a] text-[13px] sm:text-[13.5px] font-medium leading-none mb-1 truncate">
                  <IconTrendingUp size={15} className="shrink-0" />
                  <span className="truncate">6 upcoming this week</span>
                </div>
                <svg className="w-full h-[18px]" viewBox="0 0 100 30" preserveAspectRatio="none">
                  <polyline
                    points="0.0,26.0 14.3,24.0 28.6,20.0 42.9,22.0 57.1,16.0 71.4,14.0 85.7,10.0 100.0,4.0"
                    fill="none"
                    stroke="#d9b98f"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Card 5: AVG COMPLETION */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.4vw,1rem)] hover:border-white/[0.22] transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[134px] min-w-0">
              <div>
                <div className="flex items-center justify-between text-[#f3eefb] text-[12px] font-bold tracking-wider mb-1">
                  <span className="truncate">AVG COMPLETION</span>
                  <div className="w-[30px] h-[30px] rounded-full bg-[#fdd9a3]/12 border border-[#fdd9a3] flex items-center justify-center text-[#fdd9a3] shrink-0">
                    <IconAvgCompletion size={16} />
                  </div>
                </div>
                <div className="text-[clamp(1.5rem,1.3rem_+_0.5vw,1.875rem)] font-serif text-[#f7d2a0] leading-tight font-normal truncate">
                  61%
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[#ff5a5a] text-[13px] sm:text-[13.5px] font-medium leading-none mb-1 truncate">
                  <IconTrendingDown size={15} className="shrink-0" />
                  <span className="truncate">3% vs last month</span>
                </div>
                <svg className="w-full h-[18px]" viewBox="0 0 100 30" preserveAspectRatio="none">
                  <polyline
                    points="0.0,6.0 14.3,8.0 28.6,10.0 42.9,15.0 57.1,18.0 71.4,22.0 85.7,25.0 100.0,28.0"
                    fill="none"
                    stroke="#ff5a5a"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Row 3: Grid 1 - Section 0 (Revenue & enrollments) + Section 1 (Needs your attention) side-by-side */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] gap-5 items-stretch min-w-0">
            {/* SECTION 0: Revenue & Enrollments */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[382px] min-w-0">
              <div className="min-w-0">
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3 min-w-0">
                  <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                    Revenue &amp; enrollments
                  </h2>
                  <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => setChartWeeks('4')}
                      className={`px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full text-[12.5px] sm:text-[13px] font-medium transition-all cursor-pointer ${chartWeeks === '4'
                        ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-sm'
                        : 'border border-[#fdd9a3]/60 text-[#fdd9a3] hover:bg-[#fdd9a3]/10'
                        }`}
                    >
                      4 weeks
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartWeeks('8')}
                      className={`px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full text-[12.5px] sm:text-[13px] font-medium transition-all cursor-pointer ${chartWeeks === '8'
                        ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-sm'
                        : 'border border-[#fdd9a3]/60 text-[#fdd9a3] hover:bg-[#fdd9a3]/10'
                        }`}
                    >
                      8 weeks
                    </button>
                  </div>
                </div>

                {/* Legend */}
                <div className="flex items-center gap-4 text-[13px] sm:text-[13.5px] text-[#b9addb] mb-3">
                  <span className="flex items-center gap-2">
                    <span className="w-[18px] h-[2px] bg-[#e8c79a] block rounded" />
                    Revenue (₹)
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="w-[10px] h-[10px] bg-[#9a7bd6]/65 rounded-[2px] block" />
                    New enrollments
                  </span>
                </div>
              </div>

              {/* Exact Chart from html-code.md */}
              <div className="relative h-[260px] w-full mt-1 min-w-0">
                {/* 4 Horizontal Dual-Axis Grid Lines */}
                <div className="absolute inset-x-0 top-0 flex items-center justify-between text-[11px] sm:text-[13px] text-[#b9addb] pointer-events-none">
                  <span className="w-8 sm:w-11">1.5L</span>
                  <span className="flex-1 border-b border-white/[0.14] mx-2 sm:mx-3" />
                  <span className="w-6 sm:w-7 text-right">30</span>
                </div>
                <div className="absolute inset-x-0 top-[28%] flex items-center justify-between text-[11px] sm:text-[13px] text-[#b9addb] pointer-events-none">
                  <span className="w-8 sm:w-11">1L</span>
                  <span className="flex-1 border-b border-white/[0.14] mx-2 sm:mx-3" />
                  <span className="w-6 sm:w-7 text-right">20</span>
                </div>
                <div className="absolute inset-x-0 top-[56%] flex items-center justify-between text-[11px] sm:text-[13px] text-[#b9addb] pointer-events-none">
                  <span className="w-8 sm:w-11">50K</span>
                  <span className="flex-1 border-b border-white/[0.14] mx-2 sm:mx-3" />
                  <span className="w-6 sm:w-7 text-right">10</span>
                </div>
                <div className="absolute inset-x-0 bottom-[24px] flex items-center justify-between text-[11px] sm:text-[13px] text-[#b9addb] pointer-events-none">
                  <span className="w-8 sm:w-11">0</span>
                  <span className="flex-1 border-b border-white/[0.14] mx-2 sm:mx-3" />
                  <span className="w-6 sm:w-7 text-right">0</span>
                </div>

                {/* Bars & Curves Area Container */}
                <div className="absolute inset-x-[36px] sm:inset-x-[44px] top-0 bottom-[24px]">
                  {/* 4 Enrollment Bars */}
                  <div className="absolute inset-0 flex justify-around items-end z-0 px-1 sm:px-2">
                    {/* W5: 104px (40%) */}
                    <div
                      className="w-[clamp(24px,3.5vw,56px)] bg-[#9a7bd6]/45 rounded-t-[4px] hover:bg-[#9a7bd6]/60 transition-colors cursor-pointer"
                      style={{ height: '40%' }}
                      title="W5 Enrollments: 12"
                    />
                    {/* W6: 121px (46.7%) */}
                    <div
                      className="w-[clamp(24px,3.5vw,56px)] bg-[#9a7bd6]/45 rounded-t-[4px] hover:bg-[#9a7bd6]/60 transition-colors cursor-pointer"
                      style={{ height: '46.7%' }}
                      title="W6 Enrollments: 14"
                    />
                    {/* W7: 130px (50%) */}
                    <div
                      className="w-[clamp(24px,3.5vw,56px)] bg-[#9a7bd6]/45 rounded-t-[4px] hover:bg-[#9a7bd6]/60 transition-colors cursor-pointer"
                      style={{ height: '50%' }}
                      title="W7 Enrollments: 15"
                    />
                    {/* W8: 191px (73.3%) */}
                    <div
                      className="w-[clamp(24px,3.5vw,56px)] bg-[#9a7bd6]/45 rounded-t-[4px] hover:bg-[#9a7bd6]/60 transition-colors cursor-pointer"
                      style={{ height: '73.3%' }}
                      title="W8 Enrollments: 22"
                    />
                  </div>

                  {/* Exact SVG Revenue Path from html-code.md */}
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none z-10"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M6.00 39.33 L35.33 48.67 L64.67 28.00 L94.00 14.00 L94.00 100 L6.00 100 Z"
                      fill="rgba(232,199,154,0.10)"
                    />
                    <path
                      d="M6.00 39.33 L35.33 48.67 L64.67 28.00 L94.00 14.00"
                      fill="none"
                      stroke="#e8c79a"
                      strokeWidth="1.6"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>

                  {/* 4 Data Points along the curve */}
                  <div
                    className="absolute w-[10px] sm:w-[11px] h-[10px] sm:h-[11px] rounded-full bg-[#fde2b8] -ml-[5px] -mt-[5px] shadow-[0_0_12px_#fde2b8] z-20 pointer-events-none"
                    style={{ left: '6%', top: '39.33%' }}
                  />
                  <div
                    className="absolute w-[10px] sm:w-[11px] h-[10px] sm:h-[11px] rounded-full bg-[#fde2b8] -ml-[5px] -mt-[5px] shadow-[0_0_12px_#fde2b8] z-20 pointer-events-none"
                    style={{ left: '35.33%', top: '48.67%' }}
                  />
                  <div
                    className="absolute w-[10px] sm:w-[11px] h-[10px] sm:h-[11px] rounded-full bg-[#fde2b8] -ml-[5px] -mt-[5px] shadow-[0_0_12px_#fde2b8] z-20 pointer-events-none"
                    style={{ left: '64.67%', top: '28%' }}
                  />
                  <div
                    className="absolute w-[10px] sm:w-[11px] h-[10px] sm:h-[11px] rounded-full bg-[#3fd07a] -ml-[5px] -mt-[5px] shadow-[0_0_12px_#3fd07a] z-20 pointer-events-none"
                    style={{ left: '94%', top: '14%' }}
                  />
                </div>

                {/* X-Axis Labels: W5, W6, W7, W8 */}
                <div className="absolute inset-x-[36px] sm:inset-x-[44px] bottom-0 flex justify-around text-[13px] sm:text-[14px] text-[#f3eefb]">
                  <span className="w-8 text-center">W5</span>
                  <span className="w-8 text-center">W6</span>
                  <span className="w-8 text-center">W7</span>
                  <span className="w-8 text-center">W8</span>
                </div>
              </div>
            </section>

            {/* SECTION 1: Needs Your Attention (BESIDE Revenue & Enrollments!) */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[382px] min-w-0">
              {/* Header row */}
              <div className="flex items-center justify-between gap-2.5 mb-2 min-w-0">
                <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                  Needs your attention
                </h2>
                <span className="bg-[#ff5a5a]/16 border border-[#ff8a8a] text-[#ff8a8a] text-[12.5px] px-2.5 py-0.5 rounded-full font-medium shrink-0">
                  4 open
                </span>
              </div>

              {/* 4 Actionable Items */}
              <div className="space-y-2.5 flex-1 flex flex-col justify-around min-w-0">
                {/* Item 1: Pending payments */}
                <div className="flex items-center justify-between gap-2.5 bg-white/[0.04] border border-white/[0.1] rounded-[10px] p-[8px_10px] hover:border-[#fdd9a3]/30 transition-all min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-9 sm:w-10 h-9 sm:h-10 rounded-full border border-[#ff5a5a] flex items-center justify-center shrink-0">
                      <div className="w-[28px] sm:w-[30px] h-[28px] sm:h-[30px] rounded-full bg-[#ff5a5a]/20 border border-[#ff5a5a] text-[#ff5a5a] flex items-center justify-center">
                        <IconAttentionPayment size={16} />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[clamp(13px,12px_+_0.3vw,15px)] font-bold text-[#f3eefb] truncate leading-snug">
                        3 student payments pending
                      </p>
                      <p className="text-[clamp(11px,10.5px_+_0.2vw,12.5px)] text-[#b9addb] truncate">
                        ₹22,997 outstanding
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/payments"
                    className="shrink-0 px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full border border-[#fdd9a3] text-[#fdd9a3] text-[12px] sm:text-[13px] font-medium hover:bg-[#fdd9a3]/10 transition-colors"
                  >
                    Review
                  </Link>
                </div>

                {/* Item 2: Unanswered student questions */}
                <div className="flex items-center justify-between gap-2.5 bg-white/[0.04] border border-white/[0.1] rounded-[10px] p-[8px_10px] hover:border-[#fdd9a3]/30 transition-all min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-9 sm:w-10 h-9 sm:h-10 rounded-full border border-[#f2c94c] flex items-center justify-center shrink-0">
                      <div className="w-[28px] sm:w-[30px] h-[28px] sm:h-[30px] rounded-full bg-[#f2c94c]/20 border border-[#f2c94c] text-[#f2c94c] flex items-center justify-center">
                        <IconAttentionQuestion size={16} />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[clamp(13px,12px_+_0.3vw,15px)] font-bold text-[#f3eefb] truncate leading-snug">
                        7 unanswered student questions
                      </p>
                      <p className="text-[clamp(11px,10.5px_+_0.2vw,12.5px)] text-[#b9addb] truncate">
                        Oldest waiting 2 days
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/student-questions"
                    className="shrink-0 px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full border border-[#fdd9a3] text-[#fdd9a3] text-[12px] sm:text-[13px] font-medium hover:bg-[#fdd9a3]/10 transition-colors"
                  >
                    Reply
                  </Link>
                </div>

                {/* Item 3: Consultation requests */}
                <div className="flex items-center justify-between gap-2.5 bg-white/[0.04] border border-white/[0.1] rounded-[10px] p-[8px_10px] hover:border-[#fdd9a3]/30 transition-all min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-9 sm:w-10 h-9 sm:h-10 rounded-full border border-[#7fb3ff] flex items-center justify-center shrink-0">
                      <div className="w-[28px] sm:w-[30px] h-[28px] sm:h-[30px] rounded-full bg-[#7fb3ff]/20 border border-[#7fb3ff] text-[#7fb3ff] flex items-center justify-center">
                        <IconAttentionConsultation size={16} />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[clamp(13px,12px_+_0.3vw,15px)] font-bold text-[#f3eefb] truncate leading-snug">
                        2 consultation requests
                      </p>
                      <p className="text-[clamp(11px,10.5px_+_0.2vw,12.5px)] text-[#b9addb] truncate">
                        Waiting for your confirmation
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/consultations"
                    className="shrink-0 px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full border border-[#fdd9a3] text-[#fdd9a3] text-[12px] sm:text-[13px] font-medium hover:bg-[#fdd9a3]/10 transition-colors"
                  >
                    Confirm
                  </Link>
                </div>

                {/* Item 4: Inactive students */}
                <div className="flex items-center justify-between gap-2.5 bg-white/[0.04] border border-white/[0.1] rounded-[10px] p-[8px_10px] hover:border-[#fdd9a3]/30 transition-all min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-9 sm:w-10 h-9 sm:h-10 rounded-full border border-[#c49bff] flex items-center justify-center shrink-0">
                      <div className="w-[28px] sm:w-[30px] h-[28px] sm:h-[30px] rounded-full bg-[#c49bff]/20 border border-[#c49bff] text-[#c49bff] flex items-center justify-center">
                        <IconAttentionInactive size={16} />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[clamp(13px,12px_+_0.3vw,15px)] font-bold text-[#f3eefb] truncate leading-snug">
                        5 students inactive 14+ days
                      </p>
                      <p className="text-[clamp(11px,10.5px_+_0.2vw,12.5px)] text-[#b9addb] truncate">
                        Numerology Foundations drop-off risk
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/students"
                    className="shrink-0 px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full border border-[#fdd9a3] text-[#fdd9a3] text-[12px] sm:text-[13px] font-medium hover:bg-[#fdd9a3]/10 transition-colors"
                  >
                    Nudge
                  </Link>
                </div>
              </div>
            </section>
          </div>

          {/* Row 4: Grid 2 - Section 2 (Recent activity) + Section 3 (Today's schedule) + Section 4 (Revenue mix) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.85fr)] gap-5 items-stretch min-w-0">
            {/* SECTION 2: Recent Activity */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[416px] min-w-0 md:col-span-2 xl:col-span-1">
              <div className="min-w-0">
                {/* Header */}
                <div className="flex items-center justify-between mb-3 min-w-0">
                  <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                    Recent activity
                  </h2>
                  <Link
                    to="/students"
                    className="text-[13px] sm:text-[13.5px] text-[#fdd9a3] hover:underline shrink-0"
                  >
                    View all
                  </Link>
                </div>

                {/* Filter pills */}
                <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1 scrollbar-none">
                  {(['all', 'enrollments', 'payments', 'bookings'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActivityTab(tab)}
                      className={`px-3 py-1 rounded-full text-[12px] sm:text-[12.5px] font-medium capitalize transition-all cursor-pointer shrink-0 ${activityTab === tab
                        ? 'bg-[#fdd9a3] text-[#3a2468] font-bold'
                        : 'bg-white/[0.06] text-[#b9addb] hover:text-white'
                        }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Activity rows */}
              <div className="space-y-2 flex-1 flex flex-col justify-around min-w-0">
                {filteredActivities.slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-lg hover:bg-white/[0.03] transition-colors min-w-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-full bg-[#fdd9a3]/15 border border-[#fdd9a3]/40 text-[#fdd9a3] flex items-center justify-center font-bold text-[11px] shrink-0">
                        {act.avatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] sm:text-[14px] font-semibold text-[#f3eefb] truncate">
                          {act.name}
                        </p>
                        <p className="text-[11.5px] sm:text-[12px] text-[#b9addb] truncate">
                          {act.action}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[13px] sm:text-[13.5px] font-bold text-[#f7d2a0]">
                        {act.amount}
                      </p>
                      <span
                        className="text-[10.5px] sm:text-[11px] font-medium px-2 py-0.5 rounded-full inline-block"
                        style={{
                          backgroundColor: `${act.statusColor}22`,
                          color: act.statusColor,
                        }}
                      >
                        {act.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 3: Today's Schedule */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[416px] min-w-0">
              <div className="min-w-0">
                <div className="flex items-center justify-between mb-4 min-w-0">
                  <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                    Today’s schedule
                  </h2>
                  <Link
                    to="/consultations"
                    className="text-[13px] sm:text-[13.5px] text-[#fdd9a3] hover:underline shrink-0"
                  >
                    Calendar
                  </Link>
                </div>
              </div>

              {/* 3 Schedule Cards */}
              <div className="space-y-3 flex-1 flex flex-col justify-around min-w-0">
                {/* Slot 1 */}
                <div className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-8 sm:w-9 h-8 sm:h-9 rounded-full bg-[#fdd9a3]/15 border border-[#fdd9a3]/40 flex items-center justify-center text-[#fdd9a3] shrink-0">
                      <IconScheduleUser size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10.5px] sm:text-[11px] font-bold text-[#fdd9a3] uppercase tracking-wider block">
                        11:00 AM
                      </span>
                      <p className="text-[13px] sm:text-[14px] font-bold text-[#f3eefb] truncate">
                        Love Consultation
                      </p>
                      <p className="text-[11.5px] sm:text-[12px] text-[#b9addb] truncate">
                        Ananya Rao · 45 min video call
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] text-[12px] sm:text-[12.5px] font-bold hover:bg-[#ffd8a2] transition-colors shrink-0 cursor-pointer"
                  >
                    Join
                  </button>
                </div>

                {/* Slot 2 */}
                <div className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-8 sm:w-9 h-8 sm:h-9 rounded-full bg-[#fdd9a3]/15 border border-[#fdd9a3]/40 flex items-center justify-center text-[#fdd9a3] shrink-0">
                      <IconScheduleLive size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10.5px] sm:text-[11px] font-bold text-[#fdd9a3] uppercase tracking-wider block">
                        4:00 PM
                      </span>
                      <p className="text-[13px] sm:text-[14px] font-bold text-[#f3eefb] truncate">
                        Live class: Life Path Numbers
                      </p>
                      <p className="text-[11.5px] sm:text-[12px] text-[#b9addb] truncate">
                        Numerology Foundations · 38 registered
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] text-[12px] sm:text-[12.5px] font-bold hover:bg-[#ffd8a2] transition-colors shrink-0 cursor-pointer"
                  >
                    Start
                  </button>
                </div>

                {/* Slot 3 */}
                <div className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-8 sm:w-9 h-8 sm:h-9 rounded-full bg-[#fdd9a3]/15 border border-[#fdd9a3]/40 flex items-center justify-center text-[#fdd9a3] shrink-0">
                      <IconScheduleUser size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10.5px] sm:text-[11px] font-bold text-[#fdd9a3] uppercase tracking-wider block">
                        6:30 PM
                      </span>
                      <p className="text-[13px] sm:text-[14px] font-bold text-[#f3eefb] truncate">
                        Career Consultation
                      </p>
                      <p className="text-[11.5px] sm:text-[12px] text-[#b9addb] truncate">
                        Rahul Mehta · 30 min video call
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] text-[12px] sm:text-[12.5px] font-bold hover:bg-[#ffd8a2] transition-colors shrink-0 cursor-pointer"
                  >
                    Join
                  </button>
                </div>
              </div>
            </section>

            {/* SECTION 4: Revenue Mix */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[416px] min-w-0">
              <div className="min-w-0">
                <div className="flex items-center justify-between mb-4 min-w-0">
                  <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                    Revenue mix
                  </h2>
                  <span className="text-[12.5px] sm:text-[13px] text-[#b9addb] shrink-0">this month</span>
                </div>

                {/* Segmented Progress Bar */}
                <div className="h-3 rounded-full bg-white/10 flex overflow-hidden mb-5">
                  <div className="bg-[#fdd9a3] h-full" style={{ width: '77%' }} title="Courses: 77%" />
                  <div className="bg-[#9a7bd6] h-full" style={{ width: '23%' }} title="Consultations: 23%" />
                </div>

                {/* Breakdown items */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded bg-[#fdd9a3] shrink-0" />
                      <span className="text-[13.5px] sm:text-[14px] text-[#f3eefb]">Courses · 77%</span>
                    </div>
                    <span className="text-[14px] sm:text-[15px] font-bold text-[#f7d2a0]">₹2,84,000</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded bg-[#9a7bd6] shrink-0" />
                      <span className="text-[13.5px] sm:text-[14px] text-[#f3eefb]">Consultations · 23%</span>
                    </div>
                    <span className="text-[14px] sm:text-[15px] font-bold text-[#f7d2a0]">₹82,999</span>
                  </div>
                </div>
              </div>

              {/* Mini stats grid */}
              <div className="pt-4 border-t border-white/[0.1] grid grid-cols-2 gap-2 sm:gap-3 text-center">
                <div className="bg-white/[0.03] p-2.5 rounded-xl border border-white/[0.06] min-w-0">
                  <p className="text-[11px] sm:text-[11.5px] text-[#b9addb] truncate">Avg. order value</p>
                  <p className="text-[15px] sm:text-[16px] font-bold text-[#f7d2a0] mt-0.5 truncate">₹5,825</p>
                </div>
                <div className="bg-white/[0.03] p-2.5 rounded-xl border border-white/[0.06] min-w-0">
                  <p className="text-[11px] sm:text-[11.5px] text-[#b9addb] truncate">Refunds</p>
                  <p className="text-[15px] sm:text-[16px] font-bold text-[#3fd07a] mt-0.5 truncate">₹0</p>
                </div>
              </div>
            </section>
          </div>

          {/* Row 5: Grid 4 - Section 5 (Course performance) + Section 6 (Website traffic) */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-5 items-stretch min-w-0">
            {/* SECTION 5: Course Performance */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[285px] min-w-0 overflow-hidden">
              <div className="flex items-center justify-between mb-3 min-w-0">
                <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                  Course performance
                </h2>
                <Link to="/courses" className="text-[13px] sm:text-[13.5px] text-[#fdd9a3] hover:underline shrink-0">
                  All courses
                </Link>
              </div>

              <div className="overflow-x-auto w-full max-w-full min-w-0 scrollbar-thin scrollbar-thumb-white/10 flex-1">
                <table className="w-full text-left text-[13px] sm:text-[13.5px] min-w-[500px]">
                  <thead>
                    <tr className="border-b border-white/[0.12] text-[#b9addb] text-[10.5px] sm:text-[11px] uppercase tracking-wider">
                      <th className="pb-2.5 font-bold">COURSE</th>
                      <th className="pb-2.5 font-bold">STUDENTS</th>
                      <th className="pb-2.5 font-bold">COMPLETION</th>
                      <th className="pb-2.5 font-bold">REVENUE</th>
                      <th className="pb-2.5 font-bold">RATING</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    <tr>
                      <td className="py-2.5 sm:py-3 pr-2">
                        <p className="font-semibold text-[#f3eefb]">Numerology Foundations</p>
                        <p className="text-[11px] sm:text-[11.5px] text-[#b9addb]">Batch B14</p>
                      </td>
                      <td className="py-2.5 sm:py-3 text-[#f3eefb]">142</td>
                      <td className="py-2.5 sm:py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-14 sm:w-16 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div className="bg-[#fdd9a3] h-full" style={{ width: '68%' }} />
                          </div>
                          <span className="text-[12px] text-[#b9addb]">68%</span>
                        </div>
                      </td>
                      <td className="py-2.5 sm:py-3 font-semibold text-[#f7d2a0]">₹1,40,000</td>
                      <td className="py-2.5 sm:py-3">
                        <span className="flex items-center gap-1 text-[#f2c94c] font-semibold">
                          <IconStar size={14} className="fill-[#f2c94c]" />
                          4.9
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 sm:py-3 pr-2">
                        <p className="font-semibold text-[#f3eefb]">Vedic Astrology</p>
                        <p className="text-[11px] sm:text-[11.5px] text-[#b9addb]">Batch B6</p>
                      </td>
                      <td className="py-2.5 sm:py-3 text-[#f3eefb]">98</td>
                      <td className="py-2.5 sm:py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-14 sm:w-16 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div className="bg-[#fdd9a3] h-full" style={{ width: '57%' }} />
                          </div>
                          <span className="text-[12px] text-[#b9addb]">57%</span>
                        </div>
                      </td>
                      <td className="py-2.5 sm:py-3 font-semibold text-[#f7d2a0]">₹92,000</td>
                      <td className="py-2.5 sm:py-3">
                        <span className="flex items-center gap-1 text-[#f2c94c] font-semibold">
                          <IconStar size={14} className="fill-[#f2c94c]" />
                          4.8
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 sm:py-3 pr-2">
                        <p className="font-semibold text-[#f3eefb]">Manifestation</p>
                        <p className="text-[11px] sm:text-[11.5px] text-[#b9addb]">Batch B3</p>
                      </td>
                      <td className="py-2.5 sm:py-3 text-[#f3eefb]">64</td>
                      <td className="py-2.5 sm:py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-14 sm:w-16 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div className="bg-[#fdd9a3] h-full" style={{ width: '49%' }} />
                          </div>
                          <span className="text-[12px] text-[#b9addb]">49%</span>
                        </div>
                      </td>
                      <td className="py-2.5 sm:py-3 font-semibold text-[#f7d2a0]">₹52,000</td>
                      <td className="py-2.5 sm:py-3">
                        <span className="flex items-center gap-1 text-[#f2c94c] font-semibold">
                          <IconStar size={14} className="fill-[#f2c94c]" />
                          4.7
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* SECTION 6: Website Traffic */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[285px] min-w-0">
              <div className="flex items-center justify-between mb-2 min-w-0">
                <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                  Website traffic
                </h2>
                <span className="text-[12.5px] sm:text-[13px] text-[#b9addb] shrink-0">this month</span>
              </div>

              {/* 4 Traffic Stat tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 min-w-0">
                <div className="bg-white/[0.04] p-2.5 rounded-xl border border-white/[0.08] min-w-0">
                  <p className="text-[10px] sm:text-[10.5px] font-bold text-[#b9addb] uppercase truncate">VISITORS</p>
                  <p className="text-[16px] sm:text-[17px] font-bold text-[#f3eefb] mt-0.5 truncate">4,820</p>
                  <p className="text-[11px] text-[#3fd07a] truncate">↑ 12%</p>
                </div>
                <div className="bg-white/[0.04] p-2.5 rounded-xl border border-white/[0.08] min-w-0">
                  <p className="text-[10px] sm:text-[10.5px] font-bold text-[#b9addb] uppercase truncate">ENQUIRIES</p>
                  <p className="text-[16px] sm:text-[17px] font-bold text-[#f3eefb] mt-0.5 truncate">46</p>
                  <p className="text-[11px] text-[#3fd07a] truncate">↑ 8 this week</p>
                </div>
                <div className="bg-white/[0.04] p-2.5 rounded-xl border border-white/[0.08] min-w-0">
                  <p className="text-[10px] sm:text-[10.5px] font-bold text-[#b9addb] uppercase truncate">BOOKINGS</p>
                  <p className="text-[16px] sm:text-[17px] font-bold text-[#f3eefb] mt-0.5 truncate">18</p>
                  <p className="text-[11px] text-[#b9addb] truncate">consultations</p>
                </div>
                <div className="bg-white/[0.04] p-2.5 rounded-xl border border-white/[0.08] min-w-0">
                  <p className="text-[10px] sm:text-[10.5px] font-bold text-[#b9addb] uppercase truncate">CONVERSION</p>
                  <p className="text-[16px] sm:text-[17px] font-bold text-[#f3eefb] mt-0.5 truncate">1.3%</p>
                  <p className="text-[11px] text-[#ff5a5a] truncate">↓ 0.2%</p>
                </div>
              </div>

              {/* Breakdown subgrid: Channels & Top Pages */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px] sm:text-[13px] pt-1 min-w-0">
                <div className="min-w-0">
                  <p className="text-[10.5px] sm:text-[11px] font-bold text-[#b9addb] uppercase tracking-wider mb-1.5 truncate">
                    WHERE VISITORS COME FROM
                  </p>
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[#f3eefb] truncate">Instagram</span>
                      <span className="font-semibold text-[#f7d2a0] shrink-0">42%</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[#f3eefb] truncate">Google search</span>
                      <span className="font-semibold text-[#f7d2a0] shrink-0">31%</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[#f3eefb] truncate">WhatsApp shares</span>
                      <span className="font-semibold text-[#f7d2a0] shrink-0">15%</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[#f3eefb] truncate">Direct</span>
                      <span className="font-semibold text-[#f7d2a0] shrink-0">12%</span>
                    </div>
                  </div>
                </div>

                <div className="min-w-0">
                  <p className="text-[10.5px] sm:text-[11px] font-bold text-[#b9addb] uppercase tracking-wider mb-1.5 truncate">
                    TOP PAGES
                  </p>
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[#f3eefb] truncate">Homepage</span>
                      <span className="text-[#b9addb] shrink-0">2,140 views</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[#f3eefb] truncate">Numerology course</span>
                      <span className="text-[#b9addb] shrink-0">1,265 views</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[#f3eefb] truncate">Free calculators</span>
                      <span className="text-[#b9addb] shrink-0">980 views</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Row 6: Grid 11 - Section 7 (Enrollments by course) + Section 8 (Students to follow up) + Section 9 (Reviews to approve) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch min-w-0">
            {/* SECTION 7: Enrollments by Course */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[440px] sm:min-h-[488px] min-w-0 md:col-span-2 xl:col-span-1">
              <div className="min-w-0">
                <div className="flex items-center justify-between mb-4 min-w-0">
                  <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                    Enrollments by course
                  </h2>
                  <Link to="/courses" className="text-[13px] sm:text-[13.5px] text-[#fdd9a3] hover:underline shrink-0">
                    All courses
                  </Link>
                </div>

                <div className="space-y-4 min-w-0">
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[13px] sm:text-[13.5px] mb-1 min-w-0">
                      <span className="font-semibold text-[#f3eefb] truncate">Numerology Foundations</span>
                      <span className="text-[#3fd07a] font-medium shrink-0">+41 this month</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-1">
                      <div className="bg-[#fdd9a3] h-full" style={{ width: '75%' }} />
                    </div>
                    <p className="text-[11.5px] sm:text-[12px] text-[#b9addb]">238 enrolled</p>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[13px] sm:text-[13.5px] mb-1 min-w-0">
                      <span className="font-semibold text-[#f3eefb] truncate">Advanced Chart Reading &amp; Remedies</span>
                      <span className="text-[#3fd07a] font-medium shrink-0">+15 this month</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-1">
                      <div className="bg-[#fdd9a3] h-full" style={{ width: '45%' }} />
                    </div>
                    <p className="text-[11.5px] sm:text-[12px] text-[#b9addb]">96 enrolled</p>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[13px] sm:text-[13.5px] mb-1 min-w-0">
                      <span className="font-semibold text-[#f3eefb] truncate">Name Correction Masterclass</span>
                      <span className="text-[#3fd07a] font-medium shrink-0">+7 this month</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-1">
                      <div className="bg-[#fdd9a3] h-full" style={{ width: '32%' }} />
                    </div>
                    <p className="text-[11.5px] sm:text-[12px] text-[#b9addb]">78 enrolled</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.1] text-[12.5px] sm:text-[13px] text-[#b9addb] min-w-0">
                <p className="truncate sm:whitespace-normal">63 students enrolled this month across all courses.</p>
              </div>
            </section>

            {/* SECTION 8: Students to Follow Up */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[440px] sm:min-h-[488px] min-w-0">
              <div className="min-w-0">
                <div className="flex items-center justify-between mb-1.5 min-w-0">
                  <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                    Students to follow up
                  </h2>
                  <span className="bg-[#ff5a5a]/16 border border-[#ff8a8a] text-[#ff8a8a] text-[11.5px] sm:text-[12px] px-2 py-0.5 rounded-full font-medium shrink-0">
                    5 to remind
                  </span>
                </div>
                <p className="text-[11.5px] sm:text-[12px] text-[#b9addb] mb-3">
                  Inactive for 14+ days. A friendly reminder often brings them back.
                </p>

                <div className="space-y-2.5 min-w-0">
                  {/* Student 1 */}
                  <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-7 sm:w-8 h-7 sm:h-8 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] font-bold text-[11px] sm:text-xs flex items-center justify-center shrink-0">
                        KS
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] sm:text-[13.5px] font-semibold text-[#f3eefb] truncate">
                          Kavya Shetty
                        </p>
                        <p className="text-[11px] sm:text-[11.5px] text-[#b9addb] truncate">
                          Numerology Foundations · inactive 18 days · 34% done
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="px-2.5 sm:px-3 py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[11px] sm:text-[12px] hover:bg-[#ffd8a2] shadow-sm transition-all shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                      title="Remind on WhatsApp"
                    >
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8 18.4z" />
                        <path d="M9 9.5c.3 2 2.3 4.2 4.5 4.8l1.2-1.2 1.8.8-.4 1.6c-3.6.2-7.2-3.4-7-7l1.6-.4.8 1.8z" />
                      </svg>
                      <span>Remind<span className="hidden min-[420px]:inline md:hidden 2xl:inline"> on WhatsApp</span></span>
                    </button>
                  </div>

                  {/* Student 2 */}
                  <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-7 sm:w-8 h-7 sm:h-8 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] font-bold text-[11px] sm:text-xs flex items-center justify-center shrink-0">
                        AN
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] sm:text-[13.5px] font-semibold text-[#f3eefb] truncate">
                          Arjun Nair
                        </p>
                        <p className="text-[11px] sm:text-[11.5px] text-[#b9addb] truncate">
                          Numerology Foundations · inactive 16 days · 41% done
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="px-2.5 sm:px-3 py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[11px] sm:text-[12px] hover:bg-[#ffd8a2] shadow-sm transition-all shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                      title="Remind on WhatsApp"
                    >
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8 18.4z" />
                        <path d="M9 9.5c.3 2 2.3 4.2 4.5 4.8l1.2-1.2 1.8.8-.4 1.6c-3.6.2-7.2-3.4-7-7l1.6-.4.8 1.8z" />
                      </svg>
                      <span>Remind<span className="hidden min-[420px]:inline md:hidden 2xl:inline"> on WhatsApp</span></span>
                    </button>
                  </div>

                  {/* Student 3 */}
                  <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-7 sm:w-8 h-7 sm:h-8 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] font-bold text-[11px] sm:text-xs flex items-center justify-center shrink-0">
                        MJ
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] sm:text-[13.5px] font-semibold text-[#f3eefb] truncate">
                          Meera Joshi
                        </p>
                        <p className="text-[11px] sm:text-[11.5px] text-[#b9addb] truncate">
                          Vedic Astrology · inactive 15 days · 22% done
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="px-2.5 sm:px-3 py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[11px] sm:text-[12px] hover:bg-[#ffd8a2] shadow-sm transition-all shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                      title="Remind on WhatsApp"
                    >
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8 18.4z" />
                        <path d="M9 9.5c.3 2 2.3 4.2 4.5 4.8l1.2-1.2 1.8.8-.4 1.6c-3.6.2-7.2-3.4-7-7l1.6-.4.8 1.8z" />
                      </svg>
                      <span>Remind<span className="hidden min-[420px]:inline md:hidden 2xl:inline"> on WhatsApp</span></span>
                    </button>
                  </div>

                  {/* Student 4 */}
                  <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-7 sm:w-8 h-7 sm:h-8 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] font-bold text-[11px] sm:text-xs flex items-center justify-center shrink-0">
                        SK
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] sm:text-[13.5px] font-semibold text-[#f3eefb] truncate">
                          Sanjay Kulkarni
                        </p>
                        <p className="text-[11px] sm:text-[11.5px] text-[#b9addb] truncate">
                          Numerology Foundations · inactive 14 days · 55% done
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="px-2.5 sm:px-3 py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[11px] sm:text-[12px] hover:bg-[#ffd8a2] shadow-sm transition-all shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                      title="Remind on WhatsApp"
                    >
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8 18.4z" />
                        <path d="M9 9.5c.3 2 2.3 4.2 4.5 4.8l1.2-1.2 1.8.8-.4 1.6c-3.6.2-7.2-3.4-7-7l1.6-.4.8 1.8z" />
                      </svg>
                      <span>Remind<span className="hidden min-[420px]:inline md:hidden 2xl:inline"> on WhatsApp</span></span>
                    </button>
                  </div>

                  {/* Student 5 */}
                  <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/[0.06] min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-7 sm:w-8 h-7 sm:h-8 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] font-bold text-[11px] sm:text-xs flex items-center justify-center shrink-0">
                        DR
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] sm:text-[13.5px] font-semibold text-[#f3eefb] truncate">
                          Divya Rao
                        </p>
                        <p className="text-[11px] sm:text-[11.5px] text-[#b9addb] truncate">
                          Manifestation · inactive 14 days · 38% done
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="px-2.5 sm:px-3 py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[11px] sm:text-[12px] hover:bg-[#ffd8a2] shadow-sm transition-all shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                      title="Remind on WhatsApp"
                    >
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8 18.4z" />
                        <path d="M9 9.5c.3 2 2.3 4.2 4.5 4.8l1.2-1.2 1.8.8-.4 1.6c-3.6.2-7.2-3.4-7-7l1.6-.4.8 1.8z" />
                      </svg>
                      <span>Remind<span className="hidden min-[420px]:inline md:hidden 2xl:inline"> on WhatsApp</span></span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 9: Reviews to Approve */}
            <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.85rem_+_0.5vw,1.125rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-col justify-between min-h-[440px] sm:min-h-[488px] min-w-0">
              <div className="min-w-0">
                <div className="flex items-center justify-between mb-3 min-w-0">
                  <h2 className="font-serif text-[clamp(1.15rem,1rem_+_0.4vw,1.35rem)] text-[#f7d2a0] font-normal leading-tight truncate">
                    Reviews to approve
                  </h2>
                  <span className="bg-[#fdd9a3]/20 border border-[#fdd9a3] text-[#fdd9a3] text-[11.5px] sm:text-[12px] px-2 py-0.5 rounded-full font-medium shrink-0">
                    3 waiting
                  </span>
                </div>

                <div className="space-y-3 min-w-0">
                  {/* Review 1 */}
                  <div className="p-2.5 sm:p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-1 min-w-0">
                      <p className="text-[12.5px] sm:text-[13px] font-bold text-[#f3eefb] truncate">
                        Ananya Rao · Love Consultation
                      </p>
                      <div className="flex text-[#f2c94c] shrink-0">
                        {[...Array(5)].map((_, i) => (
                          <IconStar key={i} size={11} className="fill-[#f2c94c]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-[11.5px] sm:text-[12px] text-[#b9addb] italic leading-relaxed line-clamp-3 sm:line-clamp-none">
                      “I had a lot of questions before the consultation and was not really sure what to expect. I got answers to many things that were on my mind.”
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        className="px-3 py-1 rounded-full bg-[#fdd9a3] text-[#3a2468] text-[11px] sm:text-[11.5px] font-bold hover:bg-[#ffd8a2] transition-colors cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="px-3 py-1 rounded-full border border-white/20 text-[#b9addb] text-[11px] sm:text-[11.5px] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        Hide
                      </button>
                    </div>
                  </div>

                  {/* Review 2 */}
                  <div className="p-2.5 sm:p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-1 min-w-0">
                      <p className="text-[12.5px] sm:text-[13px] font-bold text-[#f3eefb] truncate">
                        Shalini Iyer · Numerology Foundations
                      </p>
                      <div className="flex text-[#f2c94c] shrink-0">
                        {[...Array(5)].map((_, i) => (
                          <IconStar key={i} size={11} className="fill-[#f2c94c]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-[11.5px] sm:text-[12px] text-[#b9addb] italic leading-relaxed line-clamp-3 sm:line-clamp-none">
                      “The real case studies made numerology finally click for me.”
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        className="px-3 py-1 rounded-full bg-[#fdd9a3] text-[#3a2468] text-[11px] sm:text-[11.5px] font-bold hover:bg-[#ffd8a2] transition-colors cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="px-3 py-1 rounded-full border border-white/20 text-[#b9addb] text-[11px] sm:text-[11.5px] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        Hide
                      </button>
                    </div>
                  </div>

                  {/* Review 3 */}
                  <div className="p-2.5 sm:p-3 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-1 min-w-0">
                      <p className="text-[12.5px] sm:text-[13px] font-bold text-[#f3eefb] truncate">
                        Rahul Mehta · Career Consultation
                      </p>
                      <div className="flex text-[#f2c94c] shrink-0">
                        {[...Array(4)].map((_, i) => (
                          <IconStar key={i} size={11} className="fill-[#f2c94c]" />
                        ))}
                        <IconStar size={11} className="text-[#f2c94c]/40" />
                      </div>
                    </div>
                    <p className="text-[11.5px] sm:text-[12px] text-[#b9addb] italic leading-relaxed line-clamp-3 sm:line-clamp-none">
                      “Very helpful guidance for my business decisions.”
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        className="px-3 py-1 rounded-full bg-[#fdd9a3] text-[#3a2468] text-[11px] sm:text-[11.5px] font-bold hover:bg-[#ffd8a2] transition-colors cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="px-3 py-1 rounded-full border border-white/20 text-[#b9addb] text-[11px] sm:text-[11.5px] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        Hide
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Row 7: Bottom Footer Bar from html-code.md */}
          <footer className="pt-4 border-t border-white/[0.12] flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] sm:text-[13.5px] min-w-0">
            {/* Sync status */}
            <div className="flex items-center gap-2 text-[#b9addb] shrink-0">
              <span>Last synced just now</span>
              <button
                type="button"
                onClick={handleSync}
                title="Refresh dashboard data"
                className="p-1 rounded-full hover:bg-white/10 text-[#fdd9a3] transition-colors cursor-pointer"
              >
                <IconSyncRefresh
                  size={16}
                  className={isSyncing ? 'animate-spin' : ''}
                />
              </button>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-end">
              <a
                href="#download"
                className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[12px] sm:text-[13px] hover:bg-[#ffd8a2] transition-colors shrink-0"
              >
                <IconDownload size={16} />
                <span>Download report</span>
              </a>

              <a
                href="#guide"
                className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full border border-[#fdd9a3]/50 text-[#fdd9a3] text-[12px] sm:text-[13px] hover:bg-[#fdd9a3]/10 transition-colors shrink-0"
              >
                <IconAdminGuide size={16} />
                <span>Admin guide</span>
              </a>

              <a
                href="#help"
                className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full border border-[#fdd9a3]/50 text-[#fdd9a3] text-[12px] sm:text-[13px] hover:bg-[#fdd9a3]/10 transition-colors shrink-0"
              >
                <IconHelp size={16} />
                <span>Help &amp; support</span>
              </a>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
};
