export interface BlogPost {
  id: string; // e.g. 'BLOG-101'
  slug: string; // e.g. 'understanding-the-fundamentals-of-numerology'
  title: string;
  excerpt: string;
  category: 'Numerology' | 'Astrology' | 'Bhrigu Nandi Astrology' | 'Manifestation' | 'Remedies & Crystals';
  status: 'Published' | 'Draft' | 'Scheduled';
  author: string;
  date: string; // e.g. '04 May 2026'
  scheduledAt?: string; // e.g. '2026-11-28T18:30'
  readTime: string; // e.g. '7 Mins to Read'
  image: string; // Card cover / listing image
  innerImage?: string; // Inner blog hero banner image
  views: number;
  featured?: boolean;
  content: string[]; // List of paragraphs
  tags?: string[];
}

export type BlogCategory = BlogPost['category'] | 'All';
export type BlogStatus = BlogPost['status'] | 'All';
