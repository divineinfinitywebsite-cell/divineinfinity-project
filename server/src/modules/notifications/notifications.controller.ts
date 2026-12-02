import type { Request, Response } from 'express';
import { NotificationsService } from './notifications.service';
import { ENV } from '../../config/env.config';
import { EmailService } from '../../services/email.service';
import { prisma } from '../../config/prisma';

export class NotificationsController {
  static async list(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const data = NotificationsService.getUserNotifications(userId);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  static async markRead(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updated = NotificationsService.markRead(id as string);
      res.status(200).json({ success: true, data: updated });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async getSupportConfig(_req: Request, res: Response): Promise<void> {
    res.status(200).json({
      success: true,
      data: { adminEmail: ENV.ADMIN_EMAIL },
    });
  }

  static async submitSupportHelp(req: Request, res: Response): Promise<void> {
    try {
      const { category, subject, message, pageUrl } = req.body as {
        category?: string;
        subject?: string;
        message?: string;
        pageUrl?: string;
      };

      if (!category?.trim() || !subject?.trim() || !message?.trim()) {
        res.status(400).json({
          success: false,
          error: 'Category, subject, and message are required.',
        });
        return;
      }

      const userId = req.user!.id;
      const userRecord = await prisma.user
        .findUnique({
          where: { id: userId },
          select: { fullName: true, email: true },
        })
        .catch(() => null);

      const studentName = userRecord?.fullName || 'Student';
      const studentEmail = userRecord?.email || req.user!.email;
      const ticketId = `SUP-${Math.floor(1000 + Math.random() * 9000)}`;

      const emailResult = await EmailService.sendSupportTicketEmails({
        ticketId,
        studentName,
        studentEmail,
        category: category.trim(),
        subject: subject.trim(),
        message: message.trim(),
        pageUrl: pageUrl?.trim(),
      });

      res.status(200).json({
        success: true,
        data: {
          ticketId,
          adminEmail: emailResult.adminEmail,
          simulated: emailResult.simulated,
          studentEmail,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Failed to send help request' });
    }
  }
}
