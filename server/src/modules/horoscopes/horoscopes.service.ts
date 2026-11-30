import { prisma } from '../../config/prisma';

export interface UpsertHoroscopeInput {
  forecastKey: string;
  signId: string;
  period: string;
  targetDate: string;
  status: string;
  overview?: string;
  career?: string;
  love?: string;
  finance?: string;
  luckyNumber?: string;
  luckyColor?: string;
  luckyDirection?: string;
  luckyTime?: string;
}

export class HoroscopesService {
  /**
   * Automatically promote Scheduled horoscopes to Live when their scheduled target date arrives (12:00 AM IST)
   */
  public static async promoteDueScheduledHoroscopes(): Promise<number> {
    try {
      // Current date formatted in Indian Standard Time (IST) YYYY-MM-DD
      const istDate = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());

      const res = await prisma.horoscope.updateMany({
        where: {
          status: 'Scheduled',
          targetDate: {
            lte: istDate,
          },
        },
        data: {
          status: 'Live',
        },
      });

      if (res.count > 0) {
        console.log(`[HoroscopeScheduler] Promoted ${res.count} scheduled horoscope(s) to LIVE (IST: ${istDate})`);
      }
      return res.count;
    } catch (err) {
      console.error('[HoroscopeScheduler] Error promoting scheduled horoscopes:', err);
      return 0;
    }
  }

  /**
   * Fetch all horoscopes or filter by period and/or targetDate.
   * Automatically executes promotion of any due scheduled horoscopes.
   */
  public static async listHoroscopes(filters?: { period?: string; targetDate?: string; signId?: string }) {
    // 1. Promote any due scheduled horoscopes before returning results
    await this.promoteDueScheduledHoroscopes();

    const where: any = {};
    if (filters?.period) where.period = filters.period;
    if (filters?.targetDate) where.targetDate = filters.targetDate;
    if (filters?.signId) where.signId = filters.signId;

    return prisma.horoscope.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    });
  }

  /**
   * Upsert a single horoscope forecast by its unique forecastKey
   */
  public static async upsertHoroscope(data: UpsertHoroscopeInput) {
    return prisma.horoscope.upsert({
      where: { forecastKey: data.forecastKey },
      update: {
        signId: data.signId,
        period: data.period,
        targetDate: data.targetDate,
        status: data.status,
        overview: data.overview ?? '',
        career: data.career ?? '',
        love: data.love ?? '',
        finance: data.finance ?? '',
        luckyNumber: data.luckyNumber ?? '',
        luckyColor: data.luckyColor ?? '',
        luckyDirection: data.luckyDirection ?? '',
        luckyTime: data.luckyTime ?? '',
      },
      create: {
        forecastKey: data.forecastKey,
        signId: data.signId,
        period: data.period,
        targetDate: data.targetDate,
        status: data.status,
        overview: data.overview ?? '',
        career: data.career ?? '',
        love: data.love ?? '',
        finance: data.finance ?? '',
        luckyNumber: data.luckyNumber ?? '',
        luckyColor: data.luckyColor ?? '',
        luckyDirection: data.luckyDirection ?? '',
        luckyTime: data.luckyTime ?? '',
      },
    });
  }

  /**
   * Bulk seed or synchronize default horoscopes to PostgreSQL
   */
  public static async bulkSeed(items: UpsertHoroscopeInput[]) {
    const results = [];
    for (const item of items) {
      const res = await this.upsertHoroscope(item);
      results.push(res);
    }
    return results;
  }
}
