import { Router } from 'express';
import { HoroscopesController } from './horoscopes.controller';

const router = Router();

// List horoscopes (optionally filtered by period, targetDate, signId)
router.get('/', HoroscopesController.listHoroscopes);

// Upsert a horoscope forecast
router.post('/', HoroscopesController.upsertHoroscope);

// Bulk seed initial horoscopes
router.post('/bulk-seed', HoroscopesController.bulkSeed);

export { router as horoscopesRoutes };
