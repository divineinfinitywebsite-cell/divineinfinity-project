import { Request, Response } from 'express';
import { HoroscopesService } from './horoscopes.service';

export class HoroscopesController {
  public static async listHoroscopes(req: Request, res: Response): Promise<void> {
    try {
      const { period, targetDate, signId } = req.query;
      const list = await HoroscopesService.listHoroscopes({
        period: period as string | undefined,
        targetDate: targetDate as string | undefined,
        signId: signId as string | undefined,
      });

      res.status(200).json({
        success: true,
        data: list,
      });
    } catch (error: any) {
      console.error('[HoroscopesController.listHoroscopes] Error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch horoscopes from database',
        error: error.message,
      });
    }
  }

  public static async upsertHoroscope(req: Request, res: Response): Promise<void> {
    try {
      const body = req.body;
      if (!body.forecastKey || !body.signId || !body.period || !body.targetDate) {
        res.status(400).json({
          success: false,
          message: 'forecastKey, signId, period, and targetDate are required',
        });
        return;
      }

      const saved = await HoroscopesService.upsertHoroscope(body);

      res.status(200).json({
        success: true,
        data: saved,
      });
    } catch (error: any) {
      console.error('[HoroscopesController.upsertHoroscope] Error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to save horoscope to database',
        error: error.message,
      });
    }
  }

  public static async bulkSeed(req: Request, res: Response): Promise<void> {
    try {
      const { items } = req.body;
      if (!Array.isArray(items)) {
        res.status(400).json({
          success: false,
          message: 'items array is required for bulk seeding',
        });
        return;
      }

      const results = await HoroscopesService.bulkSeed(items);

      res.status(200).json({
        success: true,
        count: results.length,
        data: results,
      });
    } catch (error: any) {
      console.error('[HoroscopesController.bulkSeed] Error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to bulk seed horoscopes',
        error: error.message,
      });
    }
  }
}
