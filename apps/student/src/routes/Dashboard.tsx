import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StudentSidebar } from '../components/StudentSidebar';
import { StudentHeader } from '../components/StudentHeader';
import { StudentFooter } from '../components/StudentFooter';
import { useAuth } from '../hooks/useAuth';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Life Path modal state
  const [showLifePathModal, setShowLifePathModal] = useState(false);

  // "From Teejaswinni" mark as read state
  const [announcementRead, setAnnouncementRead] = useState(false);

  const studentName = user?.fullName ? user.fullName.split(' ')[0] : 'Meera';
  const isProfileComplete = Boolean(user?.onboardingCompleted || (user?.city && user?.gender));
  const completedGetStartedCount = isProfileComplete ? 3 : 2;
  const getStartedPercent = Math.round((completedGetStartedCount / 5) * 100);

  const handleAddLiveToCalendar = () => {
    const title = encodeURIComponent('Divine Infinity Academy - Monthly Open Q&A with Teejaswinni');
    const details = encodeURIComponent(
      'Live Monthly Open Q&A open to all academy students via Google Meet. Bring your birth charts and numerology calculations.'
    );
    const googleCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&dates=20261112T123000Z/20261112T133000Z`;
    window.open(googleCalUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="min-h-screen text-[#3d2352] flex flex-col overflow-x-hidden"
      style={{
        backgroundColor: '#fdf8ef',
        fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif',
      }}
    >
      <div className="flex-1 flex p-4 sm:p-5 lg:p-6 gap-5 sm:gap-6 relative min-w-0">
        {/* 1. Rounded Floating Sidebar */}
        <StudentSidebar
          isMobileOpen={mobileMenuOpen}
          onToggleMobile={() => setMobileMenuOpen(false)}
        />

        {/* 2. Main Page Content */}
        <main className="flex-1 flex flex-col gap-5 sm:gap-6 min-w-0 max-w-[1130px] w-full mx-auto pb-8">
        {/* Top Header Card */}
        <StudentHeader
          onToggleMobileMenu={() => setMobileMenuOpen(true)}
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* ROW 1: Hero Banner + GET STARTED Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-5 items-stretch">
          {/* Hero Banner: Deep Cosmic Gradient */}
          <section className="bg-gradient-to-br from-[#241a4a] via-[#3a2468] to-[#4c2a72] rounded-[20px] p-6 text-white flex flex-col justify-between shadow-[0_8px_32px_rgba(36,26,74,0.18)] border border-[#efe4d2]/20 relative overflow-hidden">
            {/* Ambient subtle glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#f2b25c]/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-2.5">
              {/* Eyebrow */}
              <p className="text-xs font-semibold text-[#e8dcf5] tracking-wide m-0">
                Thursday, 29 October · Universal day 22
              </p>

              {/* Greeting */}
              <h2 className="font-serif text-[clamp(22px,20px_+_0.5vw,27px)] font-normal text-[#f6c27a] m-0 leading-tight">
                Good morning, {studentName}
              </h2>

              {/* Subtitle */}
              <p className="text-xs sm:text-[13px] text-[#f3ecfa] m-0 max-w-md leading-relaxed">
                Welcome to your learning space. Your numbers are ready, and your first lesson is one click away.
              </p>
            </div>

            {/* Bottom Row inside banner: Personal Day pill + Life Path card */}
            <div className="relative z-10 pt-4 mt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
              {/* Daily Personal Day Pill */}
              <div className="bg-white/[0.08] rounded-[14px] p-2.5 inline-flex items-center gap-3 border border-white/10">
                <span className="w-10 h-10 rounded-full bg-[#f6c27a]/20 text-[#f6c27a] font-serif font-bold text-lg flex items-center justify-center shrink-0">
                  7
                </span>
                <span className="flex flex-col text-left leading-tight">
                  <span className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#e8dcf5]">
                    YOUR PERSONAL DAY
                  </span>
                  <span className="text-xs text-white font-medium mt-0.5">
                    A day to reflect, learn and go within.
                  </span>
                </span>
              </div>

                {/* Life Path Highlight Inset Box */}
                {/* TODO(numerology): Compute dynamically from user.dateOfBirth as consolidated sum of Date + Month + Year reduced to a single digit (1-9); prompt for DOB if missing. */}
                <div className="bg-white/[0.05] border border-white/10 rounded-[16px] p-3.5 sm:p-4 flex flex-col sm:items-start text-left min-w-[190px]">
                <p className="text-xs text-[#e8dcf5] m-0">Your Life Path</p>
                <p className="font-serif font-bold text-4xl text-[#f6c27a] m-0 leading-tight mt-0.5">
                  33
                </p>
                <p className="text-[13.5px] font-bold text-[#f6c27a] m-0 mt-0.5">
                  The Master Teacher
                </p>
                <p className="text-[11.5px] text-[#e8dcf5] m-0 mt-0.5">
                  Compassionate · Selfless · Inspiring
                </p>
                <button
                  type="button"
                  onClick={() => setShowLifePathModal(true)}
                  className="mt-2 text-xs text-white hover:underline font-semibold flex items-center gap-1 cursor-pointer p-0 bg-transparent border-0"
                >
                  <span>What this means</span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>
          </section>

          {/* Right: GET STARTED Checklist Card */}
          <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-5 shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col justify-between">
            <div className="space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between pb-1">
                <p className="text-[11px] uppercase font-bold tracking-[1.5px] text-[#8a7e96] m-0">
                  GET STARTED
                </p>
                <span className="text-xs font-bold text-[#7a5aa6]">
                  {completedGetStartedCount} of 5 done
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 rounded-full bg-[#f1e6d3] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#3fae6b] transition-all"
                  style={{ width: `${getStartedPercent}%` }}
                />
              </div>

              {/* 5-Step Checklist */}
              <ul className="space-y-2 mt-2 list-none p-0 m-0">
                {/* 1. Create your account (done) */}
                <li>
                  <a
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="flex items-center gap-3 p-2 rounded-[10px] text-xs font-medium text-[#8a7e96] hover:bg-[#faf5ec] transition-colors no-underline"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#3fae6b] text-white flex items-center justify-center shrink-0 font-bold text-xs">
                      ✓
                    </span>
                    <span className="truncate">Create your account</span>
                  </a>
                </li>

                {/* 2. Discover your Life Path (done) */}
                <li>
                  <a
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="flex items-center gap-3 p-2 rounded-[10px] text-xs font-medium text-[#8a7e96] hover:bg-[#faf5ec] transition-colors no-underline"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#3fae6b] text-white flex items-center justify-center shrink-0 font-bold text-xs">
                      ✓
                    </span>
                    <span className="truncate">Discover your Life Path</span>
                  </a>
                </li>

                {/* 3. Complete your profile (done if onboarding completed, else links to /onboarding) */}
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/onboarding')}
                    className={`w-full text-left flex items-center gap-3 p-2 rounded-[10px] text-xs font-medium hover:bg-[#faf5ec] transition-colors bg-transparent border-0 cursor-pointer ${
                      isProfileComplete ? 'text-[#8a7e96]' : 'text-[#3d2352]'
                    }`}
                  >
                    {isProfileComplete ? (
                      <span className="w-5 h-5 rounded-full bg-[#3fae6b] text-white flex items-center justify-center shrink-0 font-bold text-xs">
                        ✓
                      </span>
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-[#f1e6d3] text-[#8a7e96] flex items-center justify-center shrink-0 font-bold text-[11px]">
                        3
                      </span>
                    )}
                    <span className="truncate">Complete your profile</span>
                  </button>
                </li>

                {/* 4. Enrol in your first course (pending) */}
                <li>
                  <a
                    href="#courses"
                    className="flex items-center gap-3 p-2 rounded-[10px] text-xs font-medium text-[#3d2352] hover:bg-[#faf5ec] transition-colors no-underline"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#f1e6d3] text-[#8a7e96] flex items-center justify-center shrink-0 font-bold text-[11px]">
                      4
                    </span>
                    <span className="truncate">Enrol in your first course</span>
                  </a>
                </li>

                {/* 5. Join a free live Q&A (pending) */}
                <li>
                  <a
                    href="#live-sessions"
                    className="flex items-center gap-3 p-2 rounded-[10px] text-xs font-medium text-[#3d2352] hover:bg-[#faf5ec] transition-colors no-underline"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#f1e6d3] text-[#8a7e96] flex items-center justify-center shrink-0 font-bold text-[11px]">
                      5
                    </span>
                    <span className="truncate">Join a free live Q&A</span>
                  </a>
                </li>
              </ul>
            </div>
          </section>
        </div>

        {/* ROW 2: Start your first course */}
        <section id="courses" className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-5 sm:p-6 shadow-[0_6px_24px_rgba(90,60,120,0.06)] space-y-4">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h2 className="font-serif font-bold text-lg sm:text-xl text-[#3d2352] m-0">
                Start your first course
              </h2>
            </div>
            <a
              href="http://localhost:3000/courses"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-[#7a5aa6] hover:underline"
            >
              All courses
            </a>
          </div>

          <p className="text-xs text-[#5d4d6e] m-0 -mt-2">
            Picked for you because you want to <strong className="text-[#3d2352]">learn numerology</strong>.
          </p>

          {/* 3 Courses Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {/* Card 1: Numerology Foundations */}
            <article className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-3.5 flex flex-col justify-between hover:border-[#f2b25c]/50 transition-all">
              <div className="space-y-3">
                <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#241a4a]/10">
                  <img
                    src="/images/dashboard/course-1.jpg"
                    alt="Numerology Foundations"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#f6c27a] text-[#3a2010] shadow-xs">
                    Start here
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-sm sm:text-base text-[#3d2352] m-0 leading-snug">
                    Numerology Foundations
                  </h3>
                  <p className="text-xs text-[#8a7e96] m-0">
                    Beginner · 6h 30m · 24 lessons
                  </p>
                  <div className="flex items-center gap-1 text-xs text-[#e0a23b] font-bold pt-0.5">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7z" fill="#e0a23b" />
                    </svg>
                    <span className="text-[#3d2352]">4.9</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-[#efe4d2] flex items-center justify-between">
                <strong className="text-sm font-bold text-[#3d2352]">₹14,999</strong>
                <a
                  href="http://localhost:3000/courses"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-1.5 rounded-full bg-[#7a5aa6] hover:bg-[#684994] text-white font-semibold text-xs transition-colors no-underline"
                >
                  View course
                </a>
              </div>
            </article>

            {/* Card 2: Advanced Chart Reading & Remedies */}
            <article className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-3.5 flex flex-col justify-between hover:border-[#f2b25c]/50 transition-all">
              <div className="space-y-3">
                <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#241a4a]/10">
                  <img
                    src="/images/dashboard/course-2.jpg"
                    alt="Advanced Chart Reading & Remedies"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-sm sm:text-base text-[#3d2352] m-0 leading-snug">
                    Advanced Chart Reading & Remedies
                  </h3>
                  <p className="text-xs text-[#8a7e96] m-0">
                    Intermediate · 15h · 28 lessons
                  </p>
                  <div className="flex items-center gap-1 text-xs text-[#e0a23b] font-bold pt-0.5">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7z" fill="#e0a23b" />
                    </svg>
                    <span className="text-[#3d2352]">4.8</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-[#efe4d2] flex items-center justify-between">
                <strong className="text-sm font-bold text-[#3d2352]">₹24,999</strong>
                <a
                  href="http://localhost:3000/courses"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-1.5 rounded-full bg-[#7a5aa6] hover:bg-[#684994] text-white font-semibold text-xs transition-colors no-underline"
                >
                  View course
                </a>
              </div>
            </article>

            {/* Card 3: Manifestation */}
            <article className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-3.5 flex flex-col justify-between hover:border-[#f2b25c]/50 transition-all">
              <div className="space-y-3">
                <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#241a4a]/10">
                  <img
                    src="/images/dashboard/course-3.jpg"
                    alt="Manifestation"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-sm sm:text-base text-[#3d2352] m-0 leading-snug">
                    Manifestation
                  </h3>
                  <p className="text-xs text-[#8a7e96] m-0">
                    Beginner · 4h · 12 lessons
                  </p>
                  <div className="flex items-center gap-1 text-xs text-[#e0a23b] font-bold pt-0.5">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7z" fill="#e0a23b" />
                    </svg>
                    <span className="text-[#3d2352]">4.7</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-[#efe4d2] flex items-center justify-between">
                <strong className="text-sm font-bold text-[#3d2352]">₹7,999</strong>
                <a
                  href="http://localhost:3000/courses"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-1.5 rounded-full bg-[#7a5aa6] hover:bg-[#684994] text-white font-semibold text-xs transition-colors no-underline"
                >
                  View course
                </a>
              </div>
            </article>
          </div>
        </section>

        {/* ROW 3: Upcoming live sessions + From Teejaswinni */}
        <div id="live-sessions" className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {/* Left Card: Upcoming live sessions */}
          <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-5 shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1">
                <h2 className="font-serif font-bold text-base text-[#3d2352] m-0">
                  Upcoming live sessions
                </h2>
                <a
                  href="#live-sessions"
                  className="text-xs font-bold text-[#7a5aa6] hover:underline"
                >
                  All sessions
                </a>
              </div>

              {/* Event Row */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Date square */}
                  <div className="w-12 h-12 rounded-[10px] bg-[#f7f1e7] flex flex-col items-center justify-center text-center shrink-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a7e96]">
                      THU
                    </span>
                    <span className="text-lg font-black text-[#3d2352] leading-none mt-0.5">
                      12
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="font-serif font-bold text-sm text-[#3d2352] truncate m-0">
                      Monthly open Q&A
                    </p>
                    <p className="text-xs text-[#8a7e96] m-0 mt-0.5 truncate">
                      Open to all students · 6:00 – 7:00 PM IST · Google Meet
                    </p>
                  </div>
                </div>

                {/* Add to calendar button */}
                <button
                  type="button"
                  onClick={handleAddLiveToCalendar}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#efe4d2] hover:border-[#7a5aa6] text-xs font-bold text-[#7a5aa6] bg-white transition-colors cursor-pointer shrink-0 shadow-xs"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="4" y="5" width="16" height="15" rx="3" />
                    <path d="M16 2v4M8 2v4M4 10h16" />
                  </svg>
                  <span>Add to calendar</span>
                </button>
              </div>
            </div>
          </section>

          {/* Right Card: From Teejaswinni */}
          <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-5 shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1">
                <h2 className="font-serif font-bold text-base text-[#3d2352] m-0">
                  From Teejaswinni
                </h2>
                {!announcementRead ? (
                  <button
                    type="button"
                    onClick={() => setAnnouncementRead(true)}
                    className="text-xs font-semibold text-[#7a5aa6] hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    Mark as read
                  </button>
                ) : (
                  <span className="text-xs text-[#3fae6b] font-semibold">✓ Read</span>
                )}
              </div>

              {/* Message block */}
              <div className="flex items-start gap-2.5 pt-1">
                <span className="w-2 h-2 rounded-full bg-[#7a5aa6] shrink-0 mt-1.5" />
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#d9952f] m-0">Today</p>
                  <p className="text-sm font-bold text-[#3d2352] m-0">
                    Welcome to the academy!
                  </p>
                  <p className="text-xs text-[#5d4d6e] leading-relaxed m-0">
                    Start with Module 1 of Numerology Foundations, then join our free monthly Q&A to meet other students.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
        </main>
      </div>

      {/* Footer */}
      <StudentFooter />

      {/* Modal: "What this means" (Life Path 33 Details) */}
      {showLifePathModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-[24px] bg-[#1e153e] border border-[#fdd9a3]/30 shadow-2xl p-6 text-[#f3eefb] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#fdd9a3]/20 text-[#fdd9a3] font-bold font-serif flex items-center justify-center text-sm">
                  33
                </div>
                <h3 className="font-serif text-lg text-[#f7d2a0] m-0">
                  Life Path 33: The Master Teacher
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowLifePathModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-[#b9addb] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#b9addb] leading-relaxed m-0">
              In Pythagorean and Vedic Numerology, <strong>33</strong> is the Master Number of selfless service,
              universal harmony, and spiritual guidance. Known as <em>The Master Teacher</em>, individuals with
              this vibration carry a profound calling to uplift others through wisdom and compassion.
            </p>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowLifePathModal(false)}
                className="px-4 py-1.5 rounded-full bg-[#f6c27a] text-[#3a2010] font-bold text-xs cursor-pointer hover:bg-[#ffd8a2] transition-colors"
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
