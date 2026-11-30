import { Resend } from 'resend';
import { ENV } from '../config/env.config';

// Lazy initialize Resend client only if API key is present
const resend = ENV.RESEND_API_KEY ? new Resend(ENV.RESEND_API_KEY) : null;

export interface LiveClassEmailPayload {
  to: string | string[];
  studentName?: string;
  classTitle: string;
  courseName?: string;
  description?: string;
  date: string;
  timeDisplay: string;
  meetingUrl: string;
}

export class EmailService {
  /**
   * Generates a Google Calendar "Add to Calendar" link
   */
  private static generateGoogleCalendarUrl(
    title: string,
    description: string,
    dateStr: string,
    timeStr: string,
    locationUrl: string
  ): string {
    const text = encodeURIComponent(title);
    const details = encodeURIComponent(
      `${description || 'Live class with Teejaswinni'}\n\nJoin Meeting: ${locationUrl}`
    );
    const location = encodeURIComponent(locationUrl);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&details=${details}&location=${location}`;
  }

  /**
   * Dispatches a Live Class Invitation email via Resend
   */
  static async sendLiveClassInvite(payload: LiveClassEmailPayload): Promise<{
    success: boolean;
    id?: string;
    simulated?: boolean;
    error?: string;
  }> {
    const { to, studentName = 'Student', classTitle, courseName = 'Numerology Foundations', description, date, timeDisplay, meetingUrl } = payload;
    const calendarUrl = this.generateGoogleCalendarUrl(classTitle, description || '', date, timeDisplay, meetingUrl);

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #1e1742; color: #f3eefb; margin: 0; padding: 24px 0; }
    .container { max-width: 580px; margin: 0 auto; background: linear-gradient(135deg, #271f54 0%, #3a2468 100%); border-radius: 16px; border: 1px solid rgba(253, 217, 163, 0.35); overflow: hidden; padding: 32px; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }
    .header { text-align: center; padding-bottom: 24px; border-bottom: 1px solid rgba(255,255,255,0.12); }
    .brand { font-size: 20px; font-weight: bold; color: #fdd9a3; letter-spacing: 1.5px; text-transform: uppercase; margin: 0; }
    .title { font-size: 26px; color: #f7d2a0; margin: 20px 0 8px; font-weight: normal; }
    .badge { display: inline-block; background-color: rgba(253, 217, 163, 0.15); color: #fdd9a3; border: 1px solid #fdd9a3; border-radius: 999px; padding: 4px 14px; font-size: 13px; font-weight: 600; margin-bottom: 16px; }
    .details-box { background: rgba(255,255,255,0.05); border-radius: 12px; padding: 18px; margin: 24px 0; border: 1px solid rgba(255,255,255,0.1); }
    .detail-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14.5px; }
    .detail-row:last-child { margin-bottom: 0; }
    .btn { display: block; text-align: center; background-color: #fdd9a3; color: #3a2468 !important; text-decoration: none; font-weight: bold; font-size: 16px; padding: 14px 28px; border-radius: 999px; margin: 28px 0 16px; box-shadow: 0 4px 16px rgba(253, 217, 163, 0.3); }
    .calendar-btn { display: block; text-align: center; background: transparent; color: #fdd9a3 !important; text-decoration: none; font-size: 14px; padding: 10px 20px; border: 1px solid rgba(253, 217, 163, 0.6); border-radius: 999px; }
    .footer { text-align: center; margin-top: 32px; font-size: 12.5px; color: #b9addb; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <p class="brand">Diviine Infinity</p>
      <span class="badge">${courseName}</span>
      <h1 class="title">${classTitle}</h1>
      <p style="color: #b9addb; font-size: 15px; margin: 0;">${description || 'Join us for this interactive live session.'}</p>
    </div>

    <div class="details-box">
      <div style="margin-bottom: 10px;">
        <strong style="color: #fdd9a3;">📅 Date:</strong> <span style="color: #ffffff;">${date}</span>
      </div>
      <div style="margin-bottom: 10px;">
        <strong style="color: #fdd9a3;">⏰ Time:</strong> <span style="color: #ffffff;">${timeDisplay} (IST)</span>
      </div>
      <div>
        <strong style="color: #fdd9a3;">👤 Instructor:</strong> <span style="color: #ffffff;">Teejaswinni</span>
      </div>
    </div>

    <a href="${meetingUrl}" target="_blank" class="btn">🚀 Join Live Class</a>
    <a href="${calendarUrl}" target="_blank" class="calendar-btn">🗓️ Add to Google Calendar</a>

    <div class="footer">
      <p>Namaste ${studentName}, we look forward to seeing you live in class!</p>
      <p>© 2026 Diviine Infinity Numerology Academy</p>
    </div>
  </div>
</body>
</html>
    `;

    // 1. If Resend client is configured with valid API key, send live email
    if (resend) {
      try {
        const recipients = Array.isArray(to) ? to : [to];
        const res = await resend.emails.send({
          from: ENV.EMAIL_FROM,
          to: recipients,
          subject: `Live Class Invite: ${classTitle} (${date})`,
          html,
        });

        console.log(`[Resend Email] Successfully sent invitation for "${classTitle}" to:`, recipients);
        return { success: true, id: res.data?.id };
      } catch (err: any) {
        console.error('[Resend Email Error]', err?.message || err);
        return { success: false, error: err?.message || 'Failed to dispatch email' };
      }
    }

    // 2. Simulated/Mock mode if RESEND_API_KEY is not yet populated
    console.log(`[Resend Email Service (Simulated Mode)] Dispatched invite for "${classTitle}" to:`, to);
    return {
      success: true,
      simulated: true,
      id: `sim-resend-${Date.now()}`,
    };
  }

  /**
   * Dispatches a Live Class Reminder email
   */
  static async sendLiveClassReminder(payload: {
    to: string | string[];
    studentName?: string;
    classTitle: string;
    date: string;
    timeDisplay: string;
    meetingUrl: string;
    reminderType: '1day' | '1hour';
  }): Promise<{ success: boolean; id?: string; simulated?: boolean }> {
    const { to, studentName = 'Student', classTitle, timeDisplay, meetingUrl, reminderType } = payload;
    const timeNotice = reminderType === '1hour' ? 'starts in 1 hour' : 'is tomorrow';

    const html = `
<!DOCTYPE html>
<html>
<body style="font-family: sans-serif; background-color: #1e1742; color: #f3eefb; padding: 24px;">
  <div style="max-width: 520px; margin: 0 auto; background: #271f54; border-radius: 12px; padding: 24px; border: 1px solid #fdd9a3;">
    <h2 style="color: #fdd9a3; margin-top: 0;">Live Class Reminder: ${classTitle}</h2>
    <p>Namaste ${studentName},</p>
    <p>This is a quick reminder that your live session <strong>${classTitle}</strong> ${timeNotice} at <strong>${timeDisplay} (IST)</strong>.</p>
    <p style="margin: 24px 0;">
      <a href="${meetingUrl}" style="background-color: #fdd9a3; color: #3a2468; padding: 12px 24px; border-radius: 999px; text-decoration: none; font-weight: bold; display: inline-block;">
        Join Class Now
      </a>
    </p>
    <p style="color: #b9addb; font-size: 13px;">See you in class!<br/>– Teejaswinni, Diviine Infinity</p>
  </div>
</body>
</html>
    `;

    if (resend) {
      try {
        const recipients = Array.isArray(to) ? to : [to];
        const res = await resend.emails.send({
          from: ENV.EMAIL_FROM,
          to: recipients,
          subject: `Reminder: Live Class "${classTitle}" ${timeNotice}`,
          html,
        });
        return { success: true, id: res.data?.id };
      } catch (err: any) {
        console.error('[Resend Reminder Error]', err);
        return { success: false };
      }
    }

    console.log(`[Resend Email (Simulated)] Reminder sent for "${classTitle}" (${timeNotice}) to:`, to);
    return { success: true, simulated: true, id: `sim-remind-${Date.now()}` };
  }
}
