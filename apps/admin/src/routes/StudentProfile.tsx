import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import { INITIAL_STUDENTS, Student } from './Students';
import {
  ChevronLeft,
  Phone,
  Edit2,
  MoreHorizontal,
  User,
  BookOpen,
  BarChart2,
  Calendar,
  FileText,
  Check,
  X,
  Download,
  Clock,
  Award,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

export const StudentProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Find student by ID or default to Priya Sharma (STU-1037)
  const targetId = id || 'STU-1037';
  const defaultStudent =
    INITIAL_STUDENTS.find((s) => s.id === targetId) ||
    INITIAL_STUDENTS.find((s) => s.id === 'STU-1037') ||
    INITIAL_STUDENTS[0];

  // Component State
  const [student, setStudent] = useState<Student>({
    ...defaultStudent,
    dob: defaultStudent.dob || '14 Mar 1992',
    gender: defaultStudent.gender || 'Female',
    occupation: defaultStudent.occupation || 'Interior designer',
    language: defaultStudent.language || 'English',
    city: defaultStudent.city || 'Bengaluru',
    state: defaultStudent.state || 'Karnataka',
    pincode: defaultStudent.pincode || '560038',
    address: defaultStudent.address || '42, 5th Cross, Indiranagar, Bengaluru, Karnataka 560038',
    foundUs: defaultStudent.foundUs || 'Instagram · free Life Path calculator',
    coursesCount: defaultStudent.coursesCount || 2,
    totalPaid: defaultStudent.totalPaid || '₹42,497',
    accessUntil: defaultStudent.accessUntil || 'Oct 2027',
  });

  // Keep student state synced when targetId param changes
  useEffect(() => {
    const s =
      INITIAL_STUDENTS.find((item) => item.id === targetId) ||
      INITIAL_STUDENTS.find((item) => item.id === 'STU-1037') ||
      INITIAL_STUDENTS[0];
    if (s) {
      setStudent({
        ...s,
        dob: s.dob || '14 Mar 1992',
        gender: s.gender || 'Female',
        occupation: s.occupation || 'Interior designer',
        language: s.language || 'English',
        city: s.city || 'Bengaluru',
        state: s.state || 'Karnataka',
        pincode: s.pincode || '560038',
        address: s.address || '42, 5th Cross, Indiranagar, Bengaluru, Karnataka 560038',
        foundUs: s.foundUs || 'Instagram · free Life Path calculator',
        coursesCount: s.coursesCount || 2,
        totalPaid: s.totalPaid || '₹42,497',
        accessUntil: s.accessUntil || 'Oct 2027',
      });
    }
  }, [targetId]);

  const [activeTab, setActiveTab] = useState<
    'profile' | 'enrollments' | 'progress' | 'payments' | 'consultations' | 'notes'
  >('profile');

  // Toast States
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [actionMenuOpen, setActionMenuOpen] = useState(false);

  // Notes state
  const [notesList, setNotesList] = useState<Array<{ id: string; date: string; author: string; text: string }>>([
    {
      id: 'n-1',
      date: '28 Oct 2026 · 11:30 AM',
      author: 'Teejaswinni',
      text: 'Very engaged during the Sunday Master Numbers session. Recommended remedies for Name vibration 5.',
    },
    {
      id: 'n-2',
      date: '19 Oct 2026 · 04:15 PM',
      author: 'Admin Desk',
      text: 'Requested verification digital certificate for Numerology Foundations upon completion.',
    },
  ]);
  const [newNoteText, setNewNoteText] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;

    const newNote = {
      id: `n-${Date.now()}`,
      date: 'Just now',
      author: 'Teejaswinni',
      text: newNoteText.trim(),
    };

    setNotesList([newNote, ...notesList]);
    setNewNoteText('');
    showToast('Added note to student history!');
  };

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.625rem,0.4rem_+_1vw,1.75rem)] gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
      }}
    >
      {/* 1. Sidebar */}
      <AdminSidebar />

      {/* 2. Main Content Wrapper */}
      <div className="flex-1 flex flex-col gap-[clamp(1.5rem,1.2rem_+_1vw,2.5rem)] min-w-0 max-w-[1281px] w-full mx-auto">
        {/* Floating Header with Breadcrumb */}
        <AdminHeader
          title="Students"
          breadcrumb={student.name}
          breadcrumbLink="/students"
        />

        {/* Main Content */}
        <main className="space-y-[clamp(1.25rem,1rem_+_0.8vw,1.625rem)] pb-12 min-w-0 w-full">
          {/* Back Navigation Breadcrumb Link */}
          <div>
            <Link
              to="/students"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-bold tracking-[1.5px] uppercase text-[#f3eefb] hover:text-[#fdd9a3] transition-colors group cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-transform group-hover:-translate-x-1"
              >
                <path d="M15 6l-6 6 6 6" />
              </svg>
              <span>BACK TO STUDENTS</span>
            </Link>
          </div>

          {/* Section 0: Student Hero Profile Banner */}
          <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 flex flex-col gap-4 sm:gap-5 shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0">
            {/* Top Row: Left (Avatar + Name info) & Right (4 Metrics) */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6 min-w-0 w-full">
              {/* Left: Avatar + Name + Subtitle */}
              <div className="flex items-center gap-4 min-w-0">
                <span className="w-[76px] h-[76px] rounded-full bg-[#c9b4f0] text-[#3a2468] flex items-center justify-center font-serif text-[28px] shrink-0 shadow-[0_0_0_3px_#2a2058,0_0_0_4.5px_#fdd9a3] leading-none">
                  {student.avatar}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="font-serif text-[28px] text-[#f7d2a0] font-normal leading-[33.6px]">
                      {student.name}
                    </h1>
                    <span className="bg-[#3fd07a]/16 text-[#3fd07a] text-[13px] font-bold px-3 py-[3px] rounded-full">
                      Active
                    </span>
                  </div>
                  <p className="text-[14.5px] text-[#b9addb] mt-1 truncate">
                    {student.id} · {student.city || 'Bengaluru'} · joined {student.enrolledDate} · last active {student.lastActive.toLowerCase()}
                  </p>
                </div>
              </div>

              {/* Right: 4 Quick Metric Blocks */}
              <div className="flex items-center flex-wrap self-start lg:self-auto shrink-0">
                {/* Courses */}
                <div className="border-l border-white/15 px-[18px] first:border-l-0 sm:first:border-l">
                  <p className="text-[12px] text-[#b9addb]">Courses</p>
                  <p className="font-serif text-[20px] text-[#f7d2a0] font-normal mt-0.5 leading-tight">
                    {student.coursesCount || 2}
                  </p>
                </div>

                {/* Progress */}
                <div className="border-l border-white/15 px-[18px]">
                  <p className="text-[12px] text-[#b9addb]">Progress</p>
                  <p className="font-serif text-[20px] text-[#f7d2a0] font-normal mt-0.5 leading-tight">
                    {student.progress}%
                  </p>
                </div>

                {/* Paid */}
                <div className="border-l border-white/15 px-[18px]">
                  <p className="text-[12px] text-[#b9addb]">Paid</p>
                  <p className="font-serif text-[20px] text-[#f7d2a0] font-normal mt-0.5 leading-tight">
                    {student.totalPaid || '₹42,497'}
                  </p>
                </div>

                {/* Access until */}
                <div className="border-l border-white/15 px-[18px]">
                  <p className="text-[12px] text-[#b9addb]">Access until</p>
                  <p className="font-serif text-[20px] text-[#f7d2a0] font-normal mt-0.5 leading-tight">
                    {student.accessUntil || 'Oct 2027'}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Row: Action Buttons (WhatsApp, Edit profile, 3-dots) placed below on the left */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <a
                href={`https://wa.me/${student.phone.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-[42px] px-4 rounded-full border border-[#fdd9a3] text-[#fdd9a3] hover:bg-[#fdd9a3]/10 text-[14.5px] font-medium flex items-center gap-2 transition-all cursor-pointer"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8 18.4z" />
                  <path d="M9 9.5c.3 2 2.3 4.2 4.5 4.8l1.2-1.2 1.8.8-.4 1.6c-3.6.2-7.2-3.4-7-7l1.6-.4.8 1.8z" />
                </svg>
                <span>WhatsApp</span>
              </a>

              <Link
                to={`/students/${student.id}/edit`}
                className="h-[42px] px-[18px] rounded-full bg-[#fdd9a3] hover:bg-[#ffd8a2] active:scale-[0.98] text-[#3a2468] text-[14.5px] font-bold flex items-center gap-2 shadow-[0_2px_12px_rgba(253,217,163,0.35)] transition-all cursor-pointer"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 20h4L19 9l-4-4L4 16z" />
                  <path d="m13.5 6.5 4 4" />
                </svg>
                <span>Edit profile</span>
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setActionMenuOpen(!actionMenuOpen)}
                  className="w-[42px] h-[42px] rounded-full border border-[#fdd9a3]/50 text-[#fdd9a3] hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                  title="More actions"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="5.5" r="1.3" fill="currentColor" />
                    <circle cx="12" cy="12" r="1.3" fill="currentColor" />
                    <circle cx="12" cy="18.5" r="1.3" fill="currentColor" />
                  </svg>
                </button>

                {actionMenuOpen && (
                  <div
                    className="absolute left-0 sm:left-auto sm:right-0 mt-1 w-44 bg-[#221448] border border-[#fdd9a3]/25 rounded-xl shadow-2xl p-1 z-50 text-[12.5px] animate-in fade-in zoom-in-95"
                    onMouseLeave={() => setActionMenuOpen(false)}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActionMenuOpen(false);
                        showToast('Digital certificate link copied to clipboard!');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[#f3eefb] hover:bg-white/10 transition-colors text-left cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-[#fdd9a3]" />
                      <span>Copy Certificate</span>
                    </button>
                    <a
                      href={`mailto:${student.email}`}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[#f3eefb] hover:bg-white/10 transition-colors text-left"
                    >
                      <ExternalLink className="w-4 h-4 text-[#7fb3ff]" />
                      <span>Send Email</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Section 1: Two Column Layout (Sticky Nav Tabs + Tab Content) */}
          <div className="grid grid-cols-1 lg:grid-cols-[250px_1fr] gap-5 items-start min-w-0">
            {/* Column 1: Navigation Tabs Bar */}
            <nav className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-2.5 flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible sticky top-3 z-10 scrollbar-none">
              {/* Tab 1: Profile */}
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`h-[46px] min-h-[46px] px-3.5 flex items-center gap-3 rounded-xl text-[15px] whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'profile'
                    ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-[0_2px_12px_rgba(253,217,163,0.35)]'
                    : 'text-[#f3eefb] font-normal hover:text-[#fdd9a3] hover:bg-white/[0.05]'
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={activeTab === 'profile' ? 'text-[#3a2468]' : 'text-[#f3eefb]'}
                >
                  <circle cx="12" cy="8.5" r="3.5" />
                  <path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" />
                </svg>
                <span>Profile</span>
              </button>

              {/* Tab 2: Enrollments */}
              <button
                type="button"
                onClick={() => setActiveTab('enrollments')}
                className={`h-[46px] min-h-[46px] px-3.5 flex items-center gap-3 rounded-xl text-[15px] whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'enrollments'
                    ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-[0_2px_12px_rgba(253,217,163,0.35)]'
                    : 'text-[#f3eefb] font-normal hover:text-[#fdd9a3] hover:bg-white/[0.05]'
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={activeTab === 'enrollments' ? 'text-[#3a2468]' : 'text-[#f3eefb]'}
                >
                  <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5" />
                  <path d="M12 6.5C14 5 17 4.5 20 5v6" />
                  <path d="M12 6.5v13" />
                  <path d="m15 19 1-3 4.2-4.2a1.4 1.4 0 0 1 2 2L18 18z" />
                </svg>
                <span>Enrollments</span>
              </button>

              {/* Tab 3: Learning progress */}
              <button
                type="button"
                onClick={() => setActiveTab('progress')}
                className={`h-[46px] min-h-[46px] px-3.5 flex items-center gap-3 rounded-xl text-[15px] whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'progress'
                    ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-[0_2px_12px_rgba(253,217,163,0.35)]'
                    : 'text-[#f3eefb] font-normal hover:text-[#fdd9a3] hover:bg-white/[0.05]'
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={activeTab === 'progress' ? 'text-[#3a2468]' : 'text-[#f3eefb]'}
                >
                  <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
                </svg>
                <span>Learning progress</span>
              </button>

              {/* Tab 4: Payments */}
              <button
                type="button"
                onClick={() => setActiveTab('payments')}
                className={`h-[46px] min-h-[46px] px-3.5 flex items-center gap-3 rounded-xl text-[15px] whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'payments'
                    ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-[0_2px_12px_rgba(253,217,163,0.35)]'
                    : 'text-[#f3eefb] font-normal hover:text-[#fdd9a3] hover:bg-white/[0.05]'
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={activeTab === 'payments' ? 'text-[#3a2468]' : 'text-[#f3eefb]'}
                >
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M9 8h6M9 10.5h6M10.5 8c2.6 0 2.6 4.8 0 4.8H9l4 3.4" />
                </svg>
                <span>Payments</span>
              </button>

              {/* Tab 5: Consultations */}
              <button
                type="button"
                onClick={() => setActiveTab('consultations')}
                className={`h-[46px] min-h-[46px] px-3.5 flex items-center gap-3 rounded-xl text-[15px] whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'consultations'
                    ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-[0_2px_12px_rgba(253,217,163,0.35)]'
                    : 'text-[#f3eefb] font-normal hover:text-[#fdd9a3] hover:bg-white/[0.05]'
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={activeTab === 'consultations' ? 'text-[#3a2468]' : 'text-[#f3eefb]'}
                >
                  <rect x="4" y="5" width="16" height="15" rx="3" />
                  <path d="M4 10h16M9 3v4M15 3v4" />
                </svg>
                <span>Consultations</span>
              </button>

              {/* Tab 6: Notes */}
              <button
                type="button"
                onClick={() => setActiveTab('notes')}
                className={`h-[46px] min-h-[46px] px-3.5 flex items-center gap-3 rounded-xl text-[15px] whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'notes'
                    ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-[0_2px_12px_rgba(253,217,163,0.35)]'
                    : 'text-[#f3eefb] font-normal hover:text-[#fdd9a3] hover:bg-white/[0.05]'
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={activeTab === 'notes' ? 'text-[#3a2468]' : 'text-[#f3eefb]'}
                >
                  <path d="M6 4h9l3 3v13H6z" />
                  <path d="M9 10h6M9 13.5h6M9 17h4" />
                </svg>
                <span>Notes</span>
              </button>
            </nav>

            {/* Column 2: Tab Content Panels */}
            <div className="min-w-0 w-full space-y-5">
              {/* TAB 1: Profile (Personal Details from HTML) */}
              {activeTab === 'profile' && (
                <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[18px] flex flex-col gap-3.5 shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0">
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-serif text-[20px] text-[#f7d2a0] font-normal leading-tight">
                      Personal details
                    </h2>
                  </div>

                  {/* 12 Grid Field Items */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {/* 1. Full name */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Full name</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1 truncate">
                        {student.name}
                      </p>
                    </div>

                    {/* 2. Student ID */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Student ID</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.id}
                      </p>
                    </div>

                    {/* 3. Joined */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Joined</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.enrolledDate}
                      </p>
                    </div>

                    {/* 4. Email */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Email</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1 truncate">
                        {student.email}
                      </p>
                    </div>

                    {/* 5. Mobile / WhatsApp */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Mobile / WhatsApp</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.phone}
                      </p>
                    </div>

                    {/* 6. Date of birth */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Date of birth</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.dob || '14 Mar 1992'}
                      </p>
                    </div>

                    {/* 7. Gender */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Gender</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.gender || 'Female'}
                      </p>
                    </div>

                    {/* 8. Occupation */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Occupation</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1 truncate">
                        {student.occupation || 'Interior designer'}
                      </p>
                    </div>

                    {/* 9. Preferred language */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Preferred language</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.language || 'English'}
                      </p>
                    </div>

                    {/* 10. City */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">City</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.city || 'Bengaluru'}
                      </p>
                    </div>

                    {/* 11. State */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">State</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.state || 'Karnataka'}
                      </p>
                    </div>

                    {/* 12. Pincode */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Pincode</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.pincode || '560038'}
                      </p>
                    </div>
                  </div>

                  {/* 2 Full-width Bottom Cards */}
                  <div className="space-y-3">
                    {/* 13. Address */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">Address</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.address || '42, 5th Cross, Indiranagar, Bengaluru, Karnataka 560038'}
                      </p>
                    </div>

                    {/* 14. How they found us */}
                    <div className="bg-white/[0.04] border border-white/[0.08] rounded-[10px] p-[12px_14px]">
                      <p className="text-[12.5px] text-[#b9addb]">How they found us</p>
                      <p className="text-[15px] text-[#f3eefb] font-medium mt-1">
                        {student.foundUs || 'Instagram · free Life Path calculator'}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 2: Enrollments */}
              {activeTab === 'enrollments' && (
                <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0 space-y-4">
                  <h2 className="font-serif text-[clamp(1.2rem,1.1rem_+_0.5vw,1.5rem)] text-[#f7d2a0] font-normal tracking-wide">
                    Enrolled Courses (2)
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Course 1 */}
                    <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08] flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] font-bold">
                            Primary Course
                          </span>
                          <span className="text-xs text-[#3fd07a] font-bold">Active</span>
                        </div>
                        <h3 className="font-serif text-[17px] text-[#f7d2a0] font-normal">
                          Numerology Foundations
                        </h3>
                        <p className="text-xs text-[#b9addb] mt-0.5">
                          Enrolled on 19 Oct 2026 · Batch #NF-2026-B
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#b9addb]">Course Progress</span>
                          <span className="text-[#fdd9a3] font-bold">{student.progress}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-[#fdd9a3]"
                            style={{ width: `${student.progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-[#b9addb]">
                        <span>Access until: Oct 2027</span>
                        <span className="text-[#fdd9a3]">Certificate Pending</span>
                      </div>
                    </div>

                    {/* Course 2 */}
                    <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08] flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 font-bold">
                            Advanced Level
                          </span>
                          <span className="text-xs text-[#3fd07a] font-bold">Enrolled</span>
                        </div>
                        <h3 className="font-serif text-[17px] text-[#f7d2a0] font-normal">
                          Advanced Chart Reading &amp; Remedies
                        </h3>
                        <p className="text-xs text-[#b9addb] mt-0.5">
                          Enrolled on 20 Oct 2026 · Batch #AC-2026-A
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#b9addb]">Course Progress</span>
                          <span className="text-[#fdd9a3] font-bold">28%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full bg-[#fdd9a3]" style={{ width: '28%' }} />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-[#b9addb]">
                        <span>Access until: Oct 2027</span>
                        <span className="text-[#b9addb]">In Progress</span>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 3: Learning progress */}
              {activeTab === 'progress' && (
                <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0 space-y-4">
                  <h2 className="font-serif text-[clamp(1.2rem,1.1rem_+_0.5vw,1.5rem)] text-[#f7d2a0] font-normal tracking-wide">
                    Learning Progress Breakdown
                  </h2>

                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-[#f3eefb]">
                          Module 1: Foundations of Core Numbers
                        </p>
                        <p className="text-xs text-[#b9addb]">6 Lessons · Completed on 22 Oct 2026</p>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#3fd07a]/15 text-[#3fd07a] border border-[#3fd07a]/30">
                        100% Done
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-[#f3eefb]">
                          Module 2: Master Numbers 11, 22, 33
                        </p>
                        <p className="text-xs text-[#b9addb]">5 Lessons · Completed on 25 Oct 2026</p>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#3fd07a]/15 text-[#3fd07a] border border-[#3fd07a]/30">
                        100% Done
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-[#f3eefb]">
                          Module 3: Karmic Debt &amp; Lessons
                        </p>
                        <p className="text-xs text-[#b9addb]">4 Lessons · 3 completed</p>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] border border-[#fdd9a3]/30">
                        75% In Progress
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-[#f3eefb]">
                          Module 4: Personal Year &amp; Pinnacles
                        </p>
                        <p className="text-xs text-[#b9addb]">6 Lessons · 2 completed</p>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] border border-[#fdd9a3]/30">
                        33% In Progress
                      </span>
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 4: Payments */}
              {activeTab === 'payments' && (
                <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-serif text-[clamp(1.2rem,1.1rem_+_0.5vw,1.5rem)] text-[#f7d2a0] font-normal tracking-wide">
                        Payment History
                      </h2>
                      <p className="text-xs text-[#b9addb] mt-0.5">
                        Total Amount Paid: <strong className="text-[#f7d2a0]">{student.totalPaid || '₹42,497'}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                      <div>
                        <p className="font-semibold text-[#f3eefb]">Numerology Foundations</p>
                        <p className="text-xs text-[#b9addb]">19 Oct 2026 · UPI (Razorpay) · #TXN-90412</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#f7d2a0]">₹14,999</span>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#3fd07a]/15 text-[#3fd07a]">
                          Paid
                        </span>
                        <button
                          type="button"
                          onClick={() => showToast('Downloaded Invoice #INV-2026-881')}
                          className="p-1.5 rounded-lg text-[#b9addb] hover:text-[#fdd9a3] transition-colors cursor-pointer"
                          title="Download Invoice"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                      <div>
                        <p className="font-semibold text-[#f3eefb]">Advanced Chart Reading &amp; Remedies</p>
                        <p className="text-xs text-[#b9addb]">20 Oct 2026 · Credit Card · #TXN-90488</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#f7d2a0]">₹27,498</span>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#3fd07a]/15 text-[#3fd07a]">
                          Paid
                        </span>
                        <button
                          type="button"
                          onClick={() => showToast('Downloaded Invoice #INV-2026-894')}
                          className="p-1.5 rounded-lg text-[#b9addb] hover:text-[#fdd9a3] transition-colors cursor-pointer"
                          title="Download Invoice"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 5: Consultations */}
              {activeTab === 'consultations' && (
                <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0 space-y-4">
                  <h2 className="font-serif text-[clamp(1.2rem,1.1rem_+_0.5vw,1.5rem)] text-[#f7d2a0] font-normal tracking-wide">
                    Private Consultations (1)
                  </h2>

                  <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-base text-[#f7d2a0]">
                        Name Correction &amp; Career Alignment Session
                      </h3>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#3fd07a]/15 text-[#3fd07a]">
                        Completed
                      </span>
                    </div>
                    <p className="text-xs text-[#b9addb]">
                      Conducted on 22 Oct 2026 by Teejaswinni · 45 mins Zoom consultation
                    </p>
                    <p className="text-[13px] text-[#f3eefb]/90 bg-white/[0.02] p-3 rounded-lg border border-white/5">
                      <strong>Prescribed Remedies:</strong> Recommended spelling tweak to align with vibration 5.
                      Suggested wearing green tourmaline or emerald on Wednesdays. Life Path Number 7 insights delivered.
                    </p>
                  </div>
                </section>
              )}

              {/* TAB 6: Notes */}
              {activeTab === 'notes' && (
                <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(1rem,0.8rem_+_0.8vw,1.5rem)] shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0 space-y-4">
                  <h2 className="font-serif text-[clamp(1.2rem,1.1rem_+_0.5vw,1.5rem)] text-[#f7d2a0] font-normal tracking-wide">
                    Internal Staff Notes
                  </h2>

                  {/* Add Note Form */}
                  <form onSubmit={handleAddNote} className="space-y-2">
                    <textarea
                      rows={3}
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder="Add an observation or reminder about this student..."
                      className="w-full p-3 rounded-xl bg-white/[0.06] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] placeholder-[#b9addb]/60"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-full bg-[#fdd9a3] text-[#3a2468] text-xs font-bold hover:bg-[#ffd8a2] transition-colors cursor-pointer"
                      >
                        Add Note
                      </button>
                    </div>
                  </form>

                  {/* Notes History */}
                  <div className="space-y-3 pt-2">
                    {notesList.map((n) => (
                      <div
                        key={n.id}
                        className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs text-[#b9addb]">
                          <span className="font-semibold text-[#fdd9a3]">{n.author}</span>
                          <span>{n.date}</span>
                        </div>
                        <p className="text-[13px] text-[#f3eefb]/95">{n.text}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* ================= TOAST NOTIFICATION ================= */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#fdd9a3] text-[#3a2468] px-4 py-2.5 rounded-full font-bold text-[13px] shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <Check className="w-4 h-4 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
