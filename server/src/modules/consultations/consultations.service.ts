import { prisma } from '../../config/prisma';

export interface CreateConsultationInput {
  type: string;
  durationMins?: number;
  date: string;
  timeSlot: string;
  format?: string;
  language?: string;
  bookingFor?: string;
  studentName?: string;
  dob?: string;
  birthTime?: string;
  birthPlace?: string;
  partnerName?: string;
  partnerDob?: string;
  notes?: string;
  amount?: number;
  receiptId?: string;
  meetUrl?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  studentEmail?: string;
  studentPhone?: string;
  studentId?: string;
}

export class ConsultationHttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const DEFAULT_CATEGORY_PRICING: Array<{ keyword: string; totalPrice: number; durationMins: number }> = [
  { keyword: 'love', totalPrice: 2499, durationMins: 30 },
  { keyword: 'marriage', totalPrice: 3499, durationMins: 45 },
  { keyword: 'career', totalPrice: 2499, durationMins: 45 },
  { keyword: 'business', totalPrice: 4999, durationMins: 60 },
  { keyword: 'health', totalPrice: 2499, durationMins: 30 },
];

function parseTimeToMinutes(timeStr: string): number | null {
  const startPart = (String(timeStr || '').split(/[–-]/)[0] ?? '').replace(/\./g, '').trim();
  const match = startPart.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  const period = (match[3] ?? 'AM').toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
}

function formatMinutesTo12h(totalMins: number): string {
  const norm = ((totalMins % 1440) + 1440) % 1440;
  let h = Math.floor(norm / 60);
  const m = norm % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, '0')} ${period}`;
}

function formatTimeRangeIST(timeSlot: string, durationMins: number): string {
  const raw = String(timeSlot || '').replace(/\./g, '').trim();
  if (!raw) return raw;
  const startMin = parseTimeToMinutes(raw);
  if (startMin === null) return raw;
  const startStr = formatMinutesTo12h(startMin);
  const endStr = formatMinutesTo12h(startMin + (Number(durationMins) || 45));
  return `${startStr} – ${endStr} IST`;
}

function getCurrentISTTime12h(): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(new Date());
  const h = parts.find((p) => p.type === 'hour')?.value || '12';
  const m = parts.find((p) => p.type === 'minute')?.value || '00';
  const period = (parts.find((p) => p.type === 'dayPeriod')?.value || 'AM').replace(/[^a-z]/gi, '').toUpperCase();
  return `${h}:${m} ${period}`;
}

function getSlotStartMs(dateStr: string, timeSlot: string): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const startMin = parseTimeToMinutes(timeSlot);
  if (startMin === null) return null;
  const hh = String(Math.floor(startMin / 60)).padStart(2, '0');
  const mm = String(startMin % 60).padStart(2, '0');
  const ms = new Date(`${dateStr}T${hh}:${mm}:00+05:30`).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function parseBreakMinutes(breakStr: unknown): number {
  const s = String(breakStr || '').toLowerCase();
  if (s.includes('30')) return 30;
  if (s.includes('15')) return 15;
  if (s.includes('10')) return 10;
  return 0;
}

function parseMinNoticeMs(noticeStr: unknown): number {
  const s = String(noticeStr || '').toLowerCase();
  if (s.includes('2 hours')) return 2 * 60 * 60 * 1000;
  if (s.includes('24 hours')) return 24 * 60 * 60 * 1000;
  if (s.includes('48 hours')) return 48 * 60 * 60 * 1000;
  if (s.includes('12 hours')) return 12 * 60 * 60 * 1000;
  if (s.includes('1 hour')) return 1 * 60 * 60 * 1000;
  return 24 * 60 * 60 * 1000;
}

function parseMaxSessionsPerDay(maxStr: unknown): number {
  const s = String(maxStr || '').toLowerCase();
  if (s.includes('unlimited')) return 99;
  const num = parseInt(s, 10);
  return Number.isFinite(num) && num > 0 ? num : 6;
}

function validateDobForType(dobStr: string, typeStr: string, label: string) {
  const parts = dobStr.split('-').map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (
    parts.length !== 3 ||
    y === undefined ||
    m === undefined ||
    d === undefined ||
    Number.isNaN(y) ||
    Number.isNaN(m) ||
    Number.isNaN(d)
  ) {
    throw new ConsultationHttpError(400, `Invalid ${label}. Please use YYYY-MM-DD format.`);
  }
  const dob = new Date(y, m - 1, d);
  if (dob.getFullYear() !== y || dob.getMonth() !== m - 1 || dob.getDate() !== d) {
    throw new ConsultationHttpError(400, `Invalid ${label}.`);
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (dob > today) {
    throw new ConsultationHttpError(400, `${label} cannot be a future date.`);
  }
  const minDate = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
  if (dob < minDate) {
    throw new ConsultationHttpError(400, `Age for ${label} cannot exceed 120 years.`);
  }
  const lower = typeStr.toLowerCase();
  if (lower.includes('love')) {
    const minLove = new Date(today.getFullYear() - 16, today.getMonth(), today.getDate());
    if (dob > minLove) {
      throw new ConsultationHttpError(400, 'For Love Consultation, age must be at least 16 years.');
    }
  } else if (lower.includes('marriage')) {
    const minMarriage = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
    if (dob > minMarriage) {
      throw new ConsultationHttpError(400, 'For Marriage Consultation, age must be at least 18 years.');
    }
  } else if (lower.includes('health')) {
    const minHealth = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate());
    if (dob > minHealth) {
      throw new ConsultationHttpError(400, 'For Health Consultation, age must be at least 6 months.');
    }
  }
}

function validatePhone(phoneStr: string) {
  const trimmed = phoneStr.trim();
  if (!trimmed) return;
  if (/[^\d+\s()-]/.test(trimmed)) {
    throw new ConsultationHttpError(400, 'Phone number contains invalid characters.');
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    throw new ConsultationHttpError(400, 'Please enter a valid phone number (10–15 digits).');
  }
}

export class ConsultationsService {
  // 5-minute checkout slot holds to prevent concurrent double-booking during Razorpay payment
  private static readonly HOLD_TTL_MS = 5 * 60 * 1000;
  private static slotHolds = new Map<
    string,
    { userId: string; date: string; startMin: number; endMin: number; durationMins: number; timeSlot: string; expiresAt: number }
  >();

  private static purgeExpiredHolds() {
    const now = Date.now();
    for (const [key, hold] of this.slotHolds.entries()) {
      if (hold.expiresAt <= now) {
        this.slotHolds.delete(key);
      }
    }
  }

  static releaseHold(userId: string) {
    this.slotHolds.delete(userId);
  }

  private static acquireHold(userId: string, date: string, timeSlot: string, durationMins: number, breakMins: number) {
    this.purgeExpiredHolds();
    const startMin = parseTimeToMinutes(timeSlot);
    if (startMin === null) return;
    this.slotHolds.set(userId, {
      userId,
      date,
      startMin,
      endMin: startMin + durationMins + breakMins,
      durationMins,
      timeSlot,
      expiresAt: Date.now() + this.HOLD_TTL_MS,
    });
  }

  static async expirePastUnpaidConsultations() {
    const pendingRows = await prisma.consultation.findMany({
      where: {
        paymentStatus: 'pending',
        status: { in: ['pending', 'confirmed'] },
      },
      select: { id: true, date: true, timeSlot: true },
    });
    const now = Date.now();
    const expiredIds = pendingRows
      .filter((r) => {
        const startMs = getSlotStartMs(r.date, r.timeSlot);
        return startMs !== null && now >= startMs;
      })
      .map((r) => r.id);

    if (expiredIds.length > 0) {
      await prisma.consultation.updateMany({
        where: { id: { in: expiredIds } },
        data: { status: 'expired' },
      });
    }
  }

  static async listAll() {
    await this.expirePastUnpaidConsultations();
    return prisma.consultation.findMany({
      where: { status: { not: 'expired' } },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phoneNumber: true,
            city: true,
            dateOfBirth: true,
            birthTime: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async listForStudent(userId: string) {
    await this.expirePastUnpaidConsultations();
    return prisma.consultation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getById(id: string) {
    return prisma.consultation.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phoneNumber: true,
            city: true,
            dateOfBirth: true,
            birthTime: true,
          },
        },
      },
    });
  }

  private static async resolvePricingAndRules(typeStr: string, fallbackDuration?: number) {
    const settings = await prisma.consultationSettings.findUnique({ where: { id: 'default' } });
    const lowerType = String(typeStr || '').toLowerCase();
    const defaultItem = DEFAULT_CATEGORY_PRICING.find((c) => lowerType.includes(c.keyword)) ?? {
      keyword: 'career',
      totalPrice: 2499,
      durationMins: 45,
    };

    const categoryPrices = Array.isArray(settings?.categoryPrices) ? (settings!.categoryPrices as any[]) : [];
    const matchedCat = categoryPrices.find((p: any) => {
      const cat = String(p?.category || '').toLowerCase();
      return cat && lowerType.includes(cat);
    });

    const amount = Number(matchedCat?.price ?? defaultItem.totalPrice);
    const durationMins = Number(matchedCat?.lengthMin ?? matchedCat?.durationMin ?? fallbackDuration ?? defaultItem.durationMins);
    const bookingRules = (settings?.bookingRules as Record<string, any> | null) || {};
    const blockedDates = Array.isArray(settings?.blockedDates) ? (settings!.blockedDates as any[]) : [];

    return { amount, durationMins, bookingRules, blockedDates };
  }

  private static async assertSlotAvailable(
    date: string,
    timeSlot: string,
    durationMins: number,
    bookingRules: Record<string, any>,
    blockedDates: any[],
    excludeId?: string,
    enforceStudentRules = false,
    actorUserId?: string
  ) {
    const isBlocked = blockedDates.some((b: any) => (typeof b === 'string' ? b === date : b?.date === date));
    if (isBlocked) {
      throw new ConsultationHttpError(400, 'Selected date is unavailable (holiday/blocked).');
    }

    const reqStart = parseTimeToMinutes(timeSlot);
    if (reqStart === null) return;

    if (enforceStudentRules) {
      const dParts = date.split('-').map(Number);
      const dy = dParts[0];
      const dm = dParts[1];
      const dd = dParts[2];
      if (dy !== undefined && dm !== undefined && dd !== undefined) {
        const slotStartMs = new Date(dy, dm - 1, dd, Math.floor(reqStart / 60), reqStart % 60).getTime();
        const minNoticeMs = parseMinNoticeMs(bookingRules?.minimumNotice);
        if (slotStartMs <= Date.now() + minNoticeMs) {
          throw new ConsultationHttpError(400, 'Selected time does not meet the minimum notice requirement.');
        }
      }
    }

    const breakMins = parseBreakMinutes(bookingRules?.breakBetweenSessions);
    const reqEndWithBreak = reqStart + durationMins + breakMins;

    const existingOnDay = await prisma.consultation.findMany({
      where: {
        date,
        status: { notIn: ['cancelled', 'expired', 'completed'] },
        paymentStatus: { not: 'refunded' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true, timeSlot: true, durationMins: true, status: true },
    });

    if (enforceStudentRules) {
      const maxPerDay = parseMaxSessionsPerDay(bookingRules?.mostSessionsInOneDay);
      if (existingOnDay.length >= maxPerDay) {
        throw new ConsultationHttpError(409, 'Maximum sessions for this day have been reached.');
      }
    }

    for (const row of existingOnDay) {
      const bStart = parseTimeToMinutes(row.timeSlot);
      if (bStart === null) continue;
      const bEndWithBreak = bStart + (row.durationMins || 45) + breakMins;
      if (reqStart < bEndWithBreak && reqEndWithBreak > bStart) {
        if (row.status === 'confirmed') {
          throw new ConsultationHttpError(
            409,
            'You have confirmed another meeting at this time. Please select a different time instead.'
          );
        }
        throw new ConsultationHttpError(409, 'This time slot is already booked. Please choose another time.');
      }
    }

    // Check overlap with scheduled Live Classes on the same date
    const liveClassesOnDay = await prisma.liveClass.findMany({
      where: {
        date,
        status: { in: ['upcoming', 'live'] },
      },
      select: { id: true, title: true, startTime: true, endTime: true },
    });
    for (const lc of liveClassesOnDay) {
      const lcStart = parseTimeToMinutes(lc.startTime);
      if (lcStart === null) continue;
      const lcEndRaw = parseTimeToMinutes(lc.endTime);
      const lcEnd = lcEndRaw !== null && lcEndRaw > lcStart ? lcEndRaw : lcStart + 60;
      if (reqStart < lcEnd + breakMins && reqEndWithBreak > lcStart) {
        throw new ConsultationHttpError(
          409,
          `This time slot conflicts with a scheduled Live Class ("${lc.title}"). Please select a different time.`
        );
      }
    }

    // Check active 5-minute checkout slot holds by OTHER users
    this.purgeExpiredHolds();
    for (const hold of this.slotHolds.values()) {
      if (actorUserId && hold.userId === actorUserId) continue;
      if (hold.date !== date) continue;
      if (reqStart < hold.endMin && reqEndWithBreak > hold.startMin) {
        throw new ConsultationHttpError(
          409,
          'Another client is currently completing payment for this slot. Please try again in a few minutes or choose another time.'
        );
      }
    }
  }

  static async validateBeforePayment(
    userId: string,
    input: {
      id?: string;
      type?: string;
      durationMins?: number;
      date: string;
      timeSlot: string;
      dob?: string;
      partnerDob?: string;
      studentPhone?: string;
    },
    actorRole: 'student' | 'admin' = 'student'
  ) {
    const resolvedType = input.type || 'Career & Life Path';
    if (!input.date || !input.timeSlot) {
      throw new ConsultationHttpError(400, 'Date and time slot are required.');
    }
    if (input.dob) validateDobForType(input.dob, resolvedType, 'date of birth');
    if (
      input.partnerDob &&
      (resolvedType.toLowerCase().includes('love') || resolvedType.toLowerCase().includes('marriage'))
    ) {
      validateDobForType(input.partnerDob, resolvedType, 'partner date of birth');
    }
    if (input.studentPhone) validatePhone(input.studentPhone);

    const { durationMins: serverDuration, bookingRules, blockedDates } =
      await this.resolvePricingAndRules(resolvedType, input.durationMins);

    await this.expirePastUnpaidConsultations();
    if (input.id) {
      const existing = await prisma.consultation.findUnique({ where: { id: input.id } });
      if (!existing) {
        throw new ConsultationHttpError(404, 'Consultation not found.');
      }
      if (actorRole !== 'admin' && existing.userId !== userId) {
        throw new ConsultationHttpError(403, 'Forbidden: you do not have access to this consultation.');
      }
      if (existing.status === 'expired') {
        throw new ConsultationHttpError(400, "Slot expired. Time's up to complete payment for this consultation.");
      }
      if (existing.status === 'cancelled') {
        throw new ConsultationHttpError(400, 'This consultation has been cancelled.');
      }
      const sameSlot =
        input.date === existing.date &&
        parseTimeToMinutes(input.timeSlot) === parseTimeToMinutes(existing.timeSlot);
      const existingStartMs = getSlotStartMs(existing.date, existing.timeSlot);
      if (
        existing.paymentStatus === 'pending' &&
        sameSlot &&
        existingStartMs !== null &&
        Date.now() >= existingStartMs
      ) {
        await prisma.consultation.update({ where: { id: existing.id }, data: { status: 'expired' } });
        throw new ConsultationHttpError(400, "Slot expired. Time's up to complete payment for this consultation.");
      }
      // Only validate slot rules if the student actually changed date or start time
      if (!sameSlot) {
        await this.assertSlotAvailable(
          input.date,
          input.timeSlot,
          serverDuration,
          bookingRules,
          blockedDates,
          input.id,
          actorRole !== 'admin',
          userId
        );
      }
      this.acquireHold(userId, input.date, input.timeSlot, serverDuration, parseBreakMinutes(bookingRules?.breakBetweenSessions));
      return { valid: true };
    }

    await this.assertSlotAvailable(
      input.date,
      input.timeSlot,
      serverDuration,
      bookingRules,
      blockedDates,
      undefined,
      actorRole !== 'admin',
      userId
    );
    this.acquireHold(userId, input.date, input.timeSlot, serverDuration, parseBreakMinutes(bookingRules?.breakBetweenSessions));
    return { valid: true };
  }

  static async create(
    userId: string,
    input: CreateConsultationInput & { scheduledAt?: string; status?: string },
    actorRole: 'student' | 'admin' = 'student'
  ) {
    const resolvedType = input.type || 'Career & Life Path';
    const resolvedDate = input.date || input.scheduledAt || new Date().toISOString().slice(0, 10);
    if (!input.timeSlot) {
      throw new ConsultationHttpError(400, 'Time slot is required.');
    }

    if (input.dob) validateDobForType(input.dob, resolvedType, 'date of birth');
    if (input.partnerDob && (resolvedType.toLowerCase().includes('love') || resolvedType.toLowerCase().includes('marriage'))) {
      validateDobForType(input.partnerDob, resolvedType, 'partner date of birth');
    }
    if (input.studentPhone) validatePhone(input.studentPhone);

    const { amount: serverAmount, durationMins: serverDuration, bookingRules, blockedDates } =
      await this.resolvePricingAndRules(resolvedType, input.durationMins);

    await this.assertSlotAvailable(
      resolvedDate,
      input.timeSlot,
      serverDuration,
      bookingRules,
      blockedDates,
      undefined,
      actorRole !== 'admin',
      userId
    );

    let targetUserId = userId;
    if (actorRole === 'admin') {
      if (input.studentId && input.studentId.trim()) {
        const directUser = await prisma.user.findUnique({
          where: { id: input.studentId.trim() },
          select: { id: true },
        });
        if (directUser) targetUserId = directUser.id;
      }
      if (targetUserId === userId && input.studentEmail && input.studentEmail.trim()) {
        const normalizedEmail = input.studentEmail.trim().toLowerCase();
        let matchedUser = await prisma.user.findUnique({
          where: { email: normalizedEmail },
          select: { id: true },
        });
        if (!matchedUser) {
          let safePhone: string | null = null;
          if (input.studentPhone && input.studentPhone.trim()) {
            const existingPhone = await prisma.user.findUnique({
              where: { phoneNumber: input.studentPhone.trim() },
              select: { id: true },
            });
            if (!existingPhone) safePhone = input.studentPhone.trim();
          }
          matchedUser = await prisma.user.create({
            data: {
              email: normalizedEmail,
              fullName: input.studentName?.trim() || normalizedEmail.split('@')[0] || 'Student',
              phoneNumber: safePhone,
              role: 'student',
              onboardingCompleted: true,
            },
            select: { id: true },
          });
        }
        targetUserId = matchedUser.id;
      } else if (input.studentPhone && input.studentPhone.trim()) {
        const digits = input.studentPhone.replace(/\D/g, '');
        const tail = digits.slice(-10);
        if (tail.length >= 6) {
          const matchedByPhone = await prisma.user.findFirst({
            where: { phoneNumber: { contains: tail }, role: 'student' },
            select: { id: true },
          });
          if (matchedByPhone) targetUserId = matchedByPhone.id;
        }
      }
      if (targetUserId === userId && input.studentName && input.studentName.trim()) {
        const trimmedName = input.studentName.trim();
        let matchedByName = await prisma.user.findFirst({
          where: {
            fullName: { equals: trimmedName, mode: 'insensitive' },
            role: 'student',
          },
          select: { id: true },
        });
        if (!matchedByName) {
          matchedByName = await prisma.user.findFirst({
            where: {
              fullName: { contains: trimmedName, mode: 'insensitive' },
              role: 'student',
            },
            select: { id: true },
          });
        }
        if (matchedByName) targetUserId = matchedByName.id;
      }
    }

    const isAutoConfirm = bookingRules?.confirmationMode === 'auto';
    const finalStatus =
      actorRole === 'admin' ? input.status || 'confirmed' : isAutoConfirm ? 'confirmed' : 'pending';
    const finalAmount = actorRole === 'admin' && input.amount !== undefined ? input.amount : serverAmount;
    const finalPaymentStatus = actorRole === 'admin' ? input.paymentStatus || 'paid' : 'paid';
    const finalPaymentMethod =
      actorRole === 'admin'
        ? input.paymentMethod || (finalPaymentStatus === 'pending' ? null : 'Razorpay')
        : 'Razorpay';

    const nowIso = new Date().toISOString();
    const baseMeta = {
      bookedBy: actorRole,
      bookedAt: nowIso,
      events: [
        {
          type: 'booked',
          by: actorRole,
          at: nowIso,
        },
        ...(finalPaymentStatus === 'paid'
          ? [
              {
                type: 'paid',
                amount: finalAmount,
                method: finalPaymentMethod || 'Razorpay',
                at: nowIso,
              },
            ]
          : []),
      ],
    };

    let invoiceSnapshot: Record<string, any> = { _meta: baseMeta };
    if (finalPaymentStatus === 'paid') {
      const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { fullName: true, email: true, city: true },
      });
      const paidAt = new Date();
      const invNo = input.receiptId || `INV-${Date.now().toString().slice(-6)}`;
      invoiceSnapshot = {
        ...invoiceSnapshot,
        invoiceNo: invNo,
        dateFormatted: paidAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        billedToName: input.studentName?.trim() || targetUser?.fullName || 'Student',
        billedToEmail: targetUser?.email || '—',
        billedToAddress: input.birthPlace?.trim() || targetUser?.city || 'India',
        paymentMethod: finalPaymentMethod || 'Razorpay',
        paymentId: input.receiptId || invNo,
        placeOfSupply: 'Karnataka',
        forTitle: resolvedType,
        forSubtitle: `${serverDuration} min 1:1 consultation · ${resolvedDate}`,
        sacCode: '999293',
        amount: finalAmount,
        paidAt: paidAt.toISOString(),
      };
    }

    const created = await prisma.consultation.create({
      data: {
        userId: targetUserId,
        type: resolvedType,
        durationMins: serverDuration,
        date: resolvedDate,
        timeSlot: formatTimeRangeIST(input.timeSlot, serverDuration),
        format: input.format || 'Google Meet video call',
        language: input.language || 'English',
        bookingFor: input.bookingFor || 'Myself',
        studentName: input.studentName || null,
        dob: input.dob || null,
        birthTime: input.birthTime || null,
        birthPlace: input.birthPlace || null,
        partnerName: input.partnerName || null,
        partnerDob: input.partnerDob || null,
        notes: input.notes || null,
        amount: finalAmount,
        receiptId: input.receiptId || null,
        paymentStatus: finalPaymentStatus,
        paymentMethod: finalPaymentMethod,
        ...(invoiceSnapshot ? { invoiceSnapshot } : {}),
        meetUrl: actorRole === 'admin' ? input.meetUrl || 'https://meet.google.com/new' : 'https://meet.google.com/new',
        status: finalStatus,
      } as any,
    });
    this.releaseHold(userId);
    return created;
  }

  static async update(
    id: string,
    updates: {
      type?: string;
      durationMins?: number;
      date?: string;
      timeSlot?: string;
      format?: string;
      language?: string;
      bookingFor?: string;
      studentName?: string;
      studentPhone?: string;
      dob?: string;
      birthTime?: string;
      birthPlace?: string;
      partnerName?: string;
      partnerDob?: string;
      amount?: number;
      status?: string;
      meetUrl?: string;
      summaryWritten?: string;
      notes?: string;
      paymentStatus?: string;
      paymentMethod?: string;
      receiptId?: string;
      rating?: number;
      ratingComment?: string;
      adminNotes?: string;
    },
    actorRole: 'student' | 'admin' = 'admin',
    actorUserId?: string
  ) {
    const existing = await prisma.consultation.findUnique({ where: { id } });
    if (!existing) {
      throw new ConsultationHttpError(404, 'Consultation not found.');
    }
    if (actorRole !== 'admin' && existing.userId !== actorUserId) {
      throw new ConsultationHttpError(403, 'Forbidden: you do not have access to this consultation.');
    }

    const nextType = updates.type ?? existing.type;
    if (updates.dob) validateDobForType(updates.dob, nextType, 'date of birth');
    if (updates.partnerDob && (nextType.toLowerCase().includes('love') || nextType.toLowerCase().includes('marriage'))) {
      validateDobForType(updates.partnerDob, nextType, 'partner date of birth');
    }
    if (updates.studentPhone) validatePhone(updates.studentPhone);

    const { amount: serverAmount, durationMins: serverDuration, bookingRules, blockedDates } =
      await this.resolvePricingAndRules(nextType, updates.durationMins ?? existing.durationMins);

    let safeData: Record<string, any> = {};

    if (actorRole === 'admin') {
      const nextPayStatus = updates.paymentStatus ?? existing.paymentStatus;
      if (updates.status === 'completed' && nextPayStatus !== 'paid') {
        throw new ConsultationHttpError(400, 'Cannot mark an unpaid consultation as completed.');
      }
      const nextStatusForSummary = updates.status ?? existing.status;
      if (updates.summaryWritten !== undefined && nextStatusForSummary !== 'completed') {
        throw new ConsultationHttpError(400, 'Session summary can only be sent after the consultation is marked as completed.');
      }
      if (updates.status === 'confirmed' && existing.status === 'pending') {
        const targetDate = updates.date ?? existing.date;
        const targetSlot = updates.timeSlot ?? existing.timeSlot;
        const startMs = getSlotStartMs(targetDate, targetSlot);
        if (startMs !== null && Date.now() >= startMs) {
          throw new ConsultationHttpError(400, 'Request expired — cannot confirm a past slot. Please reschedule to a new time.');
        }
      }
      safeData = {
        ...(updates.type !== undefined ? { type: updates.type } : {}),
        ...(updates.durationMins !== undefined ? { durationMins: updates.durationMins } : {}),
        ...(updates.date !== undefined ? { date: updates.date } : {}),
        ...(updates.timeSlot !== undefined ? { timeSlot: updates.timeSlot } : {}),
        ...(updates.format !== undefined ? { format: updates.format } : {}),
        ...(updates.language !== undefined ? { language: updates.language } : {}),
        ...(updates.bookingFor !== undefined ? { bookingFor: updates.bookingFor } : {}),
        ...(updates.studentName !== undefined ? { studentName: updates.studentName } : {}),
        ...(updates.dob !== undefined ? { dob: updates.dob } : {}),
        ...(updates.birthTime !== undefined ? { birthTime: updates.birthTime } : {}),
        ...(updates.birthPlace !== undefined ? { birthPlace: updates.birthPlace } : {}),
        ...(updates.partnerName !== undefined ? { partnerName: updates.partnerName } : {}),
        ...(updates.partnerDob !== undefined ? { partnerDob: updates.partnerDob } : {}),
        ...(updates.amount !== undefined ? { amount: updates.amount } : {}),
        ...(updates.status !== undefined ? { status: updates.status } : {}),
        ...(updates.meetUrl !== undefined ? { meetUrl: updates.meetUrl } : {}),
        ...(updates.summaryWritten !== undefined ? { summaryWritten: updates.summaryWritten } : {}),
        ...(updates.notes !== undefined ? { notes: updates.notes } : {}),
        ...(updates.paymentStatus !== undefined ? { paymentStatus: updates.paymentStatus } : {}),
        ...(updates.paymentStatus === 'refunded' && existing.status !== 'completed' ? { status: 'cancelled' } : {}),
        ...(updates.paymentMethod !== undefined ? { paymentMethod: updates.paymentMethod } : {}),
        ...(updates.receiptId !== undefined ? { receiptId: updates.receiptId } : {}),
      };
    } else if (existing.paymentStatus === 'pending' && existing.status !== 'cancelled') {
      // Student completing/updating or declining an admin-booked pending-payment consultation.
      // Note: If Razorpay already captured payment (receiptId present), ALWAYS honor it even if
      // the clock crossed startMs by seconds during UPI/card checkout.
      if (updates.paymentStatus === 'paid' && !updates.receiptId) {
        const targetDate = updates.date ?? existing.date;
        const targetSlot = updates.timeSlot ?? existing.timeSlot;
        const startMs = getSlotStartMs(targetDate, targetSlot);
        if (startMs !== null && Date.now() >= startMs) {
          await prisma.consultation.update({ where: { id }, data: { status: 'expired' } });
          throw new ConsultationHttpError(400, "Slot expired. Time's up to complete payment for this consultation.");
        }
      }
      safeData = {
        ...(updates.type !== undefined ? { type: updates.type, durationMins: serverDuration, amount: serverAmount } : {}),
        ...(updates.date !== undefined ? { date: updates.date } : {}),
        ...(updates.timeSlot !== undefined ? { timeSlot: updates.timeSlot } : {}),
        ...(updates.format !== undefined ? { format: updates.format } : {}),
        ...(updates.language !== undefined ? { language: updates.language } : {}),
        ...(updates.bookingFor !== undefined ? { bookingFor: updates.bookingFor } : {}),
        ...(updates.studentName !== undefined ? { studentName: updates.studentName } : {}),
        ...(updates.dob !== undefined ? { dob: updates.dob } : {}),
        ...(updates.birthTime !== undefined ? { birthTime: updates.birthTime } : {}),
        ...(updates.birthPlace !== undefined ? { birthPlace: updates.birthPlace } : {}),
        ...(updates.partnerName !== undefined ? { partnerName: updates.partnerName } : {}),
        ...(updates.partnerDob !== undefined ? { partnerDob: updates.partnerDob } : {}),
        ...(updates.notes !== undefined ? { notes: updates.notes } : {}),
        ...(updates.status === 'cancelled' ? { status: 'cancelled' } : {}),
        ...(updates.paymentStatus === 'paid'
          ? { paymentStatus: 'paid', paymentMethod: 'Razorpay', amount: serverAmount, status: 'confirmed' }
          : {}),
        ...(updates.receiptId !== undefined ? { receiptId: updates.receiptId } : {}),
      };
    } else if (existing.status === 'completed' && updates.rating !== undefined) {
      // Student submitting a 1–5 star rating after consultation is completed
      const stars = Math.round(Number(updates.rating));
      if (!Number.isFinite(stars) || stars < 1 || stars > 5) {
        throw new ConsultationHttpError(400, 'Rating must be between 1 and 5 stars.');
      }
      safeData = {};
    } else {
      // Student rescheduling or cancelling an existing paid consultation
      if (existing.status === 'confirmed' || existing.status === 'completed' || existing.status === 'cancelled') {
        throw new ConsultationHttpError(403, 'Confirmed or completed consultations cannot be rescheduled or cancelled.');
      }
      if (updates.status !== undefined && updates.status !== 'cancelled') {
        throw new ConsultationHttpError(403, 'Students can only cancel pending consultations.');
      }
      safeData = {
        ...(updates.date !== undefined ? { date: updates.date } : {}),
        ...(updates.timeSlot !== undefined ? { timeSlot: updates.timeSlot } : {}),
        ...(updates.status === 'cancelled' ? { status: 'cancelled' } : {}),
      };
    }

    const nextDate = safeData.date ?? existing.date;
    const nextDuration = safeData.durationMins ?? existing.durationMins ?? serverDuration;
    if (safeData.timeSlot !== undefined) {
      safeData.timeSlot = formatTimeRangeIST(safeData.timeSlot, nextDuration);
    }
    const nextTimeSlot = safeData.timeSlot ?? existing.timeSlot;
    const nextStatus = safeData.status ?? existing.status;
    const slotChanged =
      nextDate !== existing.date ||
      parseTimeToMinutes(nextTimeSlot) !== parseTimeToMinutes(existing.timeSlot);
    if (nextStatus !== 'cancelled' && slotChanged) {
      await this.assertSlotAvailable(
        nextDate,
        nextTimeSlot,
        nextDuration,
        bookingRules,
        blockedDates,
        id,
        actorRole !== 'admin',
        actorUserId
      );
    }

    const existingSnap: Record<string, any> =
      (existing as any).invoiceSnapshot && typeof (existing as any).invoiceSnapshot === 'object'
        ? { ...((existing as any).invoiceSnapshot as Record<string, any>) }
        : {};
    const existingMeta: Record<string, any> =
      existingSnap._meta && typeof existingSnap._meta === 'object'
        ? { ...existingSnap._meta }
        : {
            bookedBy: existing.paymentMethod === 'Paid to Admin' ? 'admin' : 'client',
            bookedAt: existing.createdAt?.toISOString?.() || new Date().toISOString(),
            events: [
              {
                type: 'booked',
                by: existing.paymentMethod === 'Paid to Admin' ? 'admin' : 'client',
                at: existing.createdAt?.toISOString?.() || new Date().toISOString(),
              },
            ],
          };
    const nextEvents: any[] = Array.isArray(existingMeta.events) ? [...existingMeta.events] : [];
    const nowIso = new Date().toISOString();
    let snapDirty = false;

    if (slotChanged && nextStatus !== 'cancelled') {
      nextEvents.push({
        type: 'rescheduled',
        by: actorRole,
        date: nextDate,
        timeSlot: nextTimeSlot,
        at: nowIso,
      });
      snapDirty = true;
    }

    if (safeData.status === 'completed' && existing.status !== 'completed') {
      const startMin = parseTimeToMinutes(nextTimeSlot);
      const startLabel = startMin !== null ? formatMinutesTo12h(startMin) : (String(nextTimeSlot).split(/[–-]/)[0] || '').trim();
      const completedAtLabel = getCurrentISTTime12h();
      if (startLabel) {
        safeData.timeSlot = `${startLabel} – ${completedAtLabel} IST`;
      }
      existingMeta.completedAt = nowIso;
      nextEvents.push({
        type: 'completed',
        at: nowIso,
        endedAtLabel: completedAtLabel,
      });
      snapDirty = true;
    }

    if (actorRole === 'admin' && updates.adminNotes !== undefined) {
      existingMeta.adminNotes = String(updates.adminNotes);
      snapDirty = true;
    }

    if (updates.rating !== undefined && existing.status === 'completed') {
      const stars = Math.min(5, Math.max(1, Math.round(Number(updates.rating))));
      const comment = String(updates.ratingComment || '').trim();
      existingMeta.rating = { stars, comment, ratedAt: nowIso };
      nextEvents.push({
        type: 'rated',
        stars,
        comment,
        at: nowIso,
      });
      snapDirty = true;
    }

    if (safeData.paymentStatus === 'paid' && !existingSnap.invoiceNo) {
      const targetUser = await prisma.user.findUnique({
        where: { id: existing.userId },
        select: { fullName: true, email: true, city: true },
      });
      const paidAt = new Date();
      const invNo = safeData.receiptId || existing.receiptId || `INV-${String(id).slice(-6).toUpperCase()}`;
      Object.assign(existingSnap, {
        invoiceNo: invNo,
        dateFormatted: paidAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        billedToName: safeData.studentName || existing.studentName || targetUser?.fullName || 'Student',
        billedToEmail: targetUser?.email || '—',
        billedToAddress: safeData.birthPlace || existing.birthPlace || targetUser?.city || 'India',
        paymentMethod: safeData.paymentMethod || existing.paymentMethod || 'Razorpay',
        paymentId: safeData.receiptId || existing.receiptId || invNo,
        placeOfSupply: 'Karnataka',
        forTitle: nextType,
        forSubtitle: `${nextDuration} min 1:1 consultation · ${nextDate}`,
        sacCode: '999293',
        amount: safeData.amount ?? existing.amount ?? serverAmount,
        paidAt: paidAt.toISOString(),
      });
      nextEvents.push({
        type: 'paid',
        amount: safeData.amount ?? existing.amount ?? serverAmount,
        method: safeData.paymentMethod || existing.paymentMethod || 'Razorpay',
        at: paidAt.toISOString(),
      });
      snapDirty = true;
    }

    if (snapDirty) {
      existingMeta.events = nextEvents;
      existingSnap._meta = existingMeta;
      safeData.invoiceSnapshot = existingSnap;
    }

    const updated = await prisma.consultation.update({
      where: { id },
      data: safeData,
    });
    if (actorUserId) this.releaseHold(actorUserId);
    return updated;
  }

  static async getSettings() {
    return prisma.consultationSettings.findUnique({
      where: { id: 'default' },
    });
  }

  static async upsertSettings(payload: {
    weeklyHours?: unknown;
    blockedDates?: unknown;
    bookingRules?: unknown;
    categoryPrices?: unknown;
  }) {
    return prisma.consultationSettings.upsert({
      where: { id: 'default' },
      update: {
        ...(payload.weeklyHours !== undefined ? { weeklyHours: payload.weeklyHours as any } : {}),
        ...(payload.blockedDates !== undefined ? { blockedDates: payload.blockedDates as any } : {}),
        ...(payload.bookingRules !== undefined ? { bookingRules: payload.bookingRules as any } : {}),
        ...(payload.categoryPrices !== undefined ? { categoryPrices: payload.categoryPrices as any } : {}),
      },
      create: {
        id: 'default',
        weeklyHours: (payload.weeklyHours as any) ?? null,
        blockedDates: (payload.blockedDates as any) ?? null,
        bookingRules: (payload.bookingRules as any) ?? null,
        categoryPrices: (payload.categoryPrices as any) ?? null,
      },
    });
  }

  static async deleteConsultation(
    id: string,
    actorRole: 'student' | 'admin' = 'student',
    actorUserId?: string
  ) {
    const existing = await prisma.consultation.findUnique({ where: { id } });
    if (!existing) {
      throw new ConsultationHttpError(404, 'Consultation not found.');
    }
    if (actorRole !== 'admin' && existing.userId !== actorUserId) {
      throw new ConsultationHttpError(403, 'Forbidden: you do not have access to this consultation.');
    }
    if (
      actorRole !== 'admin' &&
      existing.status !== 'expired' &&
      !(existing.paymentStatus === 'pending' && existing.status === 'cancelled')
    ) {
      throw new ConsultationHttpError(403, 'Only expired or declined pending consultations can be deleted.');
    }
    return prisma.consultation.delete({ where: { id } });
  }

  static async getBookedSlots(date?: string) {
    await this.expirePastUnpaidConsultations();
    this.purgeExpiredHolds();
    const [consultSlots, liveClasses] = await Promise.all([
      prisma.consultation.findMany({
        where: {
          ...(date ? { date } : {}),
          status: { notIn: ['cancelled', 'expired', 'completed'] },
        },
        select: {
          date: true,
          timeSlot: true,
          durationMins: true,
        },
      }),
      prisma.liveClass.findMany({
        where: {
          ...(date ? { date } : {}),
          status: { in: ['upcoming', 'live'] },
        },
        select: {
          date: true,
          startTime: true,
          endTime: true,
        },
      }),
    ]);

    const lcSlots = liveClasses.map((lc) => {
      const s = parseTimeToMinutes(lc.startTime);
      const e = parseTimeToMinutes(lc.endTime);
      const dur = s !== null && e !== null && e > s ? e - s : 60;
      return { date: lc.date, timeSlot: lc.startTime, durationMins: dur };
    });

    const holdSlots = Array.from(this.slotHolds.values())
      .filter((h) => !date || h.date === date)
      .map((h) => ({ date: h.date, timeSlot: h.timeSlot, durationMins: h.durationMins }));

    return [...consultSlots, ...lcSlots, ...holdSlots];
  }
}
