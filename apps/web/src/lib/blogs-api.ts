import type { BlogPostItem } from "@/data/blogs";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export interface ApiBlogRecord {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  status: string;
  author: string;
  date: string;
  readTime: string;
  image: string;
  innerImage?: string;
  featured?: boolean;
  content: string[];
  createdAt?: string;
}

export interface FullBlogPost extends BlogPostItem {
  author: string;
  innerImage: string;
  content: string[];
  featured?: boolean;
}

function toCategoryId(category: string): string {
  return category
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function mapApiBlog(record: ApiBlogRecord): FullBlogPost {
  return {
    id: record.id,
    slug: record.slug,
    category: record.category || "Numerology",
    categoryId: toCategoryId(record.category || "Numerology"),
    title: record.title,
    description: record.excerpt,
    date: record.date,
    readTime: record.readTime || "5 Mins to Read",
    image: record.image,
    href: `/blogs/post?slug=${encodeURIComponent(record.slug)}`,
    author: record.author || "Teejaswinni Karthikk",
    innerImage:
      record.innerImage ||
      record.image ||
      "/images/blogs/blogs-inner-page/blog-slug-image.webp",
    content: Array.isArray(record.content) ? record.content : [],
    featured: Boolean(record.featured),
  };
}

/**
 * Fetches published blog posts from the backend API (ordered newest first).
 */
export async function fetchPublishedBlogs(): Promise<FullBlogPost[]> {
  try {
    const res = await fetch(`${API_BASE}/cms/blogs?status=Published`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (json?.success && Array.isArray(json.data)) {
      return (json.data as ApiBlogRecord[]).map(mapApiBlog);
    }
  } catch {
    // Return empty list if backend is unreachable
  }
  return [];
}

/**
 * Fetches a single published blog post by slug from the backend API.
 */
export async function fetchPublishedBlogBySlug(
  slug: string
): Promise<FullBlogPost | null> {
  try {
    const res = await fetch(
      `${API_BASE}/cms/blogs/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.success && json.data) {
      return mapApiBlog(json.data as ApiBlogRecord);
    }
  } catch {
    // Return null if backend is unreachable
  }
  return null;
}

/**
 * Increments the view count for a blog post in PostgreSQL.
 */
export async function trackBlogView(idOrSlug: string): Promise<void> {
  try {
    await fetch(
      `${API_BASE}/cms/blogs/${encodeURIComponent(idOrSlug)}/view`,
      {
        method: "POST",
        keepalive: true,
      }
    );
  } catch {
    // Ignore view-tracking errors
  }
}
