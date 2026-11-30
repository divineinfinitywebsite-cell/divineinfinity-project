import { ENV } from '../config/env.config';

export interface WhatsAppReminderPayload {
  phone: string;
  studentName?: string;
  classTitle: string;
  date: string;
  timeDisplay: string;
  meetingUrl: string;
  reminderType?: '1day' | '1hour' | 'manual';
}

export interface WhatsAppFeedbackPayload {
  phone: string;
  studentName?: string;
  classTitle: string;
  classId: string;
}

export class WhatsAppService {
  /**
   * Helper to format phone number to E.164 without '+' or leading zeros
   */
  private static sanitizePhoneNumber(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) {
      return `91${digits}`; // Default to India (+91)
    }
    return digits;
  }

  /**
   * Sends a Live Class WhatsApp Reminder
   */
  static async sendClassReminder(payload: WhatsAppReminderPayload): Promise<{
    success: boolean;
    messageId?: string;
    simulated?: boolean;
    error?: string;
  }> {
    const {
      phone,
      studentName = 'Student',
      classTitle,
      date,
      timeDisplay,
      meetingUrl,
      reminderType = '1hour',
    } = payload;

    const formattedPhone = this.sanitizePhoneNumber(phone);
    const messageText = `Namaste ${studentName},\nReminder: “${classTitle}” is on ${date} at ${timeDisplay} (IST).\nJoin here: ${meetingUrl}\n– Teejaswinni, Diviine Infinity`;

    // 1. If Meta WhatsApp Cloud API credentials are set, send live HTTP request
    if (ENV.WHATSAPP_PHONE_NUMBER_ID && ENV.WHATSAPP_ACCESS_TOKEN) {
      try {
        const response = await fetch(
          `https://graph.facebook.com/v21.0/${ENV.WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${ENV.WHATSAPP_ACCESS_TOKEN}`,
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              recipient_type: 'individual',
              to: formattedPhone,
              type: 'text',
              text: { preview_url: true, body: messageText },
            }),
          }
        );

        const data: any = await response.json();
        if (!response.ok) {
          throw new Error(data?.error?.message || 'Meta WhatsApp API returned an error');
        }

        const messageId = data?.messages?.[0]?.id;
        console.log(`[WhatsApp Live] Reminder sent to ${formattedPhone} (MsgID: ${messageId})`);
        return { success: true, messageId };
      } catch (err: any) {
        console.error('[WhatsApp API Error]', err?.message || err);
        return { success: false, error: err?.message };
      }
    }

    // 2. Simulated Mode (when live number is not yet connected)
    console.log(`[WhatsApp (Ready for Phone Number)] Dispatched reminder to +${formattedPhone}:`);
    console.log(`--------------------------------------------------`);
    console.log(messageText);
    console.log(`--------------------------------------------------`);

    return {
      success: true,
      simulated: true,
      messageId: `sim-wa-${Date.now()}`,
    };
  }

  /**
   * Sends an Interactive One-Tap Feedback Rating Message after class
   */
  static async sendClassFeedbackRequest(payload: WhatsAppFeedbackPayload): Promise<{
    success: boolean;
    messageId?: string;
    simulated?: boolean;
  }> {
    const { phone, studentName = 'Student', classTitle, classId } = payload;
    const formattedPhone = this.sanitizePhoneNumber(phone);

    const interactiveBody = `Namaste ${studentName},\nThank you for attending today's live class: “${classTitle}” with Teejaswinni!\n\nHow was your learning experience today? Tap below to share:`;

    if (ENV.WHATSAPP_PHONE_NUMBER_ID && ENV.WHATSAPP_ACCESS_TOKEN) {
      try {
        const response = await fetch(
          `https://graph.facebook.com/v21.0/${ENV.WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${ENV.WHATSAPP_ACCESS_TOKEN}`,
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              recipient_type: 'individual',
              to: formattedPhone,
              type: 'interactive',
              interactive: {
                type: 'button',
                body: { text: interactiveBody },
                action: {
                  buttons: [
                    { type: 'reply', reply: { id: `fb_${classId}_5`, title: '⭐⭐⭐⭐⭐ Loved it!' } },
                    { type: 'reply', reply: { id: `fb_${classId}_4`, title: '👍 Good & clear' } },
                    { type: 'reply', reply: { id: `fb_${classId}_doubts`, title: '💬 Have doubts' } },
                  ],
                },
              },
            }),
          }
        );

        const data: any = await response.json();
        return { success: true, messageId: data?.messages?.[0]?.id };
      } catch (err) {
        console.error('[WhatsApp Feedback Error]', err);
        return { success: false };
      }
    }

    // Simulated interactive feedback request
    console.log(`[WhatsApp (Ready for Phone Number)] Sent 1-Tap Feedback Request to +${formattedPhone} for class "${classTitle}"`);
    return {
      success: true,
      simulated: true,
      messageId: `sim-wa-fb-${Date.now()}`,
    };
  }
}
