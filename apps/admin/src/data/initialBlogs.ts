import { BlogPost } from '../types/blog';

export const INITIAL_BLOGS: BlogPost[] = [];

export const BLOG_STORAGE_KEY = 'divine_admin_blogs_catalog_v2';

export const loadBlogsFromStorage = (): BlogPost[] => {
  try {
    const raw = localStorage.getItem(BLOG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read blogs from storage:', err);
  }
  return INITIAL_BLOGS;
};

export const saveBlogsToStorage = (blogs: BlogPost[]): void => {
  try {
    localStorage.setItem(BLOG_STORAGE_KEY, JSON.stringify(blogs));
  } catch (err: any) {
    // If browser localStorage quota is exceeded (e.g. from large images), sanitize images for local cache
    if (err && (err.name === 'QuotaExceededError' || err.code === 22 || err.number === -2147024882)) {
      try {
        const lightweight = blogs.map((b) => ({
          ...b,
          image: b.image && b.image.startsWith('data:') && b.image.length > 30000
            ? '/images/blogs/blogs-cards-images/blog-image-1.webp'
            : b.image,
          innerImage: b.innerImage && b.innerImage.startsWith('data:') && b.innerImage.length > 30000
            ? '/images/blogs/blogs-inner-page/blog-slug-image.webp'
            : b.innerImage,
        }));
        localStorage.setItem(BLOG_STORAGE_KEY, JSON.stringify(lightweight));
        return;
      } catch {
        console.warn('LocalStorage quota still exceeded, skipping local cache sync');
        return;
      }
    }
    console.error('Failed to write blogs to storage:', err);
  }
};
