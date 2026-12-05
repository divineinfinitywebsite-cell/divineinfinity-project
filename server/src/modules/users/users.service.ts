import { prisma } from '../../config/prisma';
import type { Role } from '@divine/types';

export class UsersService {
  static async getAllStudents() {
    return prisma.user.findMany({
      where: { role: 'student' },
      include: {
        enrollments: {
          include: {
            course: { select: { id: true, title: true } },
          },
        },
        orders: {
          orderBy: { createdAt: 'desc' },
        },
        certificates: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getAllUsers() {
    return prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getUserProfile(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        enrollments: {
          include: { course: { select: { id: true, title: true } } },
        },
        certificates: true,
        orders: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!user) throw new Error('User not found');

    const completed = user.enrollments.filter((e) => e.progressPct >= 100);
    return {
      ...user,
      enrolledCourseCount: user.enrollments.length,
      completedCourseCount: completed.length,
      certificatesEarned: user.certificates.length,
    };
  }

  static async toggleBlockUser(id: string, isBlocked: boolean) {
    return prisma.user.update({
      where: { id },
      data: { isBlocked },
    });
  }

  static async updateRole(id: string, role: Role) {
    return prisma.user.update({
      where: { id },
      data: { role },
    });
  }
}
