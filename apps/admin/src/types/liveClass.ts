export interface LiveClass {
  id: string;
  title: string;
  course: string;
  courseId?: string;
  date: string; // YYYY-MM-DD
  dayOfWeek: string; // e.g. "THU", "SAT", "TUE"
  dayNumber: string; // e.g. "29", "31", "3"
  month: string; // e.g. "OCT", "NOV"
  startTime: string; // e.g. "4:00 PM"
  endTime: string; // e.g. "5:00 PM"
  timeDisplay: string; // e.g. "4:00 – 5:00 PM"
  registeredCount: number;
  maxCapacity?: number;
  reminderText: string; // e.g. "Reminder at 3:00 PM", "Reminder 1 hour before"
  platform: 'Google Meet' | 'Zoom' | 'YouTube Live' | 'Other';
  meetingUrl: string;
  status: 'upcoming' | 'live' | 'past';
  isNextUp?: boolean;
  startsIn?: string; // e.g. "STARTS IN 1 H 40 MIN"
  // For past classes
  attendedCount?: number;
  recordingUrl?: string;
  recordingStatus?: 'added' | 'pending';
  recordingThumbnail?: string;
  recordingDuration?: string;
  recordingModule?: string;
  recordingFileName?: string;
  recordingFileSize?: string;
  recordingNotes?: string;
  recordingUploadedAt?: string;
  notes?: string;
  // Automation settings
  emailInviteNow?: boolean;
  reminder1Day?: boolean;
  reminder1Hour?: boolean;
  trackAttendance?: boolean;
  askFeedback?: boolean;
}

export interface LiveClassesMetrics {
  upcomingCount: number;
  upcomingPeriodText: string;
  avgAttendancePercent: number;
  recordingsCount: number;
  recordingsTotal: number;
  registeredTotal: number;
}
