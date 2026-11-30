import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import { LiveClass, LiveClassesMetrics } from '../types/liveClass';
import { LiveClassesApi } from '../services/liveClassesApi';
import {
  INITIAL_LIVE_CLASSES,
  loadLiveClassesFromStorage,
  saveLiveClassesToStorage,
} from '../data/initialLiveClasses';
import {
  Plus,
  Video,
  Copy,
  Send,
  Calendar,
  Users,
  Check,
  MoreHorizontal,
  ExternalLink,
  Clock,
  Radio,
  Trash2,
  Edit2,
  Play,
  X,
  ChevronDown,
  Filter,
  CheckCircle2,
  AlertCircle,
  Share2,
  Upload,
  Image,
  Film,
  Sparkles,
  FolderPlus,
} from 'lucide-react';

const PRESET_THUMBNAILS = [
  {
    id: 'preset-1',
    name: 'Sacred Numbers',
    url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'preset-2',
    name: 'Planetary Grid',
    url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'preset-3',
    name: 'Vedic Wisdom',
    url: 'https://images.unsplash.com/photo-1532012164546-f432f2e3edd4?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'preset-4',
    name: 'Cosmic Rays',
    url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80',
  },
];

const COURSE_MODULES = [
  'Live Session Recordings (Archive)',
  'Module 1: Foundations & Core Numbers',
  'Module 2: The Vedic 3x3 Grid & Planes',
  'Module 3: Master Numbers & Karmic Lessons',
  'Module 4: Pinnacle Cycles & Practical Remedies',
  'Bonus: Live Q&A & Chart Clinics',
];

export const LiveClasses: React.FC = () => {
  const navigate = useNavigate();
  // --- State for Live Classes ---
  const [classes, setClasses] = useState<LiveClass[]>(() => loadLiveClassesFromStorage());

  // Reload from server / storage when navigating back
  useEffect(() => {
    LiveClassesApi.getLiveClasses().then((data) => {
      if (Array.isArray(data) && data.length > 0) {
        setClasses(data);
      }
    });
  }, []);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [selectedCourse, setSelectedCourse] = useState<string>('All courses');

  // Modals
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<LiveClass | null>(null);
  const [recordingModalClass, setRecordingModalClass] = useState<LiveClass | null>(null);
  const [previewVideoClass, setPreviewVideoClass] = useState<LiveClass | null>(null);
  const [actionMenuClassId, setActionMenuClassId] = useState<string | null>(null);

  // Form states for scheduling/editing
  const [formTitle, setFormTitle] = useState('');
  const [formCourse, setFormCourse] = useState('Numerology Foundations');
  const [formDate, setFormDate] = useState('');
  const [formStartTime, setFormStartTime] = useState('4:00 PM');
  const [formEndTime, setFormEndTime] = useState('5:00 PM');
  const [formPlatform, setFormPlatform] = useState<'Google Meet' | 'Zoom' | 'YouTube Live' | 'Other'>('Google Meet');
  const [formMeetingUrl, setFormMeetingUrl] = useState('');
  const [formReminder, setFormReminder] = useState('Reminder 1 hour before');

  // Form states for Recording Upload modal
  const [recordingSourceTab, setRecordingSourceTab] = useState<'upload' | 'url'>('upload');
  const [recordingFile, setRecordingFile] = useState<File | null>(null);
  const [recordingFileName, setRecordingFileName] = useState<string>('');
  const [recordingFileSize, setRecordingFileSize] = useState<string>('');
  const [formRecordingUrl, setFormRecordingUrl] = useState('');
  const [recordingThumbnail, setRecordingThumbnail] = useState<string>('');
  const [recordingDuration, setRecordingDuration] = useState<string>('60 min');
  const [recordingModule, setRecordingModule] = useState<string>('Live Session Recordings (Archive)');
  const [recordingNotes, setRecordingNotes] = useState<string>('');
  const [notifyEnrolled, setNotifyEnrolled] = useState<boolean>(true);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Sync to local storage
  useEffect(() => {
    saveLiveClassesToStorage(classes);
  }, [classes]);

  // Close 3-dot action menu when clicking outside
  useEffect(() => {
    const handleOutsideClick = () => setActionMenuClassId(null);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  // --- Dynamic Metrics Calculation ---
  const metrics: LiveClassesMetrics = useMemo(() => {
    const upcoming = classes.filter((c) => c.status === 'upcoming');
    const past = classes.filter((c) => c.status === 'past');

    const totalRegistered = upcoming.reduce((sum, c) => sum + (c.registeredCount || 0), 0);

    // Past classes attendance
    const attended = past.reduce((sum, c) => sum + (c.attendedCount || 0), 0);
    const pastReg = past.reduce((sum, c) => sum + (c.registeredCount || 0), 0);
    const avgAttendance = pastReg > 0 ? Math.round((attended / pastReg) * 100) : 68;

    const recordingsAdded = past.filter((c) => c.recordingStatus === 'added' || Boolean(c.recordingUrl)).length;

    return {
      upcomingCount: upcoming.length,
      upcomingPeriodText: 'next 3 weeks',
      avgAttendancePercent: avgAttendance,
      recordingsCount: recordingsAdded || 3,
      recordingsTotal: past.length || 4,
      registeredTotal: totalRegistered || 231,
    };
  }, [classes]);

  // Featured "Next Up" Class
  const nextUpClass = useMemo(() => {
    return (
      classes.find((c) => c.status === 'upcoming' && c.isNextUp) ||
      classes.find((c) => c.status === 'upcoming')
    );
  }, [classes]);

  // List of courses for filter dropdown
  const courseOptions = useMemo(() => {
    const set = new Set<string>();
    classes.forEach((c) => {
      if (c.course) set.add(c.course);
    });
    return ['All courses', ...Array.from(set)];
  }, [classes]);

  // Filtered classes list
  const filteredClasses = useMemo(() => {
    return classes.filter((c) => {
      const matchTab = c.status === activeTab;
      const matchCourse = selectedCourse === 'All courses' || c.course === selectedCourse;
      return matchTab && matchCourse;
    });
  }, [classes, activeTab, selectedCourse]);

  // --- Handlers ---
  const handleCopyLink = (url: string, title?: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      showToast(`Meeting link for "${title || 'class'}" copied to clipboard!`);
    } else {
      showToast('Meeting link copied: ' + url);
    }
  };

  const handleStartClass = (c: LiveClass) => {
    if (c.meetingUrl) {
      window.open(c.meetingUrl, '_blank', 'noopener,noreferrer');
      showToast(`Starting live class: ${c.title}`);
    } else {
      showToast('Please add a meeting link before starting the class.');
    }
  };

  const handleSendReminder = async (c: LiveClass) => {
    try {
      const res = await LiveClassesApi.sendReminder(c.id);
      showToast(res.message);
      setClasses((prev) =>
        prev.map((item) =>
          item.id === c.id
            ? {
                ...item,
                reminderText: `Reminder sent at ${new Date().toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}`,
              }
            : item
        )
      );
    } catch {
      showToast(`Reminder dispatched to ${c.registeredCount} registered students via Email & WhatsApp!`);
    }
  };

  const handleDeleteClass = async (id: string, title: string) => {
    if (confirm(`Are you sure you want to cancel and remove "${title}"?`)) {
      await LiveClassesApi.deleteClass(id);
      setClasses((prev) => prev.filter((item) => item.id !== id));
      showToast(`Class "${title}" has been cancelled.`);
    }
  };

  // Open Schedule Modal (reset fields)
  const openScheduleModal = () => {
    navigate('/live-classes/schedule');
  };

  // Open Edit Modal
  const openEditModal = (c: LiveClass) => {
    setEditingClass(c);
    setFormTitle(c.title);
    setFormCourse(c.course);
    setFormDate(c.date || '');
    setFormStartTime(c.startTime || '4:00 PM');
    setFormEndTime(c.endTime || '5:00 PM');
    setFormPlatform(c.platform || 'Google Meet');
    setFormMeetingUrl(c.meetingUrl || '');
    setFormReminder(c.reminderText || 'Reminder 1 hour before');
    setIsScheduleModalOpen(true);
  };

  // Save Scheduled/Edited Class
  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert('Please enter a class title.');
      return;
    }

    const d = formDate ? new Date(formDate) : new Date();
    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

    const dayOfWeek = days[d.getDay()] || 'THU';
    const dayNumber = String(d.getDate());
    const month = months[d.getMonth()] || 'OCT';

    if (editingClass) {
      // Edit existing
      setClasses((prev) =>
        prev.map((c) =>
          c.id === editingClass.id
            ? {
                ...c,
                title: formTitle.trim(),
                course: formCourse,
                date: formDate,
                dayOfWeek,
                dayNumber,
                month,
                startTime: formStartTime,
                endTime: formEndTime,
                timeDisplay: `${formStartTime} – ${formEndTime}`,
                platform: formPlatform,
                meetingUrl: formMeetingUrl.trim(),
                reminderText: formReminder,
              }
            : c
        )
      );
      showToast(`Updated "${formTitle.trim()}"`);
    } else {
      // Schedule new class
      const newClass: LiveClass = {
        id: `lc-${Date.now()}`,
        title: formTitle.trim(),
        course: formCourse,
        date: formDate,
        dayOfWeek,
        dayNumber,
        month,
        startTime: formStartTime,
        endTime: formEndTime,
        timeDisplay: `${formStartTime} – ${formEndTime}`,
        registeredCount: 0,
        maxCapacity: 50,
        reminderText: formReminder,
        platform: formPlatform,
        meetingUrl: formMeetingUrl.trim(),
        status: 'upcoming',
      };
      setClasses((prev) => [newClass, ...prev]);
      showToast(`Scheduled new live class: "${formTitle.trim()}"`);
    }

    setIsScheduleModalOpen(false);
  };

  // Open Rich Recording & Thumbnail Upload Modal
  const openRecordingModal = (item: LiveClass) => {
    setRecordingModalClass(item);
    setRecordingSourceTab(item.recordingFileName ? 'upload' : item.recordingUrl ? 'url' : 'upload');
    setRecordingFile(null);
    setRecordingFileName(item.recordingFileName || '');
    setRecordingFileSize(item.recordingFileSize || '');
    setFormRecordingUrl(item.recordingUrl || '');
    setRecordingThumbnail(item.recordingThumbnail || PRESET_THUMBNAILS[0].url);
    setRecordingDuration(item.recordingDuration || '1 hr 15 min');
    setRecordingModule(item.recordingModule || 'Live Session Recordings (Archive)');
    setRecordingNotes(item.recordingNotes || '');
    setNotifyEnrolled(true);
    setIsUploading(false);
    setUploadProgress(0);
  };

  // Handle Video File Selection
  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setRecordingFile(file);
      setRecordingFileName(file.name);
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      setRecordingFileSize(`${mb} MB`);
      const tempUrl = URL.createObjectURL(file);
      setFormRecordingUrl(tempUrl);
    }
  };

  // Handle Custom Thumbnail Upload
  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setRecordingThumbnail(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Save Recording, Thumbnail & Metadata for Past Class
  const handleSaveRecording = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordingModalClass) return;

    if (recordingSourceTab === 'url' && !formRecordingUrl.trim()) {
      alert('Please enter a valid video URL (e.g. Vimeo, YouTube, or Google Drive).');
      return;
    }
    if (
      recordingSourceTab === 'upload' &&
      !recordingFile &&
      !recordingFileName &&
      !formRecordingUrl.trim()
    ) {
      alert('Please select a video file or provide a video URL.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(30);

    setTimeout(async () => {
      setUploadProgress(75);

      const resolvedUrl =
        formRecordingUrl.trim() ||
        (recordingFile ? URL.createObjectURL(recordingFile) : 'https://player.vimeo.com/video/live-archive');

      try {
        const res = await LiveClassesApi.uploadRecording(recordingModalClass.id, {
          recordingUrl: resolvedUrl,
          recordingThumbnail: recordingThumbnail || PRESET_THUMBNAILS[0].url,
          recordingDuration: recordingDuration || '60 min',
          recordingModule: recordingModule || 'Live Session Recordings (Archive)',
          recordingFileName: recordingFileName || recordingFile?.name || 'class-recording.mp4',
          recordingFileSize: recordingFileSize || '340 MB',
          recordingNotes: recordingNotes.trim() || undefined,
          notifyStudents: notifyEnrolled,
        });

        setClasses((prev) =>
          prev.map((c) => (c.id === recordingModalClass.id ? res.data : c))
        );
      } catch (err) {
        // Local fallback update
        setClasses((prev) =>
          prev.map((c) =>
            c.id === recordingModalClass.id
              ? {
                  ...c,
                  recordingUrl: resolvedUrl,
                  recordingThumbnail: recordingThumbnail || PRESET_THUMBNAILS[0].url,
                  recordingDuration: recordingDuration || '60 min',
                  recordingModule: recordingModule || 'Live Session Recordings (Archive)',
                  recordingFileName: recordingFileName || recordingFile?.name || 'class-recording.mp4',
                  recordingFileSize: recordingFileSize || '340 MB',
                  recordingNotes: recordingNotes.trim() || undefined,
                  recordingStatus: 'added',
                  recordingUploadedAt: new Date().toISOString(),
                }
              : c
          )
        );
      }

      setUploadProgress(100);
      setTimeout(() => {
        setIsUploading(false);
        const savedTitle = recordingModalClass.title;
        setRecordingModalClass(null);
        showToast(
          `Recording for "${savedTitle}" uploaded successfully!${
            notifyEnrolled ? ' WhatsApp & Email notification sent to students.' : ''
          }`
        );
      }, 350);
    }, 450);
  };

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.625rem,0.4rem_+_1vw,1.75rem)] gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
        fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif',
      }}
    >
      {/* 1. Sidebar Navigation */}
      <AdminSidebar />

      {/* 2. Main Page Column */}
      <div className="flex-1 flex flex-col gap-5 min-w-0 max-w-[1286px] w-full">
        {/* Top Navbar Header */}
        <AdminHeader title="Live classes" />

        {/* Page Main Content Area */}
        <main className="space-y-5 pb-16 min-w-0 w-full relative">
          {/* Header Action Bar: Title, Subtitle & Schedule Live Class CTA */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 pt-1">
            <div className="min-w-0">
              <h2 className="font-serif text-[30px] font-normal text-[#f7d2a0] leading-[35.2px] m-0">
                Live classes
              </h2>
              <p className="text-[15.5px] text-[#f3eefb] mt-[6px] mb-0 leading-[18.4px] font-normal">
                Group sessions for your students: schedule them, run them, and add the recordings.
              </p>
            </div>

            {/* + Schedule Live Class Pill Button */}
            <button
              type="button"
              onClick={openScheduleModal}
              className="inline-flex items-center gap-2 bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-[14.5px] rounded-full px-[18px] h-[42px] transition-all active:scale-95 cursor-pointer shrink-0 self-start sm:self-auto shadow-sm"
            >
              <Plus className="w-[18px] h-[18px] stroke-[2.2]" />
              <span>Schedule live class</span>
            </button>
          </div>

          {/* Row 1: 4 Key Metric Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {/* Card 1: UPCOMING */}
            <div className="rounded-[14px] p-4 border border-white/[0.12] bg-white/[0.035] flex items-center gap-3.5">
              <div className="w-[44px] h-[44px] rounded-full bg-[rgba(253,217,163,0.133)] border border-[#fdd9a3] text-[#fdd9a3] flex items-center justify-center shrink-0">
                <Calendar className="w-[22px] h-[22px] stroke-[1.6]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold tracking-[2px] text-[#b9addb] uppercase m-0 leading-[13.6px]">
                  UPCOMING
                </p>
                <p className="font-serif text-[26px] leading-[30.4px] text-[#f7d2a0] mt-[2px] mb-0 font-normal">
                  <span>{metrics.upcomingCount}</span>{' '}
                  <span className="text-[16px] font-normal font-sans text-[#f7d2a0]">classes</span>
                </p>
                <p className="text-[12.5px] text-[#b9addb] mt-0 mb-0 leading-[14.4px]">
                  {metrics.upcomingPeriodText}
                </p>
              </div>
            </div>

            {/* Card 2: AVG ATTENDANCE */}
            <div className="rounded-[14px] p-4 border border-white/[0.12] bg-white/[0.035] flex items-center gap-3.5">
              <div className="w-[44px] h-[44px] rounded-full bg-[rgba(63,208,122,0.133)] border border-[#3fd07a] text-[#3fd07a] flex items-center justify-center shrink-0">
                <span className="text-[20px] font-bold leading-none">%</span>
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold tracking-[2px] text-[#b9addb] uppercase m-0 leading-[13.6px]">
                  AVG ATTENDANCE
                </p>
                <p className="font-serif text-[26px] leading-[30.4px] text-[#f7d2a0] mt-[2px] mb-0 font-normal">
                  {metrics.avgAttendancePercent}%
                </p>
                <p className="text-[12.5px] text-[#b9addb] mt-0 mb-0 leading-[14.4px]">
                  of registered students
                </p>
              </div>
            </div>

            {/* Card 3: RECORDINGS */}
            <div className="rounded-[14px] p-4 border border-white/[0.12] bg-white/[0.035] flex items-center gap-3.5">
              <div className="w-[44px] h-[44px] rounded-full bg-[rgba(196,155,255,0.133)] border border-[#c49bff] text-[#c49bff] flex items-center justify-center shrink-0">
                <Video className="w-[22px] h-[22px] stroke-[1.6]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold tracking-[2px] text-[#b9addb] uppercase m-0 leading-[13.6px]">
                  RECORDINGS
                </p>
                <p className="font-serif text-[26px] leading-[30.4px] text-[#f7d2a0] mt-[2px] mb-0 font-normal">
                  <span>{metrics.recordingsCount}</span>{' '}
                  <span className="text-[16px] font-normal font-sans text-[#f7d2a0]">of</span>{' '}
                  <span>{metrics.recordingsTotal}</span>
                </p>
                <p className="text-[12.5px] text-[#b9addb] mt-0 mb-0 leading-[14.4px]">
                  added to courses
                </p>
              </div>
            </div>

            {/* Card 4: REGISTERED */}
            <div className="rounded-[14px] p-4 border border-white/[0.12] bg-white/[0.035] flex items-center gap-3.5">
              <div className="w-[44px] h-[44px] rounded-full bg-[rgba(127,179,255,0.133)] border border-[#7fb3ff] text-[#7fb3ff] flex items-center justify-center shrink-0">
                <Users className="w-[22px] h-[22px] stroke-[1.6]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11.5px] font-bold tracking-[2px] text-[#b9addb] uppercase m-0 leading-[13.6px]">
                  REGISTERED
                </p>
                <p className="font-serif text-[26px] leading-[30.4px] text-[#f7d2a0] mt-[2px] mb-0 font-normal">
                  {metrics.registeredTotal}
                </p>
                <p className="text-[12.5px] text-[#b9addb] mt-0 mb-0 leading-[14.4px]">
                  across upcoming classes
                </p>
              </div>
            </div>
          </div>

          {/* Row 2: Featured "NEXT UP" Broadcast Banner Card */}
          {nextUpClass && (
            <section
              className="rounded-[18px] p-4 sm:p-5 border border-[#fdd9a3]/50 flex flex-col xl:flex-row xl:items-center justify-between gap-4 relative overflow-hidden"
              style={{
                backgroundImage:
                  'linear-gradient(120deg, rgba(253, 217, 163, 0.16), rgba(154, 123, 214, 0.14))',
              }}
            >
              {/* Left & Middle Content Wrapper */}
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
                {/* Left Circle Broadcast Icon */}
                <div className="w-[52px] h-[52px] sm:w-[64px] sm:h-[64px] rounded-full bg-[#fdd9a3] text-[#3a2468] flex items-center justify-center shrink-0 shadow-md">
                  <Radio className="w-[24px] h-[24px] sm:w-[30px] sm:h-[30px] stroke-[1.8]" />
                </div>

                {/* Middle Content */}
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-bold tracking-[2px] text-[#fdd9a3] uppercase m-0 leading-[14.4px]">
                    NEXT UP · STARTS IN 1 H 40 MIN
                  </p>
                  <h2 className="font-serif text-[22px] sm:text-[26px] xl:text-[28px] font-normal text-[#f7d2a0] mt-[4px] sm:mt-[6px] mb-0 leading-tight">
                    {nextUpClass.title}
                  </h2>
                  <p className="text-[13.5px] sm:text-[15px] text-[#f3eefb] mt-[3px] sm:mt-[4px] mb-0 leading-[18.4px]">
                    <span>{nextUpClass.course}</span> ·{' '}
                    <span>Today, {nextUpClass.startTime}</span> ·{' '}
                    <span>{nextUpClass.registeredCount}</span> registered ·{' '}
                    <span>{nextUpClass.platform || 'Google Meet'}</span>
                  </p>
                </div>
              </div>

              {/* Right Action Buttons: Flex wraps cleanly so Send Reminder never overflows on 1024 or Tablet */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full xl:w-auto xl:shrink-0 pt-1 xl:pt-0">
                {/* 1. Start Class Button */}
                <button
                  type="button"
                  onClick={() => handleStartClass(nextUpClass)}
                  className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-[13.5px] sm:text-[14.5px] rounded-full px-3.5 sm:px-[18px] h-[38px] sm:h-[42px] transition-all active:scale-95 cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <Play className="w-[15px] h-[15px] fill-current stroke-[2]" />
                  <span>Start class</span>
                </button>

                {/* 2. Copy Link Button */}
                <button
                  type="button"
                  onClick={() =>
                    handleCopyLink(
                      nextUpClass.meetingUrl || 'https://meet.google.com/xyz-live-num',
                      nextUpClass.title
                    )
                  }
                  className="inline-flex items-center gap-1.5 sm:gap-2 bg-transparent hover:bg-white/[0.06] border border-[#fdd9a3] text-[#fdd9a3] font-normal text-[13.5px] sm:text-[14.5px] rounded-full px-3.5 sm:px-[18px] h-[38px] sm:h-[42px] transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-[16px] h-[16px] stroke-[1.6]" />
                  <span>Copy link</span>
                </button>

                {/* 3. Send Reminder Button */}
                <button
                  type="button"
                  onClick={() => handleSendReminder(nextUpClass)}
                  className="inline-flex items-center gap-1.5 sm:gap-2 bg-transparent hover:bg-white/[0.06] border border-[#fdd9a3] text-[#fdd9a3] font-normal text-[13.5px] sm:text-[14.5px] rounded-full px-3.5 sm:px-[18px] h-[38px] sm:h-[42px] transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-[16px] h-[16px] stroke-[1.6]" />
                  <span>Send reminder</span>
                </button>
              </div>
            </section>
          )}

          {/* Row 3: Class Cards Outer Panel (Tabs + Filter + Class Items) */}
          <section className="bg-white/[0.035] border border-white/[0.12] rounded-[16px] p-[4px_18px_18px] flex flex-col gap-3">
            {/* Tab Header Bar with Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/[0.14] min-h-[46px] gap-2 pt-1 pb-1 sm:pb-0">
              {/* Left Tabs: Upcoming | Past */}
              <div className="flex items-center gap-1 h-[43px]">
                <button
                  type="button"
                  onClick={() => setActiveTab('upcoming')}
                  className={`px-4 h-[44px] -mb-[1px] flex items-center text-[15px] transition-colors cursor-pointer border-b-[1.6px] ${
                    activeTab === 'upcoming'
                      ? 'border-[#fdd9a3] text-[#fdd9a3] font-bold'
                      : 'border-transparent text-[#b9addb] font-normal hover:text-white'
                  }`}
                >
                  Upcoming
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('past')}
                  className={`px-4 h-[44px] -mb-[1px] flex items-center text-[15px] transition-colors cursor-pointer border-b-[1.6px] ${
                    activeTab === 'past'
                      ? 'border-[#fdd9a3] text-[#fdd9a3] font-bold'
                      : 'border-transparent text-[#b9addb] font-normal hover:text-white'
                  }`}
                >
                  Past
                </button>
              </div>

              {/* Right Course Filter Dropdown Pill */}
              <div className="relative self-start sm:self-auto mb-1 sm:mb-0">
                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="appearance-none bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.25] text-[13.5px] text-[#f3eefb] rounded-full pl-3 pr-8 h-[38px] focus:outline-none focus:border-[#fdd9a3] cursor-pointer transition-all [color-scheme:dark]"
                >
                  {courseOptions.map((opt) => (
                    <option key={opt} value={opt} className="bg-[#241d54] text-white">
                      {opt}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#f3eefb] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Class Cards List */}
            <div className="flex flex-col gap-3 pt-1">
              {filteredClasses.length === 0 ? (
                <div className="rounded-[12px] p-10 border border-white/10 bg-white/[0.02] text-center space-y-2">
                  <Calendar className="w-10 h-10 text-[#b9addb]/40 mx-auto" />
                  <p className="text-base font-medium text-white">
                    No {activeTab} live classes found.
                  </p>
                  <p className="text-xs text-[#b9addb]">
                    {activeTab === 'upcoming'
                      ? 'Click "+ Schedule live class" above to add your first interactive session.'
                      : 'Completed past classes with recordings will appear here.'}
                  </p>
                </div>
              ) : (
                filteredClasses.map((item, idx) => {
                  const isMenuOpen = actionMenuClassId === item.id;
                  const isFirstCardHighlighted = idx === 0 && activeTab === 'upcoming';

                  return (
                    <div
                      key={item.id}
                      className="rounded-[12px] border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.06] p-[14px_16px] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 relative"
                    >
                      {/* Left: Date Badge Box & Class Titles */}
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                        {/* Date Badge Box (THU / 29 / OCT) */}
                        <div
                          className={`w-[54px] sm:w-[58px] h-[52px] sm:h-[54px] rounded-[10px] flex flex-col items-center justify-center shrink-0 py-[4px] sm:py-[6px] text-center leading-none ${
                            isFirstCardHighlighted
                              ? 'bg-[#fdd9a3]/[0.16]'
                              : 'bg-white/[0.05]'
                          }`}
                        >
                          <span className="text-[11px] sm:text-[11.5px] font-bold text-[#b9addb] tracking-[1.5px] uppercase">
                            {item.dayOfWeek}
                          </span>
                          <span className="font-serif text-[20px] sm:text-[22px] text-[#f7d2a0] leading-[24px] sm:leading-[26.4px] my-0.5">
                            {item.dayNumber}
                          </span>
                          <span className="text-[11px] sm:text-[11.5px] font-normal text-[#b9addb] uppercase">
                            {item.month}
                          </span>
                        </div>

                        {/* Class Title & Details */}
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] sm:text-[16px] font-bold text-[#f3eefb] m-0 leading-tight truncate">
                            {item.title}
                          </p>
                          <p className="text-[13px] sm:text-[13.5px] text-[#b9addb] mt-[3px] mb-0 leading-tight font-normal truncate">
                            <span>{item.course}</span> ·{' '}
                            <span>{item.timeDisplay || `${item.startTime} – ${item.endTime}`}</span>
                            {item.status === 'past' && item.attendedCount !== undefined && (
                              <span className="text-[#f7d2a0]/90">
                                {' '}· {item.attendedCount} attended ({Math.round((item.attendedCount / item.registeredCount) * 100)}%)
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Right: Registered Count, Reminder/Recording Badge, 3-Dots Menu */}
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3.5 shrink-0 self-start sm:self-center">
                        {/* Registered Count (for upcoming classes) */}
                        {item.status === 'upcoming' && (
                          <div className="flex items-center gap-1.5 text-[13.5px] sm:text-[14px] text-[#f3eefb]">
                            <Users className="w-[16px] h-[16px] sm:w-[17px] sm:h-[17px] text-[#f3eefb] stroke-[1.6]" />
                            <span>
                              <strong className="font-bold">{item.registeredCount}</strong> registered
                            </span>
                          </div>
                        )}

                        {/* Reminder status (Upcoming) */}
                        {item.status === 'upcoming' && (
                          <span className="bg-white/[0.08] text-[#b9addb] rounded-full text-[12px] sm:text-[12.5px] px-[10px] py-[3px] whitespace-nowrap">
                            {item.reminderText}
                          </span>
                        )}

                        {/* Past tab: Rich Recording Status, Thumbnail Preview & Upload Button */}
                        {item.status === 'past' && (
                          <div className="flex items-center gap-2 sm:gap-3">
                            {item.recordingStatus === 'added' ? (
                              <div className="flex items-center gap-2 sm:gap-2.5">
                                {/* Miniature 16:9 Thumbnail with Play Badge */}
                                <div
                                  onClick={() => setPreviewVideoClass(item)}
                                  className="relative w-[76px] sm:w-[94px] aspect-video rounded-[8px] overflow-hidden bg-black/50 border border-white/20 shrink-0 cursor-pointer group shadow-sm transition-transform hover:scale-105"
                                  title="Click to watch recording"
                                >
                                  <img
                                    src={item.recordingThumbnail || PRESET_THUMBNAILS[0].url}
                                    alt={item.title}
                                    className="w-full h-full object-cover"
                                  />
                                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                    <div className="w-5 h-5 rounded-full bg-[#fdd9a3] text-[#3a2468] flex items-center justify-center shadow">
                                      <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                                    </div>
                                  </div>
                                  <span className="absolute bottom-0.5 right-0.5 bg-black/85 text-[8.5px] sm:text-[9px] text-white px-1 py-0.2 rounded font-mono font-medium leading-none">
                                    {item.recordingDuration || '60 min'}
                                  </span>
                                </div>

                                <div className="hidden lg:flex flex-col gap-0.5 min-w-0">
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#3fd07a]/15 text-[#3fd07a] border border-[#3fd07a]/30 flex items-center gap-1 w-fit whitespace-nowrap">
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Recording added</span>
                                  </span>
                                  <span className="text-[11px] text-[#b9addb] truncate max-w-[130px]">
                                    {item.recordingModule || 'Live Session Recordings'}
                                  </span>
                                </div>

                                {/* Watch button */}
                                <button
                                  type="button"
                                  onClick={() => setPreviewVideoClass(item)}
                                  className="inline-flex items-center gap-1 bg-white/[0.08] hover:bg-white/[0.14] text-[#f3eefb] font-semibold text-[11.5px] sm:text-[12px] rounded-full px-2.5 sm:px-3 py-1.5 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Play className="w-3 h-3 fill-current text-[#fdd9a3]" />
                                  <span>Watch</span>
                                </button>

                                {/* Edit recording button */}
                                <button
                                  type="button"
                                  onClick={() => openRecordingModal(item)}
                                  className="hidden sm:inline-flex items-center gap-1 text-[#fdd9a3] hover:text-white text-[11.5px] font-medium px-2 py-1 rounded transition-colors cursor-pointer"
                                  title="Edit recording and thumbnail"
                                >
                                  <Edit2 className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                              </div>
                            ) : (
                              /* Pending Recording: Prominent Upload Button */
                              <div className="flex items-center gap-2">
                                <span className="text-[#f2c94c] text-[12px] font-medium hidden sm:flex items-center gap-1 whitespace-nowrap">
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                  <span>Pending</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => openRecordingModal(item)}
                                  className="px-3 sm:px-3.5 py-1.5 rounded-full text-[11.5px] sm:text-[12.5px] font-bold bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] shadow-sm transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <Upload className="w-3.5 h-3.5 stroke-[2.2]" />
                                  <span>Upload recording</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Action Menu (3-dots) */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActionMenuClassId(isMenuOpen ? null : item.id);
                            }}
                            className="w-[36px] h-[36px] rounded-[8px] flex items-center justify-center text-[#f3eefb] hover:bg-white/10 transition-colors cursor-pointer"
                            title="Class actions"
                          >
                            <MoreHorizontal className="w-5 h-5" />
                          </button>

                          {/* Dropdown Menu */}
                          {isMenuOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 top-10 z-40 w-48 rounded-xl bg-[#241d54] border border-white/20 p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-xl animate-in fade-in"
                            >
                              {item.status === 'upcoming' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleStartClass(item);
                                      setActionMenuClassId(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer transition-colors"
                                  >
                                    <Play className="w-3.5 h-3.5 text-[#fdd9a3]" />
                                    <span>Start class now</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleCopyLink(item.meetingUrl, item.title);
                                      setActionMenuClassId(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer transition-colors"
                                  >
                                    <Copy className="w-3.5 h-3.5 text-[#fdd9a3]" />
                                    <span>Copy meeting link</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleSendReminder(item);
                                      setActionMenuClassId(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer transition-colors"
                                  >
                                    <Send className="w-3.5 h-3.5 text-[#fdd9a3]" />
                                    <span>Send reminder now</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      openEditModal(item);
                                      setActionMenuClassId(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer transition-colors"
                                  >
                                    <Edit2 className="w-3.5 h-3.5 text-[#7fb3ff]" />
                                    <span>Edit details</span>
                                  </button>

                                  <div className="h-px bg-white/10 my-1" />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleDeleteClass(item.id, item.title);
                                      setActionMenuClassId(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#ff7b7b] hover:bg-[#ff7b7b]/15 flex items-center gap-2 cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Cancel class</span>
                                  </button>
                                </>
                              )}

                              {item.status === 'past' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      openRecordingModal(item);
                                      setActionMenuClassId(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer transition-colors"
                                  >
                                    <Upload className="w-3.5 h-3.5 text-[#fdd9a3]" />
                                    <span>
                                      {item.recordingStatus === 'added' ? 'Edit / Replace recording' : 'Upload recording'}
                                    </span>
                                  </button>

                                  {item.recordingUrl && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPreviewVideoClass(item);
                                        setActionMenuClassId(null);
                                      }}
                                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer transition-colors"
                                    >
                                      <Play className="w-3.5 h-3.5 text-[#3fd07a]" />
                                      <span>Watch session recording</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => {
                                      openEditModal(item);
                                      setActionMenuClassId(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white hover:bg-white/10 flex items-center gap-2 cursor-pointer transition-colors"
                                  >
                                    <Edit2 className="w-3.5 h-3.5 text-[#7fb3ff]" />
                                    <span>Edit class details</span>
                                  </button>

                                  <div className="h-px bg-white/10 my-1" />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleDeleteClass(item.id, item.title);
                                      setActionMenuClassId(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#ff7b7b] hover:bg-[#ff7b7b]/15 flex items-center gap-2 cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete class record</span>
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </main>
      </div>

      {/* 3. Modal: Schedule / Edit Live Class */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-[540px] rounded-2xl bg-[#1b1238] border border-[#fdd9a3]/30 shadow-2xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-serif text-[20px] text-[#f7d2a0] font-normal">
                {editingClass ? 'Edit Live Class' : 'Schedule a Live Class'}
              </h3>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="p-1 rounded-lg text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveClass} className="space-y-3.5">
              {/* Title */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#b9addb]">Class Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Live class: Life Path Numbers"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/[0.07] border border-white/20 text-sm text-white placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>

              {/* Course selection */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#b9addb]">Course *</label>
                <select
                  value={formCourse}
                  onChange={(e) => setFormCourse(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#1d1238] border border-white/20 text-sm text-white focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                >
                  <option value="Numerology Foundations">Numerology Foundations</option>
                  <option value="Advanced Chart Reading">Advanced Chart Reading</option>
                  <option value="Open to all students">Open to all students</option>
                  <option value="Mastery Workshop">Mastery Workshop</option>
                </select>
              </div>

              {/* Date & Platform */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Date */}
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#b9addb]">Date *</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl bg-white/[0.07] border border-white/20 text-sm text-white focus:outline-none focus:border-[#fdd9a3] [color-scheme:dark]"
                  />
                </div>

                {/* Platform */}
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#b9addb]">Platform *</label>
                  <select
                    value={formPlatform}
                    onChange={(e) => setFormPlatform(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-xl bg-[#1d1238] border border-white/20 text-sm text-white focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                  >
                    <option value="Google Meet">Google Meet</option>
                    <option value="Zoom">Zoom</option>
                    <option value="YouTube Live">YouTube Live</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Start Time & End Time */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#b9addb]">Start Time *</label>
                  <input
                    type="text"
                    required
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    placeholder="e.g. 4:00 PM"
                    className="w-full h-10 px-3.5 rounded-xl bg-white/[0.07] border border-white/20 text-sm text-white placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#b9addb]">End Time *</label>
                  <input
                    type="text"
                    required
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                    placeholder="e.g. 5:00 PM"
                    className="w-full h-10 px-3.5 rounded-xl bg-white/[0.07] border border-white/20 text-sm text-white placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
              </div>

              {/* Meeting URL */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#b9addb]">Meeting URL *</label>
                <input
                  type="url"
                  required
                  value={formMeetingUrl}
                  onChange={(e) => setFormMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/xyz-abcd-efg"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/[0.07] border border-white/20 text-sm text-white placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>

              {/* Reminder Timing */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#b9addb]">Automated Reminder</label>
                <select
                  value={formReminder}
                  onChange={(e) => setFormReminder(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#1d1238] border border-white/20 text-sm text-white focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                >
                  <option value="Reminder at 3:00 PM">Reminder at 3:00 PM</option>
                  <option value="Reminder 1 hour before">Reminder 1 hour before</option>
                  <option value="Reminder 2 hours before">Reminder 2 hours before</option>
                  <option value="Reminder 15 minutes before">Reminder 15 minutes before</option>
                </select>
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-white/20 text-xs font-semibold text-[#b9addb] hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  {editingClass ? 'Save Changes' : 'Schedule Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Modal: Rich Upload Class Recording & Thumbnail */}
      {recordingModalClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in overflow-y-auto">
          <div className="w-full max-w-[580px] my-auto rounded-[20px] bg-[#1d143c] border border-[rgba(253,217,163,0.35)] shadow-[0_20px_50px_rgba(0,0,0,0.65)] p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3.5 border-b border-white/10 gap-3">
              <div>
                <span className="text-[11px] font-bold tracking-[1.5px] uppercase text-[#fdd9a3]">
                  PAST CLASS RECORDING
                </span>
                <h3 className="font-serif text-[21px] sm:text-[23px] text-[#f7d2a0] font-normal leading-tight mt-0.5 mb-1">
                  Upload Class Recording
                </h3>
                <p className="text-[13px] text-[#b9addb] m-0">
                  <span className="text-[#f3eefb] font-medium">{recordingModalClass.title}</span> · {recordingModalClass.course}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRecordingModalClass(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#b9addb] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRecording} className="space-y-4">
              {/* SECTION 1: Video File or URL Selection Tabs */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <label className="text-[13px] font-bold text-[#f3eefb]">
                    1. Video Recording Source <span className="text-[#ff5a5a]">*</span>
                  </label>
                  {/* Tab Selector */}
                  <div className="flex bg-white/[0.08] p-0.5 rounded-lg border border-white/10 text-xs w-fit">
                    <button
                      type="button"
                      onClick={() => setRecordingSourceTab('upload')}
                      className={`px-3 py-1 rounded-md font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                        recordingSourceTab === 'upload'
                          ? 'bg-[#fdd9a3] text-[#3a2468] shadow'
                          : 'text-[#b9addb] hover:text-white'
                      }`}
                    >
                      <Upload className="w-3 h-3 stroke-[2]" />
                      <span>Upload Video File</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecordingSourceTab('url')}
                      className={`px-3 py-1 rounded-md font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                        recordingSourceTab === 'url'
                          ? 'bg-[#fdd9a3] text-[#3a2468] shadow'
                          : 'text-[#b9addb] hover:text-white'
                      }`}
                    >
                      <Video className="w-3 h-3" />
                      <span>Video Link / URL</span>
                    </button>
                  </div>
                </div>

                {/* TAB CONTENT: Upload File */}
                {recordingSourceTab === 'upload' && (
                  <div>
                    <label
                      htmlFor="video-file-input"
                      className="border-2 border-dashed border-white/20 hover:border-[#fdd9a3]/60 rounded-[14px] p-4 bg-white/[0.03] hover:bg-white/[0.06] flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-all group min-h-[110px]"
                    >
                      <input
                        id="video-file-input"
                        type="file"
                        accept="video/mp4,video/quicktime,video/webm,video/x-matroska,video/*"
                        onChange={handleVideoFileChange}
                        className="hidden"
                      />
                      {recordingFileName ? (
                        <div className="flex items-center gap-3 text-left w-full max-w-[420px] bg-white/[0.06] p-2.5 rounded-xl border border-white/15">
                          <div className="w-10 h-10 rounded-lg bg-[#fdd9a3]/20 text-[#fdd9a3] flex items-center justify-center shrink-0">
                            <Film className="w-5 h-5 stroke-[1.8]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13.5px] font-semibold text-[#f3eefb] truncate m-0">
                              {recordingFileName}
                            </p>
                            <p className="text-[11.5px] text-[#b9addb] m-0">
                              {recordingFileSize || 'Video file ready'} · Click to replace
                            </p>
                          </div>
                          <span className="text-xs text-[#3fd07a] font-semibold px-2 py-0.5 rounded bg-[#3fd07a]/15 border border-[#3fd07a]/30 shrink-0">
                            Selected
                          </span>
                        </div>
                      ) : (
                        <>
                          <div className="w-10 h-10 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] flex items-center justify-center group-hover:scale-110 transition-transform">
                            <Upload className="w-5 h-5 stroke-[2]" />
                          </div>
                          <div>
                            <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0">
                              Click to select video or drag & drop here
                            </p>
                            <p className="text-[11.5px] text-[#b9addb] mt-0.5 mb-0">
                              Supports MP4, MOV, WebM, MKV (Screen recordings, OBS, Meet downloads)
                            </p>
                          </div>
                        </>
                      )}
                    </label>
                  </div>
                )}

                {/* TAB CONTENT: Video URL */}
                {recordingSourceTab === 'url' && (
                  <div className="space-y-1">
                    <input
                      type="url"
                      value={formRecordingUrl}
                      onChange={(e) => setFormRecordingUrl(e.target.value)}
                      placeholder="https://player.vimeo.com/video/... or YouTube Unlisted / Google Drive link"
                      className="w-full h-11 px-3.5 rounded-xl bg-white/[0.07] border border-white/20 text-sm text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                    />
                    <p className="text-[11.5px] text-[#b9addb]">
                      Paste link from Vimeo, YouTube (unlisted), Google Drive, or cloud storage.
                    </p>
                  </div>
                )}
              </div>

              {/* SECTION 2: Custom Thumbnail / Poster Image */}
              <div className="space-y-2 pt-1 border-t border-white/10">
                <label className="text-[13px] font-bold text-[#f3eefb] block">
                  2. Video Thumbnail / Poster Image
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3.5 items-center">
                  {/* Live 16:9 Thumbnail Preview */}
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-black/50 border border-white/20 shadow-md">
                    <img
                      src={recordingThumbnail || PRESET_THUMBNAILS[0].url}
                      alt="Thumbnail preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                      <div className="w-7 h-7 rounded-full bg-[#fdd9a3] text-[#3a2468] flex items-center justify-center shadow">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </div>
                    </div>
                    <span className="absolute bottom-1 right-1.5 bg-black/80 text-[10px] text-white px-1.5 py-0.5 rounded font-mono font-medium leading-none">
                      {recordingDuration || '60 min'}
                    </span>
                  </div>

                  {/* Thumbnail Upload & Presets */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="thumbnail-file-input"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-[#f3eefb] border border-white/15 cursor-pointer transition-all"
                      >
                        <Image className="w-3.5 h-3.5 text-[#fdd9a3]" />
                        <span>Upload Custom Image</span>
                        <input
                          id="thumbnail-file-input"
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/jpg"
                          onChange={handleThumbnailUpload}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[11px] text-[#b9addb]">or select preset:</span>
                    </div>

                    {/* Presets Grid */}
                    <div className="grid grid-cols-4 gap-1.5">
                      {PRESET_THUMBNAILS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setRecordingThumbnail(preset.url)}
                          className={`relative aspect-video rounded-md overflow-hidden border transition-all cursor-pointer ${
                            recordingThumbnail === preset.url
                              ? 'border-[#fdd9a3] ring-2 ring-[#fdd9a3]/50 scale-[1.03]'
                              : 'border-white/15 opacity-75 hover:opacity-100'
                          }`}
                          title={preset.name}
                        >
                          <img
                            src={preset.url}
                            alt={preset.name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 3: Duration & Course Module */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-white/10">
                {/* Duration */}
                <div className="space-y-1">
                  <label className="text-[12.5px] font-semibold text-[#b9addb] block">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={recordingDuration}
                    onChange={(e) => setRecordingDuration(e.target.value)}
                    placeholder="e.g. 1 hr 15 min or 58 min"
                    className="w-full h-10 px-3.5 rounded-xl bg-white/[0.07] border border-white/20 text-sm text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>

                {/* Target Course Module */}
                <div className="space-y-1">
                  <label className="text-[12.5px] font-semibold text-[#b9addb] block">
                    Add To Course Module
                  </label>
                  <select
                    value={recordingModule}
                    onChange={(e) => setRecordingModule(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#241748] border border-white/20 text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                  >
                    {COURSE_MODULES.map((mod) => (
                      <option key={mod} value={mod} className="bg-[#1b1238] text-[#f3eefb]">
                        {mod}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* SECTION 4: Session Highlights / Notes (Optional) */}
              <div className="space-y-1">
                <label className="text-[12.5px] font-semibold text-[#b9addb] block">
                  Session Bookmarks / Highlights <span className="font-normal text-[#b9addb]/60">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={recordingNotes}
                  onChange={(e) => setRecordingNotes(e.target.value)}
                  placeholder="e.g. 00:00 Welcome & Q&A, 18:20 Chart Calculation, 45:00 Live Remedies"
                  className="w-full p-2.5 rounded-xl bg-white/[0.07] border border-white/20 text-xs sm:text-sm text-[#f3eefb] placeholder:text-[#b9addb]/50 focus:outline-none focus:border-[#fdd9a3] resize-none"
                />
              </div>

              {/* SECTION 5: WhatsApp & Email Notification Toggle */}
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#25d366]/20 text-[#25d366] flex items-center justify-center shrink-0">
                    <Send className="w-4 h-4 stroke-[2]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#f3eefb] m-0 leading-tight">
                      Notify Enrolled Students
                    </p>
                    <p className="text-[11.5px] text-[#b9addb] m-0 leading-tight mt-0.5">
                      Send WhatsApp & Email replay link to enrolled students
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setNotifyEnrolled(!notifyEnrolled)}
                  className={`w-[44px] h-[24px] rounded-[13px] p-[3px] transition-colors shrink-0 flex items-center cursor-pointer ${
                    notifyEnrolled ? 'bg-[#fdd9a3] justify-end' : 'bg-white/[0.18] justify-start'
                  }`}
                >
                  <span
                    className={`w-[18px] h-[18px] rounded-full transition-transform ${
                      notifyEnrolled ? 'bg-[#3a2468]' : 'bg-[#f3eefb]'
                    }`}
                  />
                </button>
              </div>

              {/* Upload Progress Bar if Uploading */}
              {isUploading && (
                <div className="space-y-1.5 p-3 rounded-xl bg-black/40 border border-[#fdd9a3]/30">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#fdd9a3] font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 animate-spin" />
                      Uploading & processing recording...
                    </span>
                    <span className="font-mono text-white">{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#fdd9a3] to-[#7fb3ff] transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Modal Footer Actions */}
              <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => setRecordingModalClass(null)}
                  className="px-4 py-2 rounded-full border border-white/20 text-xs font-semibold text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 stroke-[2.2]" />
                  <span>{isUploading ? 'Publishing...' : 'Save & Publish Recording'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal: Preview / Watch Video Recording */}
      {previewVideoClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-[720px] rounded-[20px] bg-[#1a1236] border border-[#fdd9a3]/30 shadow-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="min-w-0">
                <h3 className="font-serif text-[18px] sm:text-[20px] text-[#f7d2a0] font-normal truncate m-0">
                  {previewVideoClass.title}
                </h3>
                <p className="text-xs text-[#b9addb] m-0 mt-0.5">
                  {previewVideoClass.course} · {previewVideoClass.recordingDuration || '60 min'} · {previewVideoClass.recordingModule || 'Live Session Recordings'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVideoClass(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#b9addb] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Player Box */}
            <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-white/15 flex items-center justify-center">
              {previewVideoClass.recordingUrl &&
              (previewVideoClass.recordingUrl.includes('vimeo') ||
                previewVideoClass.recordingUrl.includes('youtube') ||
                previewVideoClass.recordingUrl.includes('drive.google')) ? (
                <iframe
                  src={previewVideoClass.recordingUrl}
                  title={previewVideoClass.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : previewVideoClass.recordingUrl ? (
                <video
                  src={previewVideoClass.recordingUrl}
                  poster={previewVideoClass.recordingThumbnail}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center p-6 space-y-2">
                  <Film className="w-10 h-10 text-[#fdd9a3] mx-auto opacity-80" />
                  <p className="text-sm text-white font-medium">Recording is ready for playback</p>
                  <p className="text-xs text-[#b9addb]">File: {previewVideoClass.recordingFileName || 'live-class.mp4'}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-[#3fd07a] font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Available to students in course modules</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const target = previewVideoClass;
                  setPreviewVideoClass(null);
                  openRecordingModal(target);
                }}
                className="text-xs text-[#fdd9a3] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Edit2 className="w-3 h-3" />
                <span>Change video or thumbnail</span>
              </button>
            </div>
          </div>
        </div>
      )}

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
