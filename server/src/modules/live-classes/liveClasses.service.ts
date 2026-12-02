import { prisma } from '../../config/prisma';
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
  emailInviteSent?: boolean;
  reminder1Day?: boolean;
  reminder1Hour?: boolean;
  askFeedback?: boolean;
  addRecording?: boolean;
  trackAttendance?: boolean;
  createdAt: string;
  myRsvp?: 'going' | 'cant_make_it' | null;
  myRemind1Hour?: boolean;
}

export interface LiveClassFeedbackRecord {
  id: string;
  classId: string;
  studentPhone?: string;
  studentEmail?: string;
  studentName?: string;
  rating: number;
  feedbackText?: string;
  createdAt: string;
}

const feedbackStore: LiveClassFeedbackRecord[] = [];

const INITIAL_SEED: Omit<LiveClassRecord, 'createdAt'>[] = [
  {
    id: 'lc-1',
    title: 'Life Path Numbers',
    course: 'Numerology Foundations',
    courseId: 'course-1',
    date: '2026-10-30',
    dayOfWeek: 'FRI',
    dayNumber: '30',
    month: 'OCT',
    startTime: '4:00 PM',
    endTime: '5:00 PM',
    timeDisplay: '4:00 – 5:00 PM',
    registeredCount: 38,
    maxCapacity: 50,
    reminderText: 'Reminder at 3:00 PM',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/new',
    status: 'upcoming',
    isNextUp: true,
    startsIn: '1 H 40 MIN',
    notes: 'Today’s live session on Life Path Numbers.',
  },
  {
    id: 'lc-2',
    title: 'Q&A: Reading your first chart',
    course: 'Adv. Chart Reading',
    courseId: 'course-2',
    date: '2026-10-31',
    dayOfWeek: 'SAT',
    dayNumber: '31',
    month: 'OCT',
    startTime: '11:00 AM',
    endTime: '12:00 PM',
    timeDisplay: '11:00 AM – 12:00 PM',
    registeredCount: 24,
    maxCapacity: 40,
    reminderText: 'Reminder 1 hour before',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/new',
    status: 'upcoming',
    notes: 'Bring your own chart. We’ll read a few together and answer your questions.',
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
    meetingUrl: 'https://meet.google.com/new',
    status: 'upcoming',
    notes: 'Practise name calculations and corrections on real examples.',
  },
  {
    id: 'lc-4',
    title: 'Remedies clinic',
    course: 'Adv. Chart Reading',
    courseId: 'course-2',
    date: '2026-11-07',
    dayOfWeek: 'SAT',
    dayNumber: '7',
    month: 'NOV',
    startTime: '11:00 AM',
    endTime: '12:30 PM',
    timeDisplay: '11:00 AM – 12:30 PM',
    registeredCount: 22,
    maxCapacity: 50,
    reminderText: 'Reminder 1 hour before',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/new',
    status: 'upcoming',
    notes: 'Matching remedies to charts, with time for your case questions.',
  },
  {
    id: 'lc-5',
    title: 'Monthly open Q&A',
    course: 'Open to all',
    date: '2026-11-12',
    dayOfWeek: 'THU',
    dayNumber: '12',
    month: 'NOV',
    startTime: '6:00 PM',
    endTime: '7:00 PM',
    timeDisplay: '6:00 – 7:00 PM',
    registeredCount: 112,
    maxCapacity: 200,
    reminderText: 'Open to all students',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/new',
    status: 'upcoming',
    notes: 'Free for every student. Ask anything about numerology or astrology.',
  },
  {
    id: 'lc-p1',
    title: 'Timing with numbers',
    course: 'Numerology Foundations',
    courseId: 'course-1',
    date: '2026-10-24',
    dayOfWeek: 'SAT',
    dayNumber: '24',
    month: 'OCT',
    startTime: '4:00 PM',
    endTime: '5:00 PM',
    timeDisplay: '4:00 – 5:00 PM',
    registeredCount: 41,
    attendedCount: 38,
    reminderText: 'Recorded',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/new',
    status: 'past',
    recordingStatus: 'added',
    recordingDuration: '58 min',
    recordingThumbnail: '/images/dashboard/course-1.jpg',
    recordingUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    notes: 'Personal year, month, and day cycles with live birth chart timing examples.',
  },
  {
    id: 'lc-p2',
    title: 'Chart basics Q&A',
    course: 'Adv. Chart Reading',
    courseId: 'course-2',
    date: '2026-10-21',
    dayOfWeek: 'WED',
    dayNumber: '21',
    month: 'OCT',
    startTime: '6:00 PM',
    endTime: '7:00 PM',
    timeDisplay: '6:00 – 7:00 PM',
    registeredCount: 29,
    attendedCount: 24,
    reminderText: 'Recording pending',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/new',
    status: 'past',
    recordingStatus: 'pending',
    recordingDuration: 'Processing',
    recordingThumbnail: '/images/dashboard/course-2.jpg',
    notes: 'Recording coming soon. We’ll email you when it’s added to the course.',
  },
  {
    id: 'lc-p3',
    title: 'Compatibility live practice',
    course: 'Numerology Foundations',
    courseId: 'course-1',
    date: '2026-10-17',
    dayOfWeek: 'SAT',
    dayNumber: '17',
    month: 'OCT',
    startTime: '4:00 PM',
    endTime: '5:05 PM',
    timeDisplay: '4:00 – 5:05 PM',
    registeredCount: 44,
    attendedCount: 40,
    reminderText: 'Recorded',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/new',
    status: 'past',
    recordingStatus: 'added',
    recordingDuration: '64 min',
    recordingThumbnail: '/images/courses/course-numerology.webp',
    recordingUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    notes: 'Comparing birth date and Chaldean name harmonics across real student charts.',
  },
  {
    id: 'lc-p4',
    title: 'Monthly open Q&A',
    course: 'Open to all',
    date: '2026-10-12',
    dayOfWeek: 'MON',
    dayNumber: '12',
    month: 'OCT',
    startTime: '6:00 PM',
    endTime: '7:00 PM',
    timeDisplay: '6:00 – 7:00 PM',
    registeredCount: 95,
    attendedCount: 82,
    reminderText: 'Recorded',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/new',
    status: 'past',
    recordingStatus: 'added',
    recordingDuration: '55 min',
    recordingThumbnail: '/images/dashboard/course-3.jpg',
    recordingUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    notes: 'Open student Q&A covering career timing, partnerships, and practical remedies.',
  },
];

function mapPrismaToRecord(row: any): LiveClassRecord {
  return {
    id: row.id,
    title: row.title,
    course: row.course,
    courseId: row.courseId ?? undefined,
    date: row.date,
    dayOfWeek: row.dayOfWeek,
    dayNumber: row.dayNumber,
    month: row.month,
    startTime: row.startTime,
    endTime: row.endTime,
    timeDisplay: row.timeDisplay,
    registeredCount: row.registeredCount,
    maxCapacity: row.maxCapacity ?? undefined,
    reminderText: row.reminderText,
    platform: (row.platform as LiveClassRecord['platform']) || 'Google Meet',
    meetingUrl: row.meetingUrl,
    status: (row.status as LiveClassRecord['status']) || 'upcoming',
    isNextUp: Boolean(row.isNextUp),
    startsIn: row.startsIn ?? undefined,
    attendedCount: row.attendedCount ?? undefined,
    recordingUrl: row.recordingUrl ?? undefined,
    recordingStatus: (row.recordingStatus as 'added' | 'pending') ?? undefined,
    recordingThumbnail: row.recordingThumbnail ?? undefined,
    recordingDuration: row.recordingDuration ?? undefined,
    recordingModule: row.recordingModule ?? undefined,
    recordingNotes: row.recordingNotes ?? undefined,
    recordingUploadedAt: row.recordingUploadedAt ?? undefined,
    notes: row.notes ?? undefined,
    emailInviteSent: row.emailInviteSent,
    reminder1Day: row.reminder1Day,
    reminder1Hour: row.reminder1Hour,
    askFeedback: row.askFeedback,
    addRecording: row.addRecording,
    trackAttendance: row.trackAttendance,
    createdAt: row.createdAt.toISOString(),
  };
}

export class LiveClassesService {
  private static seedPromise: Promise<void> | null = null;

  private static async ensureSeeded(): Promise<void> {
    if (this.seedPromise) return this.seedPromise;
    this.seedPromise = (async () => {
      try {
        const count = await prisma.liveClass.count();
        if (count === 0) {
          for (const item of INITIAL_SEED) {
            await prisma.liveClass.create({
              data: {
                id: item.id,
                title: item.title,
                course: item.course,
                courseId: item.courseId || null,
                date: item.date,
                dayOfWeek: item.dayOfWeek,
                dayNumber: item.dayNumber,
                month: item.month,
                startTime: item.startTime,
                endTime: item.endTime,
                timeDisplay: item.timeDisplay,
                registeredCount: item.registeredCount,
                maxCapacity: item.maxCapacity ?? 50,
                reminderText: item.reminderText,
                platform: item.platform,
                meetingUrl: item.meetingUrl,
                status: item.status,
                isNextUp: Boolean(item.isNextUp),
                startsIn: item.startsIn || null,
                attendedCount: item.attendedCount ?? null,
                recordingUrl: item.recordingUrl || null,
                recordingStatus: item.recordingStatus || 'pending',
                recordingThumbnail: item.recordingThumbnail || null,
                recordingDuration: item.recordingDuration || null,
                notes: item.notes || null,
              },
            });
          }
        }
      } catch (err) {
        console.warn('[LiveClassesService] Seed check skipped:', (err as Error).message);
      }
    })();
    return this.seedPromise;
  }

  private static async getStudentsForCourse(): Promise<
    { email: string; name: string; phone?: string }[]
  > {
    try {
      const dbStudents = await prisma.user.findMany({
        where: { role: 'student', isBlocked: false },
        select: { email: true, fullName: true, phoneNumber: true },
      });
      if (dbStudents.length > 0) {
        return dbStudents.map((u) => ({
          email: u.email,
          name: u.fullName || 'Student',
          phone: u.phoneNumber || undefined,
        }));
      }
    } catch {
      // Fallback to in-memory
    }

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
    return students;
  }

  static async listClasses(): Promise<LiveClassRecord[]> {
    await this.ensureSeeded();
    const rows = await prisma.liveClass.findMany({
      orderBy: [{ date: 'asc' }, { createdAt: 'desc' }],
    });
    return rows.map(mapPrismaToRecord);
  }

  static async listClassesForStudent(userId: string): Promise<LiveClassRecord[]> {
    await this.ensureSeeded();
    const [rows, rsvps] = await Promise.all([
      prisma.liveClass.findMany({
        orderBy: [{ date: 'asc' }, { createdAt: 'desc' }],
      }),
      prisma.liveClassRsvp.findMany({
        where: { userId },
      }),
    ]);

    const rsvpMap = new Map(rsvps.map((r) => [r.liveClassId, r]));
    return rows.map((row) => {
      const mapped = mapPrismaToRecord(row);
      const rsvp = rsvpMap.get(row.id);
      return {
        ...mapped,
        myRsvp: (rsvp?.choice as 'going' | 'cant_make_it' | null) ?? null,
        myRemind1Hour: rsvp ? rsvp.remind1Hour : true,
      };
    });
  }

  static async scheduleClass(
    payload: Partial<LiveClassRecord> & { emailInviteNow?: boolean }
  ): Promise<{
    liveClass: LiveClassRecord;
    emailResult?: any;
  }> {
    await this.ensureSeeded();
    const id = payload.id || `lc-${Date.now()}`;
    const startTime = payload.startTime || '11:00 AM';
    const endTime = payload.endTime || '12:00 PM';
    const timeDisplay = payload.timeDisplay || `${startTime} – ${endTime}`;

    const created = await prisma.liveClass.create({
      data: {
        id,
        title: payload.title || 'Live Numerology Session',
        course: payload.course || 'Numerology Foundations',
        courseId: payload.courseId || null,
        date: payload.date || '2026-11-14',
        dayOfWeek: payload.dayOfWeek || 'SAT',
        dayNumber: payload.dayNumber || '14',
        month: payload.month || 'NOV',
        startTime,
        endTime,
        timeDisplay,
        registeredCount: payload.registeredCount ?? 0,
        maxCapacity: payload.maxCapacity ?? 100,
        reminderText: payload.reminderText || 'Reminder 1 hour before',
        platform: payload.platform || 'Google Meet',
        meetingUrl: payload.meetingUrl || 'https://meet.google.com/new',
        status: payload.status || 'upcoming',
        isNextUp: Boolean(payload.isNextUp),
        startsIn: payload.startsIn || null,
        notes: payload.notes || null,
        emailInviteSent: Boolean(payload.emailInviteNow),
        reminder1Day: payload.reminder1Day ?? true,
        reminder1Hour: payload.reminder1Hour ?? true,
        askFeedback: payload.askFeedback ?? true,
        addRecording: payload.addRecording ?? true,
        trackAttendance: payload.trackAttendance ?? true,
      },
    });

    const liveClass = mapPrismaToRecord(created);
    let emailResult = null;
    if (payload.emailInviteNow) {
      const students = await this.getStudentsForCourse();
      const recipientEmails = students.map((s) => s.email);
      if (recipientEmails.length > 0) {
        emailResult = await EmailService.sendLiveClassInvite({
          to: recipientEmails,
          studentName: 'Students of ' + liveClass.course,
          classTitle: liveClass.title,
          courseName: liveClass.course,
          description: liveClass.notes,
          date: `${liveClass.dayOfWeek} ${liveClass.dayNumber} ${liveClass.month}`,
          timeDisplay: liveClass.timeDisplay,
          meetingUrl: liveClass.meetingUrl,
        });
      }
    }

    return { liveClass, emailResult };
  }

  static async updateStatus(
    classId: string,
    status: 'upcoming' | 'live' | 'past'
  ): Promise<LiveClassRecord> {
    const updated = await prisma.liveClass.update({
      where: { id: classId },
      data: {
        status,
        ...(status === 'live' ? { isNextUp: true } : {}),
      },
    });
    return mapPrismaToRecord(updated);
  }

  static async saveStudentRsvp(
    classId: string,
    userId: string,
    payload: { choice?: 'going' | 'cant_make_it' | null; remind1Hour?: boolean }
  ): Promise<{ liveClass: LiveClassRecord; myRsvp: 'going' | 'cant_make_it' | null; myRemind1Hour: boolean }> {
    const existingClass = await prisma.liveClass.findUnique({ where: { id: classId } });
    if (!existingClass) {
      throw new Error('Live class not found');
    }

    const prevRsvp = await prisma.liveClassRsvp.findUnique({
      where: { liveClassId_userId: { liveClassId: classId, userId } },
    });

    const nextChoice = payload.choice !== undefined ? payload.choice : prevRsvp?.choice ?? null;
    const nextRemind =
      payload.remind1Hour !== undefined ? payload.remind1Hour : prevRsvp?.remind1Hour ?? true;

    await prisma.liveClassRsvp.upsert({
      where: { liveClassId_userId: { liveClassId: classId, userId } },
      update: { choice: nextChoice, remind1Hour: nextRemind },
      create: { liveClassId: classId, userId, choice: nextChoice, remind1Hour: nextRemind },
    });

    let delta = 0;
    if (prevRsvp?.choice !== nextChoice) {
      if (nextChoice === 'going') delta += 1;
      if (prevRsvp?.choice === 'going') delta -= 1;
    }

    const updatedClass =
      delta !== 0
        ? await prisma.liveClass.update({
            where: { id: classId },
            data: {
              registeredCount: Math.max(0, existingClass.registeredCount + delta),
            },
          })
        : existingClass;

    return {
      liveClass: mapPrismaToRecord(updatedClass),
      myRsvp: (nextChoice as 'going' | 'cant_make_it' | null) ?? null,
      myRemind1Hour: nextRemind,
    };
  }

  static async submitStudentQuestion(
    classId: string,
    userId: string,
    questionText: string
  ) {
    if (!questionText.trim()) {
      throw new Error('Question text is required');
    }
    const student = await prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true, email: true },
    });

    return prisma.liveClassQuestion.create({
      data: {
        liveClassId: classId,
        userId,
        studentName: student?.fullName || 'Student',
        studentEmail: student?.email || '',
        question: questionText.trim(),
      },
    });
  }

  static async sendManualReminder(classId: string) {
    const row = await prisma.liveClass.findUnique({ where: { id: classId } });
    if (!row) {
      throw new Error(`Live class with ID "${classId}" not found`);
    }
    const liveClass = mapPrismaToRecord(row);
    const students = await this.getStudentsForCourse();
    const dateFormatted = `${liveClass.dayOfWeek} ${liveClass.dayNumber} ${liveClass.month}`;

    const recipientEmails = students.map((s) => s.email);
    const emailResult =
      recipientEmails.length > 0
        ? await EmailService.sendLiveClassReminder({
            to: recipientEmails,
            studentName: 'Student',
            classTitle: liveClass.title,
            date: dateFormatted,
            timeDisplay: liveClass.timeDisplay,
            meetingUrl: liveClass.meetingUrl,
            reminderType: '1hour',
          })
        : { success: true, simulated: true };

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

    const reminderText = `Reminder sent at ${new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    await prisma.liveClass.update({
      where: { id: classId },
      data: { reminderText },
    });

    return {
      success: true,
      classTitle: liveClass.title,
      recipientsCount: liveClass.registeredCount || students.length,
      emailResult,
      whatsappResult,
    };
  }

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
    return feedback;
  }

  static async uploadRecording(
    classId: string,
    payload: {
      recordingUrl?: string;
      recordingThumbnail?: string;
      recordingDuration?: string;
      recordingModule?: string;
      recordingNotes?: string;
      notifyStudents?: boolean;
    }
  ): Promise<{ liveClass: LiveClassRecord; notifiedCount: number }> {
    const existing = await prisma.liveClass.findUnique({ where: { id: classId } });
    if (!existing) {
      throw new Error(`Live class with ID "${classId}" not found`);
    }

    const updated = await prisma.liveClass.update({
      where: { id: classId },
      data: {
        status: 'past',
        recordingUrl: payload.recordingUrl || existing.recordingUrl,
        recordingThumbnail: payload.recordingThumbnail || existing.recordingThumbnail,
        recordingDuration: payload.recordingDuration || existing.recordingDuration || '60 min',
        recordingModule: payload.recordingModule || existing.recordingModule || 'Live Session Recordings',
        recordingNotes: payload.recordingNotes || existing.recordingNotes,
        recordingStatus: 'added',
        recordingUploadedAt: new Date().toISOString(),
      },
    });

    let notifiedCount = 0;
    if (payload.notifyStudents) {
      const students = await this.getStudentsForCourse();
      notifiedCount = students.length;
    }

    return { liveClass: mapPrismaToRecord(updated), notifiedCount };
  }

  static async deleteClass(id: string): Promise<boolean> {
    try {
      await prisma.liveClass.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }
}
