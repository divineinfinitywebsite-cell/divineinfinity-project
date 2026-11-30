import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import { INITIAL_STUDENTS, Student } from './Students';
import {
  User,
  Home,
  Camera,
  Shield,
  BookOpen,
  Trash2,
  Calendar,
  Check,
  ChevronDown,
} from 'lucide-react';

export const StudentEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Find student by ID or default to Priya Sharma (STU-1037)
  const targetId = id || 'STU-1037';
  const defaultStudent =
    INITIAL_STUDENTS.find((s) => s.id === targetId) ||
    INITIAL_STUDENTS.find((s) => s.id === 'STU-1037') ||
    INITIAL_STUDENTS[0];

  // Form State
  const [formData, setFormData] = useState({
    name: defaultStudent.name,
    email: defaultStudent.email,
    phone: defaultStudent.phone.replace(/[^0-9]/g, '') || '9886130000',
    dob: defaultStudent.dob ? (defaultStudent.id === 'STU-1042' ? '1994-08-12' : '1992-03-14') : '1992-03-14',
    gender: defaultStudent.gender || (defaultStudent.id === 'STU-1042' ? 'Male' : 'Female'),
    occupation: defaultStudent.occupation || (defaultStudent.id === 'STU-1042' ? 'Senior UX Consultant' : 'Interior designer'),
    language: defaultStudent.language || 'English',
    street: defaultStudent.address ? defaultStudent.address.split(',')[0] + ', ' + (defaultStudent.address.split(',')[1] || '') : (defaultStudent.id === 'STU-1042' ? '18, 12th Main, HAL 2nd Stage' : '42, 5th Cross, Indiranagar'),
    city: defaultStudent.city || 'Bengaluru',
    state: defaultStudent.state || 'Karnataka',
    pincode: defaultStudent.pincode || '560038',
  });

  // Toggles State
  const [accountActive, setAccountActive] = useState(true);
  const [whatsappUpdates, setWhatsappUpdates] = useState(true);
  const [emailUpdates, setEmailUpdates] = useState(false);

  // Courses access list
  const [courses, setCourses] = useState(() => {
    if (defaultStudent.id === 'STU-1042') {
      return [
        {
          id: 'c1',
          title: 'Numerology Foundations',
          progress: '12% complete',
          accessUntil: '2027-10-28',
        },
      ];
    }
    return [
      {
        id: 'c1',
        title: 'Numerology Foundations',
        progress: '78% complete',
        accessUntil: '2027-10-19',
      },
      {
        id: 'c2',
        title: 'Advanced Chart Reading & Remedies',
        progress: '50% complete',
        accessUntil: '2027-10-22',
      },
    ];
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setIsSaved(false);
  };

  const handleCourseDateChange = (courseId: string, newDate: string) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, accessUntil: newDate } : c))
    );
    setIsSaved(false);
  };

  const handleRemoveCourse = (courseId: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== courseId));
    setIsSaved(false);
    showToast('Course access removed');
  };

  const handleEnrollCourse = () => {
    const newCourse = {
      id: `c-${Date.now()}`,
      title: 'Name Correction Masterclass',
      progress: '0% complete',
      accessUntil: '2027-11-25',
    };
    setCourses((prev) => [...prev, newCourse]);
    setIsSaved(false);
    showToast('Enrolled in Name Correction Masterclass');
  };

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaved(true);
    showToast('All changes saved successfully!');
  };

  const handleDiscard = () => {
    navigate(`/students/${targetId}`);
  };

  const handleSendResetLink = () => {
    showToast(`Password reset link sent to ${formData.email}!`);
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
        {/* Floating Header with Breadcrumb: Students / Priya Sharma / Edit */}
        <AdminHeader
          title="Students"
          breadcrumb={`${formData.name} / Edit`}
          breadcrumbLink={`/students/${targetId}`}
        />

        {/* Main Content Area */}
        <main className="space-y-5 pb-16 min-w-0 w-full">
          {/* Back Navigation Link: < BACK TO PROFILE */}
          <div>
            <Link
              to={`/students/${targetId}`}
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
              <span>BACK TO PROFILE</span>
            </Link>
          </div>

          {/* Page Heading & Subtitle */}
          <div>
            <h1 className="font-serif text-[clamp(1.75rem,1.5rem_+_1vw,2.25rem)] text-[#f7d2a0] font-normal leading-tight">
              Edit student
            </h1>
            <p className="text-[14.5px] text-[#b9addb] mt-1">
              {formData.name} · {targetId}. Changes are saved to {formData.gender === 'Male' ? 'his' : formData.gender === 'Female' ? 'her' : 'their'} profile straight away.
            </p>
          </div>

          {/* 2-Column Responsive Layout Form */}
          <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5 items-start min-w-0">
            {/* LEFT COLUMN: Personal details & Address */}
            <div className="space-y-5 min-w-0">
              {/* Card 1: Personal details */}
              <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0">
                <h2 className="font-serif text-[20px] text-[#f7d2a0] font-normal leading-tight flex items-center gap-2.5 mb-4">
                  <span className="text-[#fdd9a3] flex items-center shrink-0">
                    <User className="w-5 h-5" />
                  </span>
                  <span>Personal details</span>
                </h2>

                <div className="space-y-3.5">
                  {/* Row 1: Full name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        Full name<span className="text-[#ff5a5a]"> *</span>
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                        className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        Email<span className="text-[#ff5a5a]"> *</span>
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all"
                      />
                    </div>
                  </div>

                  {/* Row 2: Mobile / WhatsApp & Date of birth */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        Mobile / WhatsApp<span className="text-[#ff5a5a]"> *</span>
                      </label>
                      <input
                        type="text"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        required
                        className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        Date of birth
                      </label>
                      <input
                        type="date"
                        name="dob"
                        value={formData.dob}
                        onChange={handleInputChange}
                        className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all [color-scheme:dark]"
                      />
                    </div>
                  </div>

                  {/* Row 3: Gender, Occupation & Preferred language */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        Gender
                      </label>
                      <div className="relative">
                        <select
                          name="gender"
                          value={formData.gender}
                          onChange={handleInputChange}
                          className="w-full h-[46px] pl-3.5 pr-8 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] appearance-none focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all cursor-pointer [color-scheme:dark]"
                        >
                          <option value="Female" className="bg-[#1f1744] text-[#f3eefb]">Female</option>
                          <option value="Male" className="bg-[#1f1744] text-[#f3eefb]">Male</option>
                          <option value="Other" className="bg-[#1f1744] text-[#f3eefb]">Other</option>
                        </select>
                        <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        Occupation
                      </label>
                      <input
                        type="text"
                        name="occupation"
                        value={formData.occupation}
                        onChange={handleInputChange}
                        className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        Preferred language<span className="text-[#ff5a5a]"> *</span>
                      </label>
                      <div className="relative">
                        <select
                          name="language"
                          value={formData.language}
                          onChange={handleInputChange}
                          className="w-full h-[46px] pl-3.5 pr-8 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] appearance-none focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all cursor-pointer [color-scheme:dark]"
                        >
                          <option value="English" className="bg-[#1f1744] text-[#f3eefb]">English</option>
                          <option value="Hindi" className="bg-[#1f1744] text-[#f3eefb]">Hindi</option>
                          <option value="Kannada" className="bg-[#1f1744] text-[#f3eefb]">Kannada</option>
                        </select>
                        <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Card 2: Address */}
              <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0">
                <h2 className="font-serif text-[20px] text-[#f7d2a0] font-normal leading-tight flex items-center gap-2.5 mb-4">
                  <span className="text-[#fdd9a3] flex items-center shrink-0">
                    <Home className="w-5 h-5" />
                  </span>
                  <span>Address</span>
                </h2>

                <div className="space-y-3.5">
                  {/* Street address */}
                  <div>
                    <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                      Street address
                    </label>
                    <input
                      type="text"
                      name="street"
                      value={formData.street}
                      onChange={handleInputChange}
                      className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all"
                    />
                  </div>

                  {/* City, State & Pincode */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        City<span className="text-[#ff5a5a]"> *</span>
                      </label>
                      <input
                        type="text"
                        name="city"
                        value={formData.city}
                        onChange={handleInputChange}
                        required
                        className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        State<span className="text-[#ff5a5a]"> *</span>
                      </label>
                      <div className="relative">
                        <select
                          name="state"
                          value={formData.state}
                          onChange={handleInputChange}
                          className="w-full h-[46px] pl-3.5 pr-8 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] appearance-none focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all cursor-pointer [color-scheme:dark]"
                        >
                          <option value="Karnataka" className="bg-[#1f1744] text-[#f3eefb]">Karnataka</option>
                          <option value="Maharashtra" className="bg-[#1f1744] text-[#f3eefb]">Maharashtra</option>
                          <option value="Delhi" className="bg-[#1f1744] text-[#f3eefb]">Delhi</option>
                          <option value="Tamil Nadu" className="bg-[#1f1744] text-[#f3eefb]">Tamil Nadu</option>
                        </select>
                        <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[14.5px] text-[#f3eefb] mb-2 font-medium">
                        Pincode<span className="text-[#ff5a5a]"> *</span>
                      </label>
                      <input
                        type="text"
                        name="pincode"
                        value={formData.pincode}
                        onChange={handleInputChange}
                        required
                        className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[15px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all"
                      />
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: Profile photo, Account & messages, Course access */}
            <div className="space-y-5 min-w-0">
              {/* Card 1: Profile photo */}
              <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0">
                <h2 className="font-serif text-[20px] text-[#f7d2a0] font-normal leading-tight flex items-center gap-2.5 mb-4">
                  <span className="text-[#fdd9a3] flex items-center shrink-0">
                    <Camera className="w-5 h-5" />
                  </span>
                  <span>Profile photo</span>
                </h2>

                <div className="flex items-center gap-4">
                  <span className="w-[76px] h-[76px] rounded-full bg-[#c9b4f0] text-[#3a2468] flex items-center justify-center font-serif text-[28px] shrink-0 shadow-[0_0_0_3px_#2a2058,0_0_0_4.5px_#fdd9a3] leading-none">
                    {defaultStudent.avatar || formData.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'PS'}
                  </span>
                  <div className="space-y-1.5">
                    <label className="inline-block">
                      <span className="h-[38px] px-4 rounded-full border border-[#fdd9a3] text-[#fdd9a3] hover:bg-[#fdd9a3]/10 text-[13.5px] font-medium flex items-center justify-center transition-all cursor-pointer">
                        Upload photo
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg"
                        className="hidden"
                        onChange={() => showToast('Photo uploaded successfully!')}
                      />
                    </label>
                    <p className="text-[12.5px] text-[#b9addb]">
                      JPG or PNG, square works best
                    </p>
                  </div>
                </div>
              </section>

              {/* Card 2: Account & messages */}
              <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0 space-y-4">
                <h2 className="font-serif text-[20px] text-[#f7d2a0] font-normal leading-tight flex items-center gap-2.5">
                  <span className="text-[#fdd9a3] flex items-center shrink-0">
                    <Shield className="w-5 h-5" />
                  </span>
                  <span>Account &amp; messages</span>
                </h2>

                {/* Toggle 1: Account active */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div>
                    <p className="text-[15px] font-bold text-[#f3eefb]">Account active</p>
                    <p className="text-[13px] text-[#b9addb] mt-0.5">
                      Turn off to stop sign-in without deleting anything
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountActive(!accountActive);
                      setIsSaved(false);
                    }}
                    className={`w-11 h-6 rounded-full relative p-0.5 transition-colors cursor-pointer shrink-0 ${
                      accountActive ? 'bg-[#fdd9a3]' : 'bg-white/20'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full shadow-md transition-transform ${
                        accountActive
                          ? 'bg-[#3a2468] translate-x-5'
                          : 'bg-white translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Toggle 2: WhatsApp updates */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[15px] font-bold text-[#f3eefb]">WhatsApp updates</p>
                    <p className="text-[13px] text-[#b9addb] mt-0.5">
                      Class reminders, course access reminders and announcements
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWhatsappUpdates(!whatsappUpdates);
                      setIsSaved(false);
                    }}
                    className={`w-11 h-6 rounded-full relative p-0.5 transition-colors cursor-pointer shrink-0 ${
                      whatsappUpdates ? 'bg-[#fdd9a3]' : 'bg-white/20'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full shadow-md transition-transform ${
                        whatsappUpdates
                          ? 'bg-[#3a2468] translate-x-5'
                          : 'bg-white translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Toggle 3: Email updates */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[15px] font-bold text-[#f3eefb]">Email updates</p>
                    <p className="text-[13px] text-[#b9addb] mt-0.5">
                      Receipts, certificates and newsletters
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailUpdates(!emailUpdates);
                      setIsSaved(false);
                    }}
                    className={`w-11 h-6 rounded-full relative p-0.5 transition-colors cursor-pointer shrink-0 ${
                      emailUpdates ? 'bg-[#fdd9a3]' : 'bg-white/20'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full shadow-md transition-transform ${
                        emailUpdates
                          ? 'bg-[#3a2468] translate-x-5'
                          : 'bg-white translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Button: Send password reset link */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleSendResetLink}
                    className="h-[38px] px-4 rounded-full border border-[#fdd9a3]/60 text-[#fdd9a3] hover:bg-[#fdd9a3]/10 text-[14px] font-medium transition-all flex items-center justify-center cursor-pointer"
                  >
                    Send password reset link
                  </button>
                </div>
              </section>

              {/* Card 3: Course access */}
              <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.18)] min-w-0 space-y-3.5">
                <h2 className="font-serif text-[20px] text-[#f7d2a0] font-normal leading-tight flex items-center gap-2.5">
                  <span className="text-[#fdd9a3] flex items-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <span>Course access</span>
                </h2>

                {/* Course Items List */}
                <div className="space-y-3">
                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className="bg-white/[0.04] border border-white/10 rounded-[12px] p-3.5 flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#f7d2a0] text-[15px]">
                            {course.title}
                          </p>
                          <p className="text-[12.5px] text-[#b9addb] mt-0.5">
                            {course.progress}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCourse(course.id)}
                          className="p-1.5 text-[#ff8a8a] hover:bg-[#ff5a5a]/20 rounded-lg transition-colors cursor-pointer"
                          title="Remove course access"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <label className="block text-[13px] text-[#b9addb]">
                        Access until
                        <input
                          type="date"
                          value={course.accessUntil}
                          onChange={(e) =>
                            handleCourseDateChange(course.id, e.target.value)
                          }
                          className="w-full h-[42px] px-3 mt-1.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[14.5px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all [color-scheme:dark]"
                        />
                      </label>
                    </div>
                  ))}
                </div>

                {/* + Enroll in another course */}
                <button
                  type="button"
                  onClick={handleEnrollCourse}
                  className="w-full h-[46px] rounded-[12px] border border-dashed border-[#fdd9a3]/45 text-[#fdd9a3] hover:bg-[#fdd9a3]/10 text-[14.5px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>+ Enroll in another course</span>
                </button>

                <p className="text-[12.5px] text-[#b9addb] text-center sm:text-left">
                  Removing a course ends access but keeps payment records.
                </p>
              </section>
            </div>

            {/* Bottom Floating/Sticky Action Bar */}
            <div className="col-span-1 lg:col-span-2 bg-[#22184e]/92 backdrop-blur-md border border-[#fdd9a3]/35 rounded-full p-[12px_20px] shadow-[0_16px_40px_rgba(0,0,0,0.4)] flex items-center justify-between gap-3 sticky bottom-4 z-30 min-w-0">
              <div className="flex items-center gap-2 text-[14px] text-[#b9addb]">
                <span className="w-2 h-2 rounded-full bg-[#3fd07a] shrink-0" />
                <span>All changes saved</span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDiscard}
                  className="h-[44px] px-5 rounded-full border border-[#fdd9a3] text-[#fdd9a3] hover:bg-[#fdd9a3]/10 text-[15px] font-medium transition-all cursor-pointer"
                >
                  Discard changes
                </button>
                <button
                  type="submit"
                  className="h-[44px] px-6 rounded-full bg-[#fdd9a3] hover:bg-[#ffd8a2] active:scale-[0.98] text-[#3a2468] text-[15px] font-bold transition-all shadow-[0_2px_12px_rgba(253,217,163,0.35)] cursor-pointer"
                >
                  Save changes
                </button>
              </div>
            </div>
          </form>
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1f1744] border border-[#fdd9a3] text-[#f3eefb] px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-6 h-6 rounded-full bg-[#3fd07a]/20 text-[#3fd07a] flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <p className="text-[14px] font-medium">{toastMessage}</p>
        </div>
      )}
    </div>
  );
};
