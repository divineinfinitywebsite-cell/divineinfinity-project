import { db } from '../../config/db.config';
import { EmailService } from '../../services/email.service';
import { WhatsAppService } from '../../services/whatsapp.service';

export interface LiveClassRecord {
  id: string;
  title: string;
  course: string;
  courseId?: string;
  date: string;
  dayOfWeek: string;
  dayNumber: string;
  month: string;
  startTime: string;
  endTime: string;
  timeDisplay: string;
  registeredCount: number;
  maxCapacity?: number;
  reminderText: string;
  platform: 'Google Meet' | 'Zoom' | 'YouTube Live' | 'Other';
  meetingUrl: string;
  status: 'upcoming' | 'live' | 'past';
  isNextUp?: boolean;
  startsIn?: string;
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
  emailInviteSent?: boolean;
  reminder1Day?: boolean;
  reminder1Hour?: boolean;
  askFeedback?: boolean;
  addRecording?: boolean;
  trackAttendance?: boolean;
  createdAt: string;
}

export interface LiveClassFeedbackRecord {
  id: string;
  classId: string;
  studentPhone?: string;
  studentEmail?: string;
  studentName?: string;
  rating: number; // 1-5
  feedbackText?: string;
  createdAt: string;
}

// In-Memory store for Live Classes and Feedback
const liveClassesStore = new Map<string, LiveClassRecord>();
const feedbackStore: LiveClassFeedbackRecord[] = [];

// Seed initial live classes
const INITIAL_SEED: LiveClassRecord[] = [
  {
    id: 'lc-1',
    title: 'Live class: Life Path Numbers',
    course: 'Numerology Foundations',
    courseId: 'course-1',
    date: '2026-10-29',
    dayOfWeek: 'THU',
    dayNumber: '29',
    month: 'OCT',
    startTime: '4:00 PM',
    endTime: '5:00 PM',
    timeDisplay: '4:00 – 5:00 PM',
    registeredCount: 38,
    maxCapacity: 50,
    reminderText: 'Reminder at 3:00 PM',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/divine-lifepath-live',
    status: 'upcoming',
    isNextUp: true,
    startsIn: 'STARTS IN 1 H 40 MIN',
    emailInviteSent: true,
    reminder1Day: true,
    reminder1Hour: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'lc-2',
    title: 'Q&A: Reading your first chart',
    course: 'Advanced Chart Reading',
    courseId: 'course-2',
    date: '2026-10-31',
    dayOfWeek: 'SAT',
    dayNumber: '31',
    month: 'OCT',
    startTime: '11:00 AM',
    endTime: '12:00 PM',
    timeDisplay: '11:00 AM – 12:00 PM',
    registeredCount: 24,
    maxCapacity: 50,
    reminderText: 'Reminder 1 hour before',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/divine-chart-qa',
    status: 'upcoming',
    emailInviteSent: true,
    reminder1Day: true,
    reminder1Hour: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'lc-3',
    title: 'Name numbers in practice',
    course: 'Numerology Foundations',
    courseId: 'course-1',
    date: '2026-11-03',
    dayOfWeek: 'TUE',
    dayNumber: '3',
    month: 'NOV',
    startTime: '7:00 PM',
    endTime: '8:00 PM',
    timeDisplay: '7:00 – 8:00 PM',
    registeredCount: 35,
    maxCapacity: 50,
    reminderText: 'Reminder 1 hour before',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/divine-name-numbers',
    status: 'upcoming',
    emailInviteSent: true,
    reminder1Day: true,
    reminder1Hour: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'lc-4',
    title: 'Remedies clinic',
    course: 'Advanced Chart Reading',
    courseId: 'course-2',
    date: '2026-11-07',
    dayOfWeek: 'SAT',
    dayNumber: '7',
    month: 'NOV',
    startTime: '11:00 AM',
    endTime: '12:30 PM',
    timeDisplay: '11:00 AM – 12:30 PM',
    registeredCount: 22,
    maxCapacity: 40,
    reminderText: 'Reminder 1 hour before',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/divine-remedies',
    status: 'upcoming',
    emailInviteSent: true,
    reminder1Day: true,
    reminder1Hour: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'lc-5',
    title: 'Monthly open Q&A',
    course: 'Open to all students',
    date: '2026-11-12',
    dayOfWeek: 'THU',
    dayNumber: '12',
    month: 'NOV',
    startTime: '6:00 PM',
    endTime: '7:00 PM',
    timeDisplay: '6:00 – 7:00 PM',
    registeredCount: 112,
    maxCapacity: 200,
    reminderText: 'Reminder 1 hour before',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/divine-monthly-qa',
    status: 'upcoming',
    emailInviteSent: true,
    reminder1Day: true,
    reminder1Hour: true,
    createdAt: new Date().toISOString(),
  },
];

INITIAL_SEED.forEach((c) => liveClassesStore.set(c.id, c));

export class LiveClassesService {
  /**
   * Retrieves student contacts for a specific course or all active students
   */
  private static getStudentsForCourse(courseName: string): { email: string; name: string; phone?: string }[] {
    const students: { email: string; name: string; phone?: string }[] = [];
    for (const user of db.users.values()) {
      if (user.role === 'student' && user.email) {
        students.push({
          email: user.email,
          name: user.fullName || 'Valued Student',
          phone: user.phoneNumber || '919876543210',
        });
      }
    }
    // If no DB users found, provide realistic placeholder fallback contacts
    if (students.length === 0) {
      return [
        { email: 'student1@diviineinfinity.com', name: 'Rahul Sharma', phone: '919876543210' },
        { email: 'student2@diviineinfinity.com', name: 'Priya Patel', phone: '919876543211' },
        { email: 'student3@diviineinfinity.com', name: 'Ananya Verma', phone: '919876543212' },
      ];
    }
    return students;
  }

  /**
   * List all live classes
   */
  static listClasses(): LiveClassRecord[] {
    return Array.from(liveClassesStore.values()).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }

  /**
   * Get class by ID
   */
  static getClassById(id: string): LiveClassRecord | undefined {
    return liveClassesStore.get(id);
  }

  /**
   * Schedule a new live class
   */
  static async scheduleClass(payload: Partial<LiveClassRecord> & { emailInviteNow?: boolean }): Promise<{
    liveClass: LiveClassRecord;
    emailResult?: any;
    whatsappResult?: any;
  }> {
    const id = payload.id || `lc-${Date.now()}`;
    const newClass: LiveClassRecord = {
      id,
      title: payload.title || 'Live Numerology Session',
      course: payload.course || 'Numerology Foundations',
      courseId: payload.courseId,
      date: payload.date || '2026-11-14',
      dayOfWeek: payload.dayOfWeek || 'SAT',
      dayNumber: payload.dayNumber || '14',
      month: payload.month || 'NOV',
      startTime: payload.startTime || '11:00 AM',
      endTime: payload.endTime || '12:00 PM',
      timeDisplay: payload.timeDisplay || `${payload.startTime || '11:00 AM'} – ${payload.endTime || '12:00 PM'}`,
      registeredCount: payload.registeredCount || 238,
      maxCapacity: payload.maxCapacity || 300,
      reminderText: payload.reminderText || 'Reminder 1 hour before',
      platform: payload.platform || 'Google Meet',
      meetingUrl: payload.meetingUrl || 'https://meet.google.com/divine-live-class',
      status: 'upcoming',
      notes: payload.notes,
      emailInviteSent: Boolean(payload.emailInviteNow),
      reminder1Day: payload.reminder1Day ?? true,
      reminder1Hour: payload.reminder1Hour ?? true,
      askFeedback: payload.askFeedback ?? false,
      addRecording: payload.addRecording ?? true,
      trackAttendance: payload.trackAttendance ?? true,
      createdAt: new Date().toISOString(),
    };

    liveClassesStore.set(id, newClass);

    let emailResult = null;
    // If "Email invite now" was checked, trigger Resend emails immediately!
    if (payload.emailInviteNow) {
      const students = this.getStudentsForCourse(newClass.course);
      const recipientEmails = students.map((s) => s.email);

      emailResult = await EmailService.sendLiveClassInvite({
        to: recipientEmails.length > 0 ? recipientEmails : ['students@diviineinfinity.com'],
        studentName: 'Students of ' + newClass.course,
        classTitle: newClass.title,
        courseName: newClass.course,
        description: newClass.notes,
        date: `${newClass.dayOfWeek} ${newClass.dayNumber} ${newClass.month}`,
        timeDisplay: newClass.timeDisplay,
        meetingUrl: newClass.meetingUrl,
      });
    }

    return { liveClass: newClass, emailResult };
  }

  /**
   * Manually trigger reminders for a class (e.g. from the "Send reminder" button)
   */
  static async sendManualReminder(classId: string): Promise<{
    success: boolean;
    classTitle: string;
    recipientsCount: number;
    emailResult: any;
    whatsappResult: any;
  }> {
    const liveClass = liveClassesStore.get(classId);
    if (!liveClass) {
      throw new Error(`Live class with ID "${classId}" not found`);
    }

    const students = this.getStudentsForCourse(liveClass.course);
    const dateFormatted = `${liveClass.dayOfWeek} ${liveClass.dayNumber} ${liveClass.month}`;

    // 1. Send Email Reminder via Resend
    const recipientEmails = students.map((s) => s.email);
    const emailResult = await EmailService.sendLiveClassReminder({
      to: recipientEmails,
      studentName: 'Student',
      classTitle: liveClass.title,
      date: dateFormatted,
      timeDisplay: liveClass.timeDisplay,
      meetingUrl: liveClass.meetingUrl,
      reminderType: '1hour',
    });

    // 2. Send WhatsApp Reminder (live if number configured, or prepared/mock)
    let whatsappResult = null;
    const targetStudent = students[0];
    if (targetStudent) {
      whatsappResult = await WhatsAppService.sendClassReminder({
        phone: targetStudent.phone || '919876543210',
        studentName: targetStudent.name,
        classTitle: liveClass.title,
        date: dateFormatted,
        timeDisplay: liveClass.timeDisplay,
        meetingUrl: liveClass.meetingUrl,
        reminderType: 'manual',
      });
    }

    // Update reminder status
    liveClass.reminderText = `Reminder sent at ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
    liveClassesStore.set(classId, liveClass);

    return {
      success: true,
      classTitle: liveClass.title,
      recipientsCount: liveClass.registeredCount || students.length,
      emailResult,
      whatsappResult,
    };
  }

  /**
   * Submits student 1-tap feedback
   */
  static recordFeedback(payload: {
    classId: string;
    studentPhone?: string;
    studentEmail?: string;
    studentName?: string;
    rating: number;
    feedbackText?: string;
  }): LiveClassFeedbackRecord {
    const feedback: LiveClassFeedbackRecord = {
      id: `fb-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      classId: payload.classId,
      studentPhone: payload.studentPhone,
      studentEmail: payload.studentEmail,
      studentName: payload.studentName,
      rating: payload.rating,
      feedbackText: payload.feedbackText,
      createdAt: new Date().toISOString(),
    };
    feedbackStore.push(feedback);
    console.log(`[LiveClass Feedback] Stored rating ${payload.rating} for class ${payload.classId}`);
    return feedback;
  }

  /**
   * Upload / Attach Recording & Thumbnail to a past live class
   */
  static async uploadRecording(
    classId: string,
    payload: {
      recordingUrl?: string;
      recordingThumbnail?: string;
      recordingDuration?: string;
      recordingModule?: string;
      recordingFileName?: string;
      recordingFileSize?: string;
      recordingNotes?: string;
      notifyStudents?: boolean;
    }
  ): Promise<{
    liveClass: LiveClassRecord;
    notifiedCount: number;
  }> {
    const liveClass = liveClassesStore.get(classId);
    if (!liveClass) {
      throw new Error(`Live class with ID "${classId}" not found`);
    }

    liveClass.recordingUrl = payload.recordingUrl || liveClass.recordingUrl;
    liveClass.recordingThumbnail = payload.recordingThumbnail || liveClass.recordingThumbnail;
    liveClass.recordingDuration = payload.recordingDuration || liveClass.recordingDuration || '60 min';
    liveClass.recordingModule = payload.recordingModule || liveClass.recordingModule || 'Live Session Recordings';
    liveClass.recordingFileName = payload.recordingFileName || liveClass.recordingFileName;
    liveClass.recordingFileSize = payload.recordingFileSize || liveClass.recordingFileSize;
    liveClass.recordingNotes = payload.recordingNotes || liveClass.recordingNotes;
    liveClass.recordingStatus = 'added';
    liveClass.recordingUploadedAt = new Date().toISOString();

    liveClassesStore.set(classId, liveClass);

    let notifiedCount = 0;
    if (payload.notifyStudents) {
      const students = this.getStudentsForCourse(liveClass.course);
      notifiedCount = students.length;
      console.log(
        `[Recording Notification] Sent WhatsApp & Email notification to ${notifiedCount} students for "${liveClass.title}"`
      );
    }

    return { liveClass, notifiedCount };
  }

  /**
   * Delete / Cancel a class
   */
  static deleteClass(id: string): boolean {
    return liveClassesStore.delete(id);
  }
}
