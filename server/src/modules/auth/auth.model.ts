import type { User } from '@divine/types';
import { db } from '../../config/db.config';
import { prisma } from '../../config/prisma';

export type UserRecord = User & { passwordHash: string };

export function normalizePhone(phone?: string | null): string | undefined {
  if (!phone) return undefined;
  const cleaned = phone.replace(/[\s\-()]/g, '').trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

function mapPrismaUserToRecord(pUser: {
  id: string;
  email: string;
  passwordHash: string | null;
  fullName: string;
  phoneNumber: string | null;
  role: 'admin' | 'student' | 'instructor';
  avatarUrl: string | null;
  dateOfBirth: string | null;
  birthTime: string | null;
  gender: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
  preferredLanguage: string | null;
  notifyClasses: boolean;
  notifyConsultations: boolean;
  notifyUpdates: boolean;
  goals: string[];
  onboardingCompleted: boolean;
  onboardingSkipped: boolean;
  isBlocked: boolean;
  createdAt: Date;
  updatedAt: Date;
}): UserRecord {
  return {
    id: pUser.id,
    email: pUser.email,
    fullName: pUser.fullName,
    phoneNumber: pUser.phoneNumber ?? undefined,
    role: pUser.role,
    avatarUrl: pUser.avatarUrl ?? undefined,
    dateOfBirth: pUser.dateOfBirth ?? undefined,
    birthTime: pUser.birthTime ?? undefined,
    gender: pUser.gender ?? undefined,
    city: pUser.city ?? undefined,
    state: pUser.state ?? undefined,
    pinCode: pUser.pinCode ?? undefined,
    preferredLanguage: pUser.preferredLanguage ?? undefined,
    notifyClasses: pUser.notifyClasses,
    notifyConsultations: pUser.notifyConsultations,
    notifyUpdates: pUser.notifyUpdates,
    goals: pUser.goals ?? [],
    onboardingCompleted: pUser.onboardingCompleted,
    onboardingSkipped: pUser.onboardingSkipped,
    isBlocked: pUser.isBlocked,
    createdAt: pUser.createdAt.toISOString(),
    updatedAt: pUser.updatedAt.toISOString(),
    passwordHash: pUser.passwordHash ?? '',
  };
}

export class AuthModel {
  static async findByEmail(email: string): Promise<UserRecord | undefined> {
    const normalized = email.trim().toLowerCase();

    // 1. Check PostgreSQL via Prisma first so Supabase-registered students are recognized
    try {
      const prismaUser = await prisma.user.findFirst({
        where: {
          email: {
            equals: normalized,
            mode: 'insensitive',
          },
        },
      });

      if (prismaUser) {
        const record = mapPrismaUserToRecord(prismaUser);
        db.users.set(record.id, record);
        return record;
      }
    } catch (err) {
      console.warn('[AuthModel] Prisma findByEmail fallback to in-memory store:', (err as Error).message);
    }

    // 2. Fallback to in-memory store
    for (const user of db.users.values()) {
      if (user.email.toLowerCase() === normalized) {
        return user;
      }
    }
    return undefined;
  }

  static async findById(id: string): Promise<UserRecord | undefined> {
    const cached = db.users.get(id);
    if (cached) return cached;

    try {
      const prismaUser = await prisma.user.findUnique({ where: { id } });
      if (prismaUser) {
        const record = mapPrismaUserToRecord(prismaUser);
        db.users.set(record.id, record);
        return record;
      }
    } catch (err) {
      console.warn('[AuthModel] Prisma findById fallback:', (err as Error).message);
    }

    return undefined;
  }

  static async create(user: UserRecord): Promise<UserRecord> {
    db.users.set(user.id, user);

    try {
      const created = await prisma.user.upsert({
        where: { email: user.email.toLowerCase() },
        update: {
          fullName: user.fullName,
          phoneNumber: user.phoneNumber,
          avatarUrl: user.avatarUrl,
          ...(user.dateOfBirth ? { dateOfBirth: user.dateOfBirth } : {}),
        },
        create: {
          id: user.id,
          email: user.email.toLowerCase(),
          passwordHash: user.passwordHash || null,
          fullName: user.fullName,
          phoneNumber: user.phoneNumber ?? null,
          role: user.role,
          avatarUrl: user.avatarUrl ?? null,
          dateOfBirth: user.dateOfBirth ?? null,
          gender: user.gender ?? null,
          city: user.city ?? null,
          state: user.state ?? null,
          pinCode: user.pinCode ?? null,
          goals: user.goals ?? [],
          onboardingCompleted: Boolean(user.onboardingCompleted),
          onboardingSkipped: Boolean(user.onboardingSkipped),
          isBlocked: user.isBlocked,
        },
      });
      const synced = mapPrismaUserToRecord(created);
      db.users.set(synced.id, synced);
      return synced;
    } catch (err) {
      console.warn('[AuthModel] Prisma create fallback to in-memory store:', (err as Error).message);
      return user;
    }
  }

  /**
   * Finds or creates a student user authenticated via Google OAuth
   */
  static async upsertGoogleStudent(input: {
    email: string;
    fullName: string;
    avatarUrl?: string;
  }): Promise<UserRecord> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.findByEmail(normalizedEmail);

    if (existing) {
      // Update avatar/name cleanly (prefer incoming Google avatarUrl if supplied)
      const updatedRecord: UserRecord = {
        ...existing,
        fullName: existing.fullName || input.fullName,
        avatarUrl: input.avatarUrl || existing.avatarUrl,
        updatedAt: new Date().toISOString(),
      };
      db.users.set(updatedRecord.id, updatedRecord);

      try {
        await prisma.user.update({
          where: { id: existing.id },
          data: {
            fullName: updatedRecord.fullName,
            avatarUrl: updatedRecord.avatarUrl ?? null,
          },
        });
      } catch {
        // Non-fatal if in-memory only user
      }

      return updatedRecord;
    }

    // Create new verified student account
    const nowIso = new Date().toISOString();
    const newRecord: UserRecord = {
      id: `user-student-${Date.now()}`,
      email: normalizedEmail,
      fullName: input.fullName,
      role: 'student',
      avatarUrl: input.avatarUrl,
      isBlocked: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      passwordHash: '',
    };

    return this.create(newRecord);
  }

  /**
   * Persists "A little about you" onboarding answers or skip status into PostgreSQL
   */
  static async updateOnboarding(
    userId: string,
    input: {
      fullName?: string;
      phoneNumber?: string;
      avatarUrl?: string;
      gender?: string;
      city?: string;
      state?: string;
      pinCode?: string;
      dateOfBirth?: string;
      birthTime?: string;
      preferredLanguage?: string;
      notifyClasses?: boolean;
      notifyConsultations?: boolean;
      notifyUpdates?: boolean;
      goals?: string[];
      skipped?: boolean;
    }
  ): Promise<UserRecord | undefined> {
    const existing = await this.findById(userId);
    if (!existing) return undefined;

    const isSkipped = Boolean(input.skipped);
    const updatedRecord: UserRecord = {
      ...existing,
      ...(input.fullName !== undefined && input.fullName.trim()
        ? { fullName: input.fullName.trim() }
        : {}),
      ...(input.phoneNumber !== undefined ? { phoneNumber: input.phoneNumber || undefined } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl || undefined } : {}),
      ...(input.gender !== undefined ? { gender: input.gender || undefined } : {}),
      ...(input.city !== undefined ? { city: input.city || undefined } : {}),
      ...(input.state !== undefined ? { state: input.state || undefined } : {}),
      ...(input.pinCode !== undefined ? { pinCode: input.pinCode || undefined } : {}),
      ...(input.dateOfBirth !== undefined ? { dateOfBirth: input.dateOfBirth || undefined } : {}),
      ...(input.birthTime !== undefined ? { birthTime: input.birthTime || undefined } : {}),
      ...(input.preferredLanguage !== undefined
        ? { preferredLanguage: input.preferredLanguage || undefined }
        : {}),
      ...(input.notifyClasses !== undefined ? { notifyClasses: input.notifyClasses } : {}),
      ...(input.notifyConsultations !== undefined
        ? { notifyConsultations: input.notifyConsultations }
        : {}),
      ...(input.notifyUpdates !== undefined ? { notifyUpdates: input.notifyUpdates } : {}),
      ...(input.goals !== undefined ? { goals: input.goals } : {}),
      onboardingCompleted: isSkipped ? existing.onboardingCompleted : true,
      onboardingSkipped: isSkipped ? true : false,
      updatedAt: new Date().toISOString(),
    };
    db.users.set(updatedRecord.id, updatedRecord);

    try {
      const prismaUpdated = await prisma.user.update({
        where: { id: existing.id },
        data: {
          ...(input.fullName !== undefined && input.fullName.trim()
            ? { fullName: input.fullName.trim() }
            : {}),
          ...(input.phoneNumber !== undefined ? { phoneNumber: input.phoneNumber || null } : {}),
          ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl || null } : {}),
          ...(input.gender !== undefined ? { gender: input.gender || null } : {}),
          ...(input.city !== undefined ? { city: input.city || null } : {}),
          ...(input.state !== undefined ? { state: input.state || null } : {}),
          ...(input.pinCode !== undefined ? { pinCode: input.pinCode || null } : {}),
          ...(input.dateOfBirth !== undefined ? { dateOfBirth: input.dateOfBirth || null } : {}),
          ...(input.birthTime !== undefined ? { birthTime: input.birthTime || null } : {}),
          ...(input.preferredLanguage !== undefined
            ? { preferredLanguage: input.preferredLanguage || null }
            : {}),
          ...(input.notifyClasses !== undefined ? { notifyClasses: input.notifyClasses } : {}),
          ...(input.notifyConsultations !== undefined
            ? { notifyConsultations: input.notifyConsultations }
            : {}),
          ...(input.notifyUpdates !== undefined ? { notifyUpdates: input.notifyUpdates } : {}),
          ...(input.goals !== undefined ? { goals: input.goals } : {}),
          onboardingCompleted: updatedRecord.onboardingCompleted,
          onboardingSkipped: updatedRecord.onboardingSkipped,
        },
      });
      const synced = mapPrismaUserToRecord(prismaUpdated);
      db.users.set(synced.id, synced);
      return synced;
    } catch (err) {
      console.warn('[AuthModel] Prisma updateOnboarding fallback:', (err as Error).message);
      return updatedRecord;
    }
  }

  static async findByPhone(phoneNumber: string): Promise<UserRecord | undefined> {
    const normalized = normalizePhone(phoneNumber);
    if (!normalized) return undefined;

    try {
      const pUser = await prisma.user.findFirst({
        where: { phoneNumber: normalized },
      });
      if (pUser) {
        const rec = mapPrismaUserToRecord(pUser);
        db.users.set(rec.id, rec);
        return rec;
      }
    } catch {
      // Fallback to in-memory
    }

    for (const user of db.users.values()) {
      if (normalizePhone(user.phoneNumber) === normalized) {
        return user;
      }
    }
    return undefined;
  }

  static async deleteAccountPermanently(userId: string): Promise<boolean> {
    const existing = await this.findById(userId);
    if (!existing) return false;

    try {
      await prisma.$transaction([
        prisma.lessonProgress.deleteMany({ where: { userId } }),
        prisma.certificate.deleteMany({ where: { userId } }),
        prisma.consultation.deleteMany({ where: { userId } }),
        prisma.enrollment.deleteMany({ where: { userId } }),
        prisma.order.deleteMany({ where: { userId } }),
        prisma.user.delete({ where: { id: userId } }),
      ]);
    } catch (err) {
      console.warn('[AuthModel] Prisma deleteAccountPermanently fallback:', (err as Error).message);
    }

    db.users.delete(userId);
    return true;
  }
}
