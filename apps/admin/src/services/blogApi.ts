import { BlogPost } from '../types/blog';
import { loadBlogsFromStorage, saveBlogsToStorage } from '../data/initialBlogs';

const API_BASE = '/api/v1/cms/blogs';

export const BlogApiService = {
  /**
   * Fetch all blogs from PostgreSQL database
   */
  async getAllBlogs(params?: { category?: string; status?: string; search?: string }): Promise<BlogPost[]> {
    try {
      const query = new URLSearchParams();
      if (params?.category && params.category !== 'All') query.set('category', params.category);
      if (params?.status && params.status !== 'All') query.set('status', params.status);
      if (params?.search?.trim()) query.set('search', params.search.trim());

      const url = `${API_BASE}${query.toString() ? `?${query.toString()}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Failed to fetch blogs from database`);
      }
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        // Cache to local storage
        saveBlogsToStorage(json.data);
        return json.data;
      }
    } catch (err) {
      console.warn('[BlogApiService] Database fetch failed, falling back to local cache:', err);
    }
    return loadBlogsFromStorage();
  },

  /**
   * Fetch single blog by ID or Slug
   */
  async getBlog(idOrSlug: string): Promise<BlogPost | null> {
    try {
      const res = await fetch(`${API_BASE}/${idOrSlug}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          return json.data;
        }
      }
    } catch (err) {
      console.warn(`[BlogApiService] Failed to fetch blog ${idOrSlug} from DB:`, err);
    }
    const local = loadBlogsFromStorage();
    return local.find((b) => b.id === idOrSlug || b.slug === idOrSlug) || null;
  },

  /**
   * Create new blog in PostgreSQL database
   */
  async createBlog(blog: Partial<BlogPost>): Promise<BlogPost> {
    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(blog),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to create blog in database');
      }
      const json = await res.json();
      if (json.success && json.data) {
        const local = loadBlogsFromStorage();
        const updated = [json.data, ...local.filter((b) => b.id !== json.data.id)];
        saveBlogsToStorage(updated);
        return json.data;
      }
    } catch (err) {
      console.warn('[BlogApiService] Database create failed, saving to local cache:', err);
    }

    // Fallback local creation
    const local = loadBlogsFromStorage();
    const fallbackId = blog.id || `BLOG-${101 + local.length}`;
    const fallbackBlog: BlogPost = {
      id: fallbackId,
      title: blog.title || 'Untitled',
      slug: blog.slug || `article-${Date.now()}`,
      category: blog.category || 'Numerology',
      status: blog.status || 'Published',
      author: blog.author || 'Teejaswinni',
      date: blog.date || new Date().toLocaleDateString('en-GB'),
      scheduledAt: blog.scheduledAt,
      readTime: blog.readTime || '5 Mins to Read',
      image: blog.image || '/images/blogs/blogs-cards-images/blog-image-1.webp',
      innerImage: blog.innerImage || '/images/blogs/blogs-inner-page/blog-slug-image.webp',
      views: blog.views || 0,
      featured: !!blog.featured,
      excerpt: blog.excerpt || '',
      content: blog.content || ['No content provided.'],
      tags: blog.tags || [],
    };
    saveBlogsToStorage([fallbackBlog, ...local]);
    return fallbackBlog;
  },

  /**
   * Update blog in PostgreSQL database
   */
  async updateBlog(id: string, updates: Partial<BlogPost>): Promise<BlogPost> {
    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to update blog in database');
      }
      const json = await res.json();
      if (json.success && json.data) {
        const local = loadBlogsFromStorage();
        const updated = local.map((b) => (b.id === id || b.slug === id ? json.data : b));
        saveBlogsToStorage(updated);
        return json.data;
      }
    } catch (err) {
      console.warn(`[BlogApiService] Database update failed for ${id}, updating local cache:`, err);
    }

    // Fallback local update
    const local = loadBlogsFromStorage();
    let updatedItem: BlogPost | null = null;
    const updated = local.map((b) => {
      if (b.id === id || b.slug === id) {
        updatedItem = { ...b, ...updates };
        return updatedItem;
      }
      return b;
    });
    saveBlogsToStorage(updated);
    return updatedItem || (updates as BlogPost);
  },

  /**
   * Delete blog from PostgreSQL database
   */
  async deleteBlog(id: string): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const local = loadBlogsFromStorage();
        saveBlogsToStorage(local.filter((b) => b.id !== id && b.slug !== id));
        return true;
      }
    } catch (err) {
      console.warn(`[BlogApiService] Database delete failed for ${id}, deleting from local cache:`, err);
    }

    const local = loadBlogsFromStorage();
    saveBlogsToStorage(local.filter((b) => b.id !== id && b.slug !== id));
    return true;
  },

  /**
   * Track view for a blog
   */
  async trackView(idOrSlug: string): Promise<void> {
    try {
      await fetch(`${API_BASE}/${idOrSlug}/view`, {
        method: 'POST',
      });
    } catch (err) {
      console.warn(`[BlogApiService] Failed to record view for ${idOrSlug}:`, err);
    }
  },

  /**
   * Fetch aggregate views analytics
   */
  async getAnalytics(): Promise<any> {
    try {
      const res = await fetch('/api/v1/cms/blogs/analytics');
      if (res.ok) {
        const json = await res.json();
        return json.data;
      }
    } catch (err) {
      console.warn('[BlogApiService] Failed to fetch analytics:', err);
    }
    return null;
  },
};
