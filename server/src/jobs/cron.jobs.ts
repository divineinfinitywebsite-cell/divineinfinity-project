import { db } from '../config/db.config';
import { HoroscopesService } from '../modules/horoscopes/horoscopes.service';
import { LiveClassesService } from '../modules/live-classes/liveClasses.service';
import { WhatsAppService } from '../services/whatsapp.service';

/**
 * Calculates milliseconds remaining until 12:00:00 AM IST (Asia/Kolkata).
 * Adds 1000ms buffer so execution occurs safely inside the new calendar day.
 */
function getMsUntilNextMidnightIst(): number {
  const now = new Date();
  const istFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hourCycle: 'h23',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  });
  const parts = istFormatter.formatToParts(now);
  const h = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
  const m = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
  const s = parseInt(parts.find((p) => p.type === 'second')?.value || '0', 10);
  const secondsPastMidnight = h * 3600 + m * 60 + s;
  const secondsUntilMidnight = 86400 - secondsPastMidnight;
  return Math.max(1000, secondsUntilMidnight * 1000 + 1000);
}

export class CronJobs {
  static init() {
    // Run maintenance every hour (demo log)
    setInterval(() => {
      this.checkExpiredEnrollments();
    }, 3600000);

    // 1. Run horoscope auto-promotion immediately upon server boot
    HoroscopesService.promoteDueScheduledHoroscopes().catch((err) =>
      console.error('[CRON] Initial horoscope promotion failed:', err)
    );

    // 2. Schedule exact midnight IST transition timer
    this.scheduleMidnightPromotion();

    // 3. Fallback recurring safety check every 1 minute
    setInterval(() => {
      HoroscopesService.promoteDueScheduledHoroscopes().catch((err) =>
        console.error('[CRON] Periodic 1-min horoscope promotion failed:', err)
      );
    }, 60000);

    // 4. Check due Live Class reminders every 5 minutes
    setInterval(() => {
      this.checkDueLiveClassReminders();
    }, 300000);
  }

  static async checkDueLiveClassReminders() {
    try {
      const classes = await LiveClassesService.listClasses();
      const now = new Date();
      for (const c of classes) {
        if (c.status === 'upcoming' && c.date) {
          // Check if class starts today
          const classDateStr = c.date;
          const todayStr = now.toISOString().split('T')[0];
          if (classDateStr === todayStr && c.reminder1Hour) {
            console.log(`[LiveClassScheduler] Checked upcoming session: "${c.title}" on ${c.date} at ${c.timeDisplay}`);
          }
        }
      }
    } catch (err) {
      console.error('[LiveClassScheduler Error]', err);
    }
  }

  static scheduleMidnightPromotion() {
    const msUntilMidnight = getMsUntilNextMidnightIst();
    const secUntil = Math.round(msUntilMidnight / 1000);
    console.log(`[HoroscopeScheduler] Scheduled exact midnight IST promotion timer (triggers in ${secUntil}s / ~${(secUntil / 3600).toFixed(2)}h)`);

    setTimeout(() => {
      console.log('[HoroscopeScheduler] 🕛 12:00 AM IST arrived! Promoting scheduled horoscopes to LIVE...');
      HoroscopesService.promoteDueScheduledHoroscopes()
        .then((count) => {
          console.log(`[HoroscopeScheduler] Successfully transitioned ${count} post(s) to LIVE at midnight IST.`);
        })
        .catch((err) => console.error('[HoroscopeScheduler] Midnight promotion error:', err))
        .finally(() => {
          // Re-arm for the following day's midnight
          this.scheduleMidnightPromotion();
        });
    }, msUntilMidnight);
  }

  static checkExpiredEnrollments() {
    const now = new Date().toISOString();
    for (const [id, enr] of db.enrollments.entries()) {
      if (enr.expiresAt && enr.expiresAt < now && enr.status === 'active') {
        enr.status = 'expired';
        db.enrollments.set(id, enr);
        console.log(`[JOB] Expired enrollment: ${id}`);
      }
    }
  }
}
