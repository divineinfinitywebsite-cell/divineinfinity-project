import { Router, Request, Response } from 'express';
import { ENV } from '../../config/env.config';
import { LiveClassesService } from '../live-classes/liveClasses.service';

const router = Router();

/**
 * GET /api/v1/whatsapp/webhook
 * Verification endpoint for Meta WhatsApp Cloud API Webhook configuration
 */
router.get('/webhook', (req: Request, res: Response) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === ENV.WHATSAPP_VERIFY_TOKEN) {
    console.log('[WhatsApp Webhook] Successfully verified by Meta challenge handshake');
    return res.status(200).send(challenge);
  }

  console.warn('[WhatsApp Webhook] Verification token mismatch:', { received: token, expected: ENV.WHATSAPP_VERIFY_TOKEN });
  return res.sendStatus(403);
});

/**
 * POST /api/v1/whatsapp/webhook
 * Receives incoming interactive button clicks and messages from students
 */
router.post('/webhook', (req: Request, res: Response) => {
  try {
    const entry = req.body?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;
    const message = value?.messages?.[0];

    // Check if the student clicked an interactive Quick-Reply rating button
    if (message?.type === 'interactive' && message.interactive?.button_reply) {
      const buttonId = message.interactive.button_reply.id; // e.g. "fb_lc-1_5"
      const buttonTitle = message.interactive.button_reply.title;
      const studentPhone = message.from;

      console.log(`[WhatsApp Webhook] Student +${studentPhone} tapped: "${buttonTitle}" (ID: ${buttonId})`);

      // Parse buttonId e.g. "fb_<classId>_<rating>"
      if (buttonId.startsWith('fb_')) {
        const parts = buttonId.split('_');
        const classId = parts[1];
        const ratingCode = parts[2];
        const numericRating = ratingCode === '5' ? 5 : ratingCode === '4' ? 4 : 3;

        LiveClassesService.recordFeedback({
          classId,
          studentPhone,
          rating: numericRating,
          feedbackText: buttonTitle,
        });
      }
    }

    // Always acknowledge 200 OK immediately to Meta
    return res.status(200).json({ status: 'received' });
  } catch (err: any) {
    console.error('[WhatsApp Webhook Error]', err);
    return res.status(200).json({ status: 'error_logged' });
  }
});

export const whatsappRoutes = router;
