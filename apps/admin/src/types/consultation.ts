export interface ConsultationSession {
  id: string;
  clientName: string;
  clientInitials?: string;
  clientPhone?: string;
  clientEmail?: string;
  category: 'Love' | 'Marriage' | 'Career' | 'Business' | 'Health' | 'Live class';
  day: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
  date: string; // e.g. "26", "27"
  fullDate?: string; // "2026-10-29"
  time: string; // e.g. "10 AM", "11:30 AM"
  timeDisplay: string; // e.g. "Thu 29 · 11 AM"
  duration: string; // e.g. "45 min", "60 min"
  format: 'Video call' | 'Phone call' | 'In-person';
  fee: string; // e.g. "₹2,499"
  paymentStatus: 'paid' | 'pending';
  status: 'confirmed' | 'completed' | 'cancelled';
  question?: string;
  subtitle?: string; // for live class "Life Path Numbers"
  topPx: number; // pixel offset in 58px/hour timetable
  heightPx: number; // height of block
}

export interface ConsultationRequest {
  id: string;
  clientName: string;
  category: 'Love' | 'Marriage' | 'Career' | 'Business' | 'Health';
  fee: string;
  paymentStatus: 'paid' | 'pending';
  timeSlot: string; // e.g. "Sat 31 Oct · 4:00 PM"
  fullDate?: string; // YYYY-MM-DD
  duration?: string;
  question: string;
  phone?: string;
  email?: string;
}

export interface CategoryPriceConfig {
  category: 'Love' | 'Marriage' | 'Career' | 'Business' | 'Health';
  price: number;
  durationMin: number;
  color: string;
  active: boolean;
}
