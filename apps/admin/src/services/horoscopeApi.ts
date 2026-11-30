import { SignForecast } from '../types/horoscope';
import { loadHoroscopesFromStorage, saveHoroscopesToStorage } from '../data/initialHoroscopes';

const API_BASE = '/api/v1/horoscopes';

export const HoroscopeApiService = {
  /**
   * Fetch all horoscopes from PostgreSQL database
   * Maps response array into Record<forecastKey, SignForecast>
   */
  async getAllHoroscopes(): Promise<Record<string, SignForecast>> {
    try {
      const res = await fetch(API_BASE);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const map: Record<string, SignForecast> = {};
          for (const item of json.data) {
            map[item.forecastKey] = {
              signId: item.signId,
              period: item.period,
              targetDate: item.targetDate,
              status: item.status,
              overview: item.overview || '',
              career: item.career || '',
              love: item.love || '',
              finance: item.finance || '',
              luckyNumber: item.luckyNumber || '',
              luckyColor: item.luckyColor || '',
              luckyDirection: item.luckyDirection || '',
              luckyTime: item.luckyTime || '',
              updatedAt: item.updatedAt || new Date().toISOString(),
            };
          }

          // If database has records, merge and cache
          if (Object.keys(map).length > 0) {
            const merged = { ...loadHoroscopesFromStorage(), ...map };
            saveHoroscopesToStorage(merged);
            return merged;
          } else {
            // If DB is empty, trigger initial seed in background
            this.syncInitialDataToDb();
          }
        }
      }
    } catch (err) {
      console.warn('[HoroscopeApiService] Database fetch failed, using local storage cache:', err);
    }
    return loadHoroscopesFromStorage();
  },

  /**
   * Save / Upsert a single horoscope to PostgreSQL database
   */
  async saveHoroscope(forecastKey: string, forecast: SignForecast): Promise<boolean> {
    // 1. Immediately persist to localStorage for instant UI responsiveness
    const currentStorage = loadHoroscopesFromStorage();
    currentStorage[forecastKey] = forecast;
    saveHoroscopesToStorage(currentStorage);

    // 2. Persist to PostgreSQL database
    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          forecastKey,
          signId: forecast.signId,
          period: forecast.period,
          targetDate: forecast.targetDate,
          status: forecast.status,
          overview: forecast.overview,
          career: forecast.career,
          love: forecast.love,
          finance: forecast.finance,
          luckyNumber: forecast.luckyNumber,
          luckyColor: forecast.luckyColor,
          luckyDirection: forecast.luckyDirection,
          luckyTime: forecast.luckyTime,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Failed to save to database`);
      }

      const json = await res.json();
      return json.success === true;
    } catch (err) {
      console.warn('[HoroscopeApiService] Failed to save to PostgreSQL, kept in local cache:', err);
      return false;
    }
  },

  /**
   * Seed local defaults to PostgreSQL if remote database is fresh
   */
  async syncInitialDataToDb(): Promise<void> {
    try {
      const initial = loadHoroscopesFromStorage();
      const items = Object.entries(initial).map(([key, fc]) => ({
        forecastKey: key,
        signId: fc.signId,
        period: fc.period,
        targetDate: fc.targetDate,
        status: fc.status,
        overview: fc.overview,
        career: fc.career,
        love: fc.love,
        finance: fc.finance,
        luckyNumber: fc.luckyNumber,
        luckyColor: fc.luckyColor,
        luckyDirection: fc.luckyDirection,
        luckyTime: fc.luckyTime,
      }));

      await fetch(`${API_BASE}/bulk-seed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
    } catch (err) {
      console.warn('[HoroscopeApiService] Initial sync to DB skipped:', err);
    }
  },
};
