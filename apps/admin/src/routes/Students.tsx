import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import {
  IconRevenue,
  IconTrendingUp,
  IconActiveStudents,
} from '../components/AdminIcons';
import {
  Search,
  Plus,
  Download,
  MoreHorizontal,
  Clock,
  Check,
  X,
  Edit2,
  Trash2,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertCircle,
} from 'lucide-react';

export interface Student {
  id: string; // e.g. 'STU-1042'
  name: string;
  avatar: string; // 'RM'
  phone: string;
  email: string;
  course: string;
  additionalCoursesCount?: number;
  progress: number; // 0 - 100
  paymentStatus: 'Paid' | 'Pending' | 'Refunded';
  lastActive: string;
  enrolledDate: string;
  notes?: string;
  // Extended Profile fields from HTML:
  dob?: string;
  gender?: string;
  occupation?: string;
  language?: string;
  city?: string;
  state?: string;
  pincode?: string;
  address?: string;
  foundUs?: string;
  coursesCount?: number;
  totalPaid?: string;
  accessUntil?: string;
}

export const INITIAL_STUDENTS: Student[] = [
  {
    id: 'STU-1042',
    name: 'Rohit Menon',
    avatar: 'RM',
    phone: '+91 98450 12xxx',
    email: 'rohit.menon@example.com',
    course: 'Numerology Foundations',
    progress: 12,
    paymentStatus: 'Paid',
    lastActive: 'Today',
    enrolledDate: '28 Oct 2026',
    notes: 'Very enthusiastic in live Q&A session.',
    dob: '12 Aug 1994',
    gender: 'Male',
    occupation: 'Senior UX Consultant',
    language: 'English',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    address: '18, 12th Main, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038',
    foundUs: 'Google Search · Numerology Workshop',
    coursesCount: 1,
    totalPaid: '₹14,999',
    accessUntil: 'Oct 2027',
  },
  {
    id: 'STU-1041',
    name: 'Shalini Iyer',
    avatar: 'SI',
    phone: '+91 99001 45xxx',
    email: 'shalini.iyer@example.com',
    course: 'Numerology Foundations',
    progress: 8,
    paymentStatus: 'Paid',
    lastActive: 'Today',
    enrolledDate: '28 Oct 2026',
    notes: 'Completed onboarding module successfully.',
  },
  {
    id: 'STU-1037',
    name: 'Priya Sharma',
    avatar: 'PS',
    phone: '+91 98861 30xxx',
    email: 'priya.sharma@example.com',
    course: 'Numerology Foundations',
    additionalCoursesCount: 1,
    progress: 64,
    paymentStatus: 'Paid',
    lastActive: 'Yesterday',
    enrolledDate: '19 Oct 2026',
    notes: 'Requested certificate information for Masterclass.',
    dob: '14 Mar 1992',
    gender: 'Female',
    occupation: 'Interior designer',
    language: 'English',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    address: '42, 5th Cross, Indiranagar, Bengaluru, Karnataka 560038',
    foundUs: 'Instagram · free Life Path calculator',
    coursesCount: 2,
    totalPaid: '₹42,497',
    accessUntil: 'Oct 2027',
  },
  {
    id: 'STU-1029',
    name: 'Ananya Rao',
    avatar: 'AR',
    phone: '+91 97411 33491',
    email: 'ananya.rao@example.com',
    course: 'Numerology Foundations',
    additionalCoursesCount: 1,
    progress: 92,
    paymentStatus: 'Paid',
    lastActive: 'Yesterday',
    enrolledDate: '14 Sep 2026',
    notes: 'High performer. Submitted 5-star review.',
    dob: '18 Nov 1994',
    gender: 'Female',
    occupation: 'Architect & Numerology Enthusiast',
    language: 'English, Kannada',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    address: '14/2, MG Road, Bengaluru, Karnataka 560001',
    foundUs: 'Instagram · free Life Path calculator',
    coursesCount: 2,
    totalPaid: '₹34,998',
    accessUntil: 'Sep 2027',
  },
  {
    id: 'STU-1024',
    name: 'Kavya Shetty',
    avatar: 'KS',
    phone: '+91 90080 77xxx',
    email: 'kavya.shetty@example.com',
    course: 'Numerology Foundations',
    progress: 34,
    paymentStatus: 'Paid',
    lastActive: '18 days ago',
    enrolledDate: '02 Sep 2026',
    notes: 'Inactive. Reminded on WhatsApp.',
  },
  {
    id: 'STU-1022',
    name: 'Arjun Nair',
    avatar: 'AN',
    phone: '+91 98860 21xxx',
    email: 'arjun.nair@example.com',
    course: 'Numerology Foundations',
    progress: 41,
    paymentStatus: 'Pending',
    lastActive: '16 days ago',
    enrolledDate: '28 Aug 2026',
    notes: 'Second installment pending ₹7,999.',
  },
  {
    id: 'STU-1019',
    name: 'Meera Joshi',
    avatar: 'MJ',
    phone: '+91 99160 54xxx',
    email: 'meera.joshi@example.com',
    course: 'Advanced Chart Reading & Remedies',
    progress: 22,
    paymentStatus: 'Pending',
    lastActive: '15 days ago',
    enrolledDate: '24 Aug 2026',
    notes: 'Awaiting UPI confirmation.',
  },
  {
    id: 'STU-1016',
    name: 'Sanjay Kulkarni',
    avatar: 'SK',
    phone: '+91 96320 88xxx',
    email: 'sanjay.kulkarni@example.com',
    course: 'Numerology Foundations',
    additionalCoursesCount: 1,
    progress: 55,
    paymentStatus: 'Paid',
    lastActive: '14 days ago',
    enrolledDate: '20 Aug 2026',
    notes: 'Completed 6 out of 10 modules.',
  },
  {
    id: 'STU-1011',
    name: 'Meghana Gowda',
    avatar: 'MG',
    phone: '+91 99459 10xxx',
    email: 'meghana.gowda@example.com',
    course: 'Numerology Foundations',
    progress: 100,
    paymentStatus: 'Paid',
    lastActive: '3 days ago',
    enrolledDate: '11 Aug 2026',
    notes: 'Graduated! Issued verified digital badge.',
  },
  {
    id: 'STU-1004',
    name: 'Rahul Mehta',
    avatar: 'RM',
    phone: '+91 98201 66xxx',
    email: 'rahul.mehta@example.com',
    course: 'Advanced Chart Reading & Remedies',
    progress: 76,
    paymentStatus: 'Refunded',
    lastActive: '2 days ago',
    enrolledDate: '30 Jul 2026',
    notes: 'Requested refund due to schedule conflict.',
  },
];

export const Students: React.FC = () => {
  const navigate = useNavigate();

  // State
  const [students, setStudents] = useState<Student[]>(INITIAL_STUDENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('All courses');
  const [selectedPayment, setSelectedPayment] = useState('Any status');
  const [selectedActive, setSelectedActive] = useState('Any time');
  const [sortBy, setSortBy] = useState('Newest enrolled');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals & Drawers state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeStudent, setActiveStudent] = useState<Student | null>(null);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
  const [actionMenuStudentId, setActionMenuStudentId] = useState<string | null>(null);
  const [deleteConfirmStudent, setDeleteConfirmStudent] = useState<Student | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' } | null>(null);

  // Form state for Add / Edit
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    course: 'Numerology Foundations',
    progress: 0,
    paymentStatus: 'Paid' as 'Paid' | 'Pending' | 'Refunded',
    notes: '',
  });

  const showToast = (message: string, type: 'success' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Filtered & Sorted Students
  const filteredStudents = useMemo(() => {
    return students
      .filter((s) => {
        // Search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matches =
            s.name.toLowerCase().includes(q) ||
            s.phone.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q);
          if (!matches) return false;
        }

        // Course filter
        if (selectedCourse !== 'All courses') {
          if (s.course !== selectedCourse) return false;
        }

        // Payment status filter
        if (selectedPayment !== 'Any status') {
          if (s.paymentStatus !== selectedPayment) return false;
        }

        // Last active filter
        if (selectedActive !== 'Any time') {
          if (selectedActive === 'Today' && s.lastActive !== 'Today') return false;
          if (selectedActive === 'Yesterday' && s.lastActive !== 'Yesterday') return false;
          if (selectedActive === '14+ days ago' && !s.lastActive.includes('days ago')) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'Progress: High to Low') return b.progress - a.progress;
        if (sortBy === 'Progress: Low to High') return a.progress - b.progress;
        if (sortBy === 'Name A-Z') return a.name.localeCompare(b.name);
        return 0; // Default: list order
      });
  }, [students, searchQuery, selectedCourse, selectedPayment, selectedActive, sortBy]);

  // Bulk Selection Handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredStudents.map((s) => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // CREATE: Open Add Modal
  const handleOpenAdd = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      course: 'Numerology Foundations',
      progress: 0,
      paymentStatus: 'Paid',
      notes: '',
    });
    setIsAddModalOpen(true);
  };

  // CREATE: Save New Student
  const handleSaveNewStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    const nextNumber = 1043 + students.length;
    const newStudent: Student = {
      id: `STU-${nextNumber}`,
      name: formData.name.trim(),
      avatar: formData.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2),
      phone: formData.phone.trim() || '+91 98000 00000',
      email: formData.email.trim() || 'student@example.com',
      course: formData.course,
      progress: Number(formData.progress) || 0,
      paymentStatus: formData.paymentStatus,
      lastActive: 'Today',
      enrolledDate: 'Today',
      notes: formData.notes,
    };

    setStudents([newStudent, ...students]);
    setIsAddModalOpen(false);
    showToast(`Added ${newStudent.name} successfully!`);
  };

  // UPDATE: Navigate directly to Edit Student Page
  const handleOpenEdit = (student: Student) => {
    setActionMenuStudentId(null);
    setIsDetailDrawerOpen(false);
    navigate(`/students/${student.id}/edit`);
  };

  // DELETE: Confirm and Remove Student
  const handleDeleteStudent = (student: Student) => {
    setStudents((prev) => prev.filter((s) => s.id !== student.id));
    setSelectedIds((prev) => prev.filter((id) => id !== student.id));
    setDeleteConfirmStudent(null);
    setIsDetailDrawerOpen(false);
    setActionMenuStudentId(null);
    showToast(`Deleted ${student.name} from directory.`);
  };

  // Export CSV (Requires selected students)
  const handleExportCSV = () => {
    if (selectedIds.length === 0) {
      showToast('Please select the students you want to export using the checkboxes.', 'warning');
      return;
    }

    const studentsToExport = students.filter((s) => selectedIds.includes(s.id));
    if (studentsToExport.length === 0) {
      showToast('No students selected to export.', 'warning');
      return;
    }

    const headers = [
      'ID',
      'Name',
      'Phone',
      'Email',
      'Course',
      'Progress',
      'Payment Status',
      'Last Active',
      'Enrolled Date',
    ];
    const rows = studentsToExport.map((s) => [
      s.id,
      s.name,
      s.phone,
      s.email,
      s.course,
      `${s.progress}%`,
      s.paymentStatus,
      s.lastActive,
      s.enrolledDate,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((x) => `"${x}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `divine_students_${studentsToExport.length}_selected.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${studentsToExport.length} selected student(s) to CSV!`);
  };

  // Open Student Detail Drawer
  const handleOpenDetail = (student: Student) => {
    setActiveStudent(student);
    setActionMenuStudentId(null);
    setIsDetailDrawerOpen(true);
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
        {/* Floating Header */}
        <AdminHeader title="Students" />

        {/* Students Main Content */}
        <main className="space-y-[clamp(1.25rem,1rem_+_0.8vw,1.625rem)] pb-8 min-w-0 w-full">
          {/* Row 1: Header Banner with Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-1 min-w-0">
            <div className="min-w-0">
              <h2 className="font-serif text-[clamp(1.3rem,1.1rem_+_0.8vw,1.875rem)] text-[#f7d2a0] font-normal tracking-wide truncate">
                Students
              </h2>
              <p className="text-[clamp(0.813rem,0.75rem_+_0.2vw,0.938rem)] text-[#b9addb] mt-0.5">
                Everyone enrolled in your courses, with their progress and payments.
              </p>
            </div>

            {/* Action Buttons: Export CSV & Add Student */}
            <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={handleExportCSV}
                className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full border text-[12.5px] sm:text-[13.5px] font-medium flex items-center gap-2 transition-all ${
                  selectedIds.length > 0
                    ? 'border-[#fdd9a3] text-[#fdd9a3] hover:bg-[#fdd9a3]/10 cursor-pointer shadow-[0_0_12px_rgba(253,217,163,0.15)] active:scale-[0.98]'
                    : 'border-white/15 text-[#b9addb]/45 bg-white/[0.02] hover:border-white/25 cursor-not-allowed opacity-60'
                }`}
                title={
                  selectedIds.length > 0
                    ? `Export ${selectedIds.length} selected student(s) as CSV`
                    : 'Select students using checkboxes to export'
                }
              >
                <Download
                  className={`w-4 h-4 ${
                    selectedIds.length > 0 ? 'text-[#fdd9a3]' : 'text-[#b9addb]/40'
                  }`}
                />
                <span>Export CSV</span>
                {selectedIds.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#fdd9a3] text-[#3a2468] text-[11px] font-bold leading-none">
                    {selectedIds.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleOpenAdd}
                className="px-4 sm:px-5 py-1.5 sm:py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffd8a2] active:scale-[0.98] text-[#3a2468] text-[12.5px] sm:text-[13.5px] font-bold flex items-center gap-2 shadow-[0_2px_12px_rgba(253,217,163,0.35)] transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Add student</span>
              </button>
            </div>
          </div>

          {/* Row 2: 4 Top Metric Cards from HTML */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[clamp(0.75rem,0.5rem_+_0.6vw,1rem)] min-w-0">
            {/* Card 1: TOTAL STUDENTS */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 flex items-center gap-3.5 hover:border-white/[0.22] transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)] min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#fdd9a3]/15 border border-[#fdd9a3] flex items-center justify-center text-[#fdd9a3] shrink-0">
                <IconActiveStudents size={22} />
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider truncate">
                  TOTAL STUDENTS
                </p>
                <p className="font-serif text-[clamp(1.4rem,1.2rem_+_0.5vw,1.75rem)] text-[#f7d2a0] leading-tight font-normal truncate">
                  {students.length}
                </p>
                <p className="text-[12px] text-[#3fd07a] flex items-center gap-1 truncate">
                  <IconTrendingUp size={13} className="shrink-0" />
                  +63 this month
                </p>
              </div>
            </div>

            {/* Card 2: ACTIVE THIS WEEK */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 flex items-center gap-3.5 hover:border-white/[0.22] transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)] min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#3fd07a]/15 border border-[#3fd07a] flex items-center justify-center text-[#3fd07a] shrink-0">
                <IconTrendingUp size={22} />
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider truncate">
                  ACTIVE THIS WEEK
                </p>
                <p className="font-serif text-[clamp(1.4rem,1.2rem_+_0.5vw,1.75rem)] text-[#f7d2a0] leading-tight font-normal truncate">
                  268
                </p>
                <p className="text-[12px] text-[#b9addb] truncate">
                  43% of all students
                </p>
              </div>
            </div>

            {/* Card 3: INACTIVE 14+ DAYS */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 flex items-center gap-3.5 hover:border-white/[0.22] transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)] min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#ffb347]/15 border border-[#ffb347] flex items-center justify-center text-[#ffb347] shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider truncate">
                  INACTIVE 14+ DAYS
                </p>
                <p className="font-serif text-[clamp(1.4rem,1.2rem_+_0.5vw,1.75rem)] text-[#f7d2a0] leading-tight font-normal truncate">
                  37
                </p>
                <p className="text-[12px] text-[#ffb347] truncate">
                  may need a nudge
                </p>
              </div>
            </div>

            {/* Card 4: PAYMENT PENDING */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 flex items-center gap-3.5 hover:border-white/[0.22] transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)] min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#ff5a5a]/15 border border-[#ff5a5a] flex items-center justify-center text-[#ff5a5a] shrink-0">
                <IconRevenue size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider truncate">
                  PAYMENT PENDING
                </p>
                <p className="font-serif text-[clamp(1.4rem,1.2rem_+_0.5vw,1.75rem)] text-[#f7d2a0] leading-tight font-normal truncate">
                  {students.filter((s) => s.paymentStatus === 'Pending').length}
                </p>
                <p className="text-[12px] text-[#ff8a8a] truncate">
                  ₹22,997 outstanding
                </p>
              </div>
            </div>
          </div>

          {/* Row 3: Filter & Search Controls Card (Grid 1 from HTML) */}
          <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-[clamp(0.875rem,0.75rem_+_0.4vw,1.25rem)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] min-w-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_auto] gap-3 items-end min-w-0">
              {/* 1. Search */}
              <div className="min-w-0">
                <label className="text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider block mb-1">
                  Search
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#b9addb] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Name, phone or student ID"
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] placeholder-[#b9addb]/60 focus:outline-none focus:border-[#fdd9a3] transition-all"
                  />
                </div>
              </div>

              {/* 2. Course Filter */}
              <div className="min-w-0">
                <label className="text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider block mb-1">
                  Course
                </label>
                <div className="relative">
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    className="w-full h-10 px-3 pr-8 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] appearance-none cursor-pointer truncate"
                  >
                    <option value="All courses" className="bg-[#221c55]">All courses</option>
                    <option value="Numerology Foundations" className="bg-[#221c55]">Numerology Foundations</option>
                    <option value="Advanced Chart Reading & Remedies" className="bg-[#221c55]">Advanced Chart Reading & Remedies</option>
                    <option value="Manifestation" className="bg-[#221c55]">Manifestation</option>
                    <option value="Name Correction Masterclass" className="bg-[#221c55]">Name Correction Masterclass</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 3. Payment Filter */}
              <div className="min-w-0">
                <label className="text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider block mb-1">
                  Payment
                </label>
                <div className="relative">
                  <select
                    value={selectedPayment}
                    onChange={(e) => setSelectedPayment(e.target.value)}
                    className="w-full h-10 px-3 pr-8 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] appearance-none cursor-pointer truncate"
                  >
                    <option value="Any status" className="bg-[#221c55]">Any status</option>
                    <option value="Paid" className="bg-[#221c55]">Paid</option>
                    <option value="Pending" className="bg-[#221c55]">Pending</option>
                    <option value="Refunded" className="bg-[#221c55]">Refunded</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 4. Last Active Filter */}
              <div className="min-w-0">
                <label className="text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider block mb-1">
                  Last active
                </label>
                <div className="relative">
                  <select
                    value={selectedActive}
                    onChange={(e) => setSelectedActive(e.target.value)}
                    className="w-full h-10 px-3 pr-8 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] appearance-none cursor-pointer truncate"
                  >
                    <option value="Any time" className="bg-[#221c55]">Any time</option>
                    <option value="Today" className="bg-[#221c55]">Today</option>
                    <option value="Yesterday" className="bg-[#221c55]">Yesterday</option>
                    <option value="14+ days ago" className="bg-[#221c55]">14+ days ago</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 5. Sort Filter */}
              <div className="min-w-0">
                <label className="text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider block mb-1">
                  Sort by
                </label>
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full h-10 px-3 pr-8 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] appearance-none cursor-pointer truncate"
                  >
                    <option value="Newest enrolled" className="bg-[#221c55]">Newest enrolled</option>
                    <option value="Progress: High to Low" className="bg-[#221c55]">Progress: High to Low</option>
                    <option value="Progress: Low to High" className="bg-[#221c55]">Progress: Low to High</option>
                    <option value="Name A-Z" className="bg-[#221c55]">Name A-Z</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* 6. Clear Filters Button */}
              <div className="flex items-center h-10">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCourse('All courses');
                    setSelectedPayment('Any status');
                    setSelectedActive('Any time');
                    setSortBy('Newest enrolled');
                  }}
                  className="text-[13px] text-[#fdd9a3] hover:underline whitespace-nowrap cursor-pointer transition-colors"
                >
                  Clear filters
                </button>
              </div>
            </div>
          </div>

          {/* Row 4: Student Directory Table */}
          <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden min-w-0">
            <div className="overflow-x-auto w-full scrollbar-thin scrollbar-thumb-white/10">
              <table className="w-full text-left text-[13.5px] min-w-[900px]">
                <thead>
                  <tr className="border-b border-white/[0.14] text-[#b9addb] text-[11px] uppercase tracking-wider bg-white/[0.02]">
                    <th className="py-3.5 pl-4 pr-2 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={
                          filteredStudents.length > 0 &&
                          selectedIds.length === filteredStudents.length
                        }
                        onChange={handleSelectAll}
                        className="rounded border-white/20 text-[#fdd9a3] focus:ring-0 focus:ring-offset-0 cursor-pointer"
                        title={
                          selectedIds.length === filteredStudents.length
                            ? 'Deselect all students'
                            : 'Select all students'
                        }
                      />
                    </th>
                    <th className="py-3.5 px-3 font-bold">
                      <div className="flex items-center gap-2">
                        <span>STUDENT</span>
                        {selectedIds.length > 0 && (
                          <span className="text-[10px] font-semibold text-[#fdd9a3] bg-[#fdd9a3]/15 border border-[#fdd9a3]/30 px-2 py-0.5 rounded-full normal-case tracking-normal">
                            {selectedIds.length} selected
                          </span>
                        )}
                      </div>
                    </th>
                    <th className="py-3.5 px-3 font-bold">COURSE</th>
                    <th className="py-3.5 px-3 font-bold">PROGRESS</th>
                    <th className="py-3.5 px-3 font-bold">PAYMENT</th>
                    <th className="py-3.5 px-3 font-bold">LAST ACTIVE</th>
                    <th className="py-3.5 px-3 font-bold">ENROLLED</th>
                    <th className="py-3.5 pr-4 pl-2 text-right font-bold">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-[#b9addb]">
                        No students match the current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((student) => {
                      const isSelected = selectedIds.includes(student.id);
                      return (
                        <tr
                          key={student.id}
                          className={`hover:bg-white/[0.04] transition-colors group cursor-pointer ${
                            isSelected ? 'bg-white/[0.03]' : ''
                          }`}
                          onClick={() => handleOpenDetail(student)}
                        >
                          {/* Checkbox */}
                          <td
                            className="py-3.5 pl-4 pr-2 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleSelectOne(student.id)}
                              className="rounded border-white/20 text-[#fdd9a3] focus:ring-0 focus:ring-offset-0 cursor-pointer"
                            />
                          </td>

                          {/* Student: Avatar, Name, ID, Phone */}
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#fdd9a3]/15 border border-[#fdd9a3]/40 text-[#fdd9a3] flex items-center justify-center font-bold text-[11px] shrink-0">
                                {student.avatar}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-[#f3eefb] truncate leading-tight group-hover:text-[#fdd9a3] transition-colors">
                                  {student.name}
                                </p>
                                <p className="text-[11.5px] text-[#b9addb] truncate mt-0.5">
                                  <span>{student.id}</span>
                                  <span className="mx-1.5 opacity-60">·</span>
                                  <span>{student.phone}</span>
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Course */}
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[#f3eefb] truncate max-w-[200px]">
                                {student.course}
                              </span>
                              {student.additionalCoursesCount && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/10 text-[#fdd9a3] font-bold">
                                  +{student.additionalCoursesCount} more
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Progress */}
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-16 sm:w-20 h-1.5 rounded-full bg-white/10 overflow-hidden shrink-0">
                                <div
                                  className={`h-full ${
                                    student.progress === 100
                                      ? 'bg-[#3fd07a]'
                                      : 'bg-[#fdd9a3]'
                                  }`}
                                  style={{ width: `${student.progress}%` }}
                                />
                              </div>
                              <span
                                className={`text-[12px] font-medium ${
                                  student.progress === 100
                                    ? 'text-[#3fd07a] font-bold'
                                    : 'text-[#b9addb]'
                                }`}
                              >
                                {student.progress}%
                              </span>
                            </div>
                          </td>

                          {/* Payment */}
                          <td className="py-3.5 px-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border inline-block ${
                                student.paymentStatus === 'Paid'
                                  ? 'bg-[#3fd07a]/15 text-[#3fd07a] border-[#3fd07a]/30'
                                  : student.paymentStatus === 'Pending'
                                  ? 'bg-[#ff5a5a]/15 text-[#ff8a8a] border-[#ff8a8a]/30'
                                  : 'bg-white/10 text-[#b9addb] border-white/15'
                              }`}
                            >
                              {student.paymentStatus}
                            </span>
                          </td>

                          {/* Last Active */}
                          <td className="py-3.5 px-3 text-[#b9addb] text-[13px] whitespace-nowrap">
                            {student.lastActive}
                          </td>

                          {/* Enrolled Date */}
                          <td className="py-3.5 px-3 text-[#b9addb] text-[13px] whitespace-nowrap">
                            {student.enrolledDate}
                          </td>

                          {/* Action Menu (3 Dots) */}
                          <td
                            className="py-3.5 pr-4 pl-2 text-right relative"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setActionMenuStudentId(
                                  actionMenuStudentId === student.id ? null : student.id
                                )
                              }
                              className="p-1.5 rounded-lg text-[#b9addb] hover:text-[#fdd9a3] hover:bg-white/10 transition-colors cursor-pointer"
                              title="Actions"
                            >
                              <MoreHorizontal className="w-5 h-5" />
                            </button>

                            {/* Dropdown Menu */}
                            {actionMenuStudentId === student.id && (
                              <div
                                className="absolute right-4 mt-1 w-44 bg-[#221448] border border-[#fdd9a3]/25 rounded-xl shadow-2xl p-1 z-50 text-[12.5px] text-left animate-in fade-in zoom-in-95"
                                onMouseLeave={() => setActionMenuStudentId(null)}
                              >
                                <button
                                  type="button"
                                  onClick={() => navigate(`/students/${student.id}`)}
                                  className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[#fdd9a3] hover:bg-white/10 transition-colors cursor-pointer font-medium"
                                >
                                  View full profile
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetail(student)}
                                  className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[#f3eefb] hover:bg-white/10 transition-colors cursor-pointer"
                                >
                                  Quick drawer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(student)}
                                  className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[#f3eefb] hover:bg-white/10 transition-colors cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-[#fdd9a3]" />
                                  Edit student
                                </button>
                                <a
                                  href={`https://wa.me/${student.phone.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-[#3fd07a] hover:bg-white/10 transition-colors"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                  WhatsApp message
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionMenuStudentId(null);
                                    setDeleteConfirmStudent(student);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                                  Delete student
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Row */}
            <div className="p-4 border-t border-white/[0.12] flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#b9addb]">
              <p>Showing 1–{filteredStudents.length} of {students.length} students</p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled
                  className="w-8 h-8 rounded-lg border border-white/10 flex items-center justify-center opacity-40 cursor-not-allowed text-[#b9addb]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg bg-[#fdd9a3] text-[#3a2468] font-bold flex items-center justify-center text-[12.5px]"
                >
                  1
                </button>
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 text-[#f3eefb] flex items-center justify-center text-[12.5px] cursor-pointer"
                >
                  2
                </button>
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 text-[#f3eefb] flex items-center justify-center text-[12.5px] cursor-pointer"
                >
                  3
                </button>
                <span className="px-1 text-[#b9addb]">…</span>
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 text-[#f3eefb] flex items-center justify-center text-[12.5px] cursor-pointer"
                >
                  62
                </button>
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg border border-white/10 hover:bg-white/10 flex items-center justify-center text-[#fdd9a3] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ================= MODAL: ADD STUDENT (CREATE) ================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-[#221448] border border-[#fdd9a3]/30 rounded-2xl shadow-2xl p-6 relative">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-[#b9addb] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-xl text-[#f7d2a0] mb-1 font-normal">
              Add New Student
            </h3>
            <p className="text-[12.5px] text-[#b9addb] mb-5">
              Enter student details to enroll them into academy courses.
            </p>

            <form onSubmit={handleSaveNewStudent} className="space-y-4">
              <div>
                <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Ramesh Varma"
                  className="w-full h-10 px-3 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13.5px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98xxx xxxxx"
                    className="w-full h-10 px-3 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13.5px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="student@example.com"
                    className="w-full h-10 px-3 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13.5px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                    Course Enrollment
                  </label>
                  <select
                    value={formData.course}
                    onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#1d1238] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  >
                    <option value="Numerology Foundations">Numerology Foundations</option>
                    <option value="Advanced Chart Reading & Remedies">Advanced Chart Reading & Remedies</option>
                    <option value="Manifestation">Manifestation</option>
                    <option value="Name Correction Masterclass">Name Correction Masterclass</option>
                  </select>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                    Payment Status
                  </label>
                  <select
                    value={formData.paymentStatus}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        paymentStatus: e.target.value as 'Paid' | 'Pending' | 'Refunded',
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#1d1238] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                  Internal Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Consultation notes, student goals, etc."
                  className="w-full p-3 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-white/20 text-[#b9addb] hover:text-white text-[13px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[13px] hover:bg-[#ffd8a2] shadow-md transition-colors cursor-pointer"
                >
                  Save &amp; Enroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DRAWER: STUDENT DETAIL VIEW (READ) ================= */}
      {isDetailDrawerOpen && activeStudent && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-[#1e1540] border-l border-[#fdd9a3]/30 h-full p-6 flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div>
              {/* Top Bar */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
                <span className="text-xs font-mono text-[#fdd9a3] uppercase tracking-wider">
                  {activeStudent.id}
                </span>
                <button
                  type="button"
                  onClick={() => setIsDetailDrawerOpen(false)}
                  className="p-1 rounded-lg text-[#b9addb] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Student Header */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-full bg-[#fdd9a3]/20 border border-[#fdd9a3] text-[#fdd9a3] flex items-center justify-center font-bold text-lg">
                  {activeStudent.avatar}
                </div>
                <div>
                  <h3 className="font-serif text-xl text-[#f7d2a0] leading-tight">
                    {activeStudent.name}
                  </h3>
                  <span
                    className={`mt-1 inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      activeStudent.paymentStatus === 'Paid'
                        ? 'bg-[#3fd07a]/15 text-[#3fd07a] border-[#3fd07a]/30'
                        : activeStudent.paymentStatus === 'Pending'
                        ? 'bg-[#ff5a5a]/15 text-[#ff8a8a] border-[#ff8a8a]/30'
                        : 'bg-white/10 text-[#b9addb] border-white/15'
                    }`}
                  >
                    {activeStudent.paymentStatus}
                  </span>
                </div>
              </div>

              {/* Quick Contact Actions */}
              <div className="grid grid-cols-3 gap-2 mb-6">
                <a
                  href={`https://wa.me/${activeStudent.phone.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:border-[#3fd07a] flex flex-col items-center text-center transition-all group"
                >
                  <Phone className="w-4 h-4 text-[#3fd07a] mb-1 group-hover:scale-110 transition-transform" />
                  <span className="text-[11.5px] text-[#f3eefb]">WhatsApp</span>
                </a>
                <a
                  href={`tel:${activeStudent.phone}`}
                  className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:border-[#fdd9a3] flex flex-col items-center text-center transition-all group"
                >
                  <Phone className="w-4 h-4 text-[#fdd9a3] mb-1 group-hover:scale-110 transition-transform" />
                  <span className="text-[11.5px] text-[#f3eefb]">Call</span>
                </a>
                <a
                  href={`mailto:${activeStudent.email}`}
                  className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:border-[#7fb3ff] flex flex-col items-center text-center transition-all group"
                >
                  <Mail className="w-4 h-4 text-[#7fb3ff] mb-1 group-hover:scale-110 transition-transform" />
                  <span className="text-[11.5px] text-[#f3eefb]">Email</span>
                </a>
              </div>

              {/* Student Info Details */}
              <div className="space-y-4 text-[13px]">
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[#b9addb]">Phone</span>
                    <span className="text-[#f3eefb] font-medium">{activeStudent.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#b9addb]">Email</span>
                    <span className="text-[#f3eefb] font-medium truncate max-w-[200px]">
                      {activeStudent.email}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#b9addb]">Enrolled</span>
                    <span className="text-[#f3eefb] font-medium">{activeStudent.enrolledDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#b9addb]">Last active</span>
                    <span className="text-[#f3eefb] font-medium">{activeStudent.lastActive}</span>
                  </div>
                </div>

                {/* Course & Progress */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                  <p className="text-[11px] font-bold text-[#b9addb] uppercase tracking-wider mb-2">
                    Enrolled Courses
                  </p>
                  <p className="font-semibold text-[#f3eefb] mb-1">{activeStudent.course}</p>
                  <div className="flex items-center justify-between text-xs text-[#b9addb] mb-1.5">
                    <span>Course Progress</span>
                    <span className="text-[#fdd9a3] font-bold">{activeStudent.progress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full ${
                        activeStudent.progress === 100 ? 'bg-[#3fd07a]' : 'bg-[#fdd9a3]'
                      }`}
                      style={{ width: `${activeStudent.progress}%` }}
                    />
                  </div>
                </div>

                {/* Notes */}
                {activeStudent.notes && (
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <p className="text-[11px] font-bold text-[#b9addb] uppercase tracking-wider mb-1">
                      Internal Notes
                    </p>
                    <p className="text-[#b9addb] italic text-[12.5px]">{activeStudent.notes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsDetailDrawerOpen(false);
                  navigate(`/students/${activeStudent.id}`);
                }}
                className="flex-1 py-2 rounded-full bg-[#fdd9a3] text-[#3a2468] text-[13px] font-bold hover:bg-[#ffd8a2] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md"
              >
                <span>Full Profile Page</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenEdit(activeStudent)}
                className="py-2 px-3.5 rounded-full border border-[#fdd9a3] text-[#fdd9a3] text-[13px] font-medium hover:bg-[#fdd9a3]/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmStudent(activeStudent)}
                className="py-2 px-3 rounded-full border border-rose-500/40 text-rose-300 hover:bg-rose-500/20 text-[13px] transition-colors cursor-pointer"
                title="Delete Student"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE CONFIRMATION (DELETE) ================= */}
      {deleteConfirmStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-[#221448] border border-rose-500/40 rounded-2xl shadow-2xl p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 mx-auto flex items-center justify-center mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-serif text-white font-normal mb-1">
              Delete Student?
            </h3>
            <p className="text-[13px] text-[#b9addb] mb-5">
              Are you sure you want to remove{' '}
              <strong className="text-white">{deleteConfirmStudent.name}</strong> from the
              directory? This will erase their enrollment records.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmStudent(null)}
                className="px-4 py-2 rounded-full border border-white/20 text-[#b9addb] hover:text-white text-[13px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteStudent(deleteConfirmStudent)}
                className="px-5 py-2 rounded-full bg-rose-500 hover:bg-rose-600 text-white font-bold text-[13px] transition-colors cursor-pointer shadow-lg"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TOAST NOTIFICATION ================= */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-full font-bold text-[13px] shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 ${
            toast.type === 'warning'
              ? 'bg-[#ffb347] text-[#221448]'
              : 'bg-[#fdd9a3] text-[#3a2468]'
          }`}
        >
          {toast.type === 'warning' ? (
            <AlertCircle className="w-4 h-4 stroke-[2.5]" />
          ) : (
            <Check className="w-4 h-4 stroke-[3]" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
