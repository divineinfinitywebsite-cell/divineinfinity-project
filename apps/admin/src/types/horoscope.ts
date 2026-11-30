export type ZodiacSignId =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export type HoroscopePeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type HoroscopeStatus = 'Live' | 'Scheduled' | 'Draft' | 'Missing';

export interface ZodiacSignInfo {
  id: ZodiacSignId;
  name: string;
  symbol: string;
  icon?: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  rulingPlanet: string;
  quality: 'Cardinal' | 'Fixed' | 'Mutable';
  dateRange: string;
}

export interface SignForecast {
  signId: ZodiacSignId;
  period: HoroscopePeriod;
  targetDate: string; // ISO date format YYYY-MM-DD
  status: HoroscopeStatus;
  overview: string;
  career: string;
  love: string;
  finance: string;
  luckyNumber: string;
  luckyColor: string;
  luckyDirection: string;
  luckyTime: string;
  updatedAt: string;
}
