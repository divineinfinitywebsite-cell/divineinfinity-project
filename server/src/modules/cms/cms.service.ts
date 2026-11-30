import { prisma } from '../../config/prisma';
import { CmsModel } from './cms.model';
import type { ContactEnquirySubmission } from '@divine/types';
import { INITIAL_BLOGS_DATA } from './initialBlogs.data';

export interface CreateBlogInput {
  id?: string;
  slug?: string;
  title: string;
  excerpt: string;
  category?: string;
  status?: string;
  author?: string;
  date?: string;
  scheduledAt?: string;
  readTime?: string;
  image?: string;
  innerImage?: string;
  views?: number;
  featured?: boolean;
  content: string[];
  tags?: string[];
}

export interface UpdateBlogInput extends Partial<CreateBlogInput> {}

export class CmsService {
  private static seedingPromise: Promise<void> | null = null;

  /**
   * Automatically ensure initial blog articles exist in PostgreSQL
   */
  public static async ensureBlogsSeeded(): Promise<void> {
    if (this.seedingPromise) {
      return this.seedingPromise;
    }

    this.seedingPromise = (async () => {
      try {
        const count = await prisma.blogPost.count();
        if (count === 0) {
          console.log('[CMS] Seeding initial blog articles to PostgreSQL...');
          for (const post of INITIAL_BLOGS_DATA) {
            await prisma.blogPost.create({
              data: {
                id: post.id,
                slug: post.slug,
                title: post.title,
                excerpt: post.excerpt,
                category: post.category,
                status: post.status,
                author: post.author,
                date: post.date,
                scheduledAt: post.scheduledAt || null,
                readTime: post.readTime,
                image: post.image,
                innerImage: post.innerImage || '/images/blogs/blogs-inner-page/blog-slug-image.webp',
                views: post.views,
                featured: post.featured,
                content: post.content,
                tags: post.tags,
              },
            });
          }
          console.log('[CMS] Successfully seeded initial blog articles to DB.');
        }
      } catch (err: any) {
        console.error('[CMS] Failed to seed blogs to DB:', err.message);
      }
    })();

    return this.seedingPromise;
  }

  /**
   * Helper: Slugify text
   */
  private static slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * List all blogs with optional filtering
   */
  static async listBlogs(filter?: { category?: string; status?: string; search?: string }) {
    await this.ensureBlogsSeeded();

    const where: any = {};

    if (filter?.category && filter.category !== 'All') {
      where.category = filter.category;
    }

    if (filter?.status && filter.status !== 'All') {
      where.status = filter.status;
    }

    if (filter?.search?.trim()) {
      const q = filter.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { excerpt: { contains: q, mode: 'insensitive' } },
        { author: { contains: q, mode: 'insensitive' } },
      ];
    }

    const blogs = await prisma.blogPost.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return blogs;
  }

  /**
   * Get single blog by ID or Slug
   */
  static async getBlogByIdOrSlug(idOrSlug: string) {
    await this.ensureBlogsSeeded();

    const blog = await prisma.blogPost.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
    });

    if (!blog) {
      throw new Error(`Blog post "${idOrSlug}" not found`);
    }

    return blog;
  }

  /**
   * Create a new blog post
   */
  static async createBlog(input: CreateBlogInput) {
    await this.ensureBlogsSeeded();

    const slug = input.slug?.trim() || this.slugify(input.title);

    // Verify slug uniqueness
    const existing = await prisma.blogPost.findFirst({
      where: { slug },
    });

    const finalSlug = existing ? `${slug}-${Date.now().toString().slice(-4)}` : slug;

    const count = await prisma.blogPost.count();
    const id = input.id || `BLOG-${101 + count}`;

    const blog = await prisma.blogPost.create({
      data: {
        id,
        slug: finalSlug,
        title: input.title.trim(),
        excerpt: input.excerpt.trim(),
        category: input.category || 'Numerology',
        status: input.status || 'Published',
        author: input.author?.trim() || 'Teejaswinni',
        date:
          input.date ||
          new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
        scheduledAt: input.scheduledAt || null,
        readTime: input.readTime || '5 Mins to Read',
        image: input.image || '/images/blogs/blogs-cards-images/blog-image-1.webp',
        innerImage: input.innerImage || '/images/blogs/blogs-inner-page/blog-slug-image.webp',
        views: input.views || 0,
        featured: !!input.featured,
        content: input.content && input.content.length > 0 ? input.content : ['Article content pending.'],
        tags: input.tags || [],
      },
    });

    return blog;
  }

  /**
   * Update an existing blog post
   */
  static async updateBlog(id: string, input: UpdateBlogInput) {
    await this.ensureBlogsSeeded();

    const existing = await prisma.blogPost.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
    });

    if (!existing) {
      throw new Error(`Blog post with ID "${id}" not found`);
    }

    const data: any = {};
    if (input.title !== undefined) data.title = input.title.trim();
    if (input.slug !== undefined) data.slug = input.slug.trim() || this.slugify(input.title || existing.title);
    if (input.excerpt !== undefined) data.excerpt = input.excerpt.trim();
    if (input.category !== undefined) data.category = input.category;
    if (input.status !== undefined) data.status = input.status;
    if (input.author !== undefined) data.author = input.author.trim();
    if (input.date !== undefined) data.date = input.date;
    if (input.scheduledAt !== undefined) data.scheduledAt = input.scheduledAt || null;
    if (input.readTime !== undefined) data.readTime = input.readTime;
    if (input.image !== undefined) data.image = input.image;
    if (input.innerImage !== undefined) data.innerImage = input.innerImage;
    if (input.views !== undefined) data.views = input.views;
    if (input.featured !== undefined) data.featured = input.featured;
    if (input.content !== undefined) data.content = input.content;
    if (input.tags !== undefined) data.tags = input.tags;

    const updated = await prisma.blogPost.update({
      where: { id: existing.id },
      data,
    });

    return updated;
  }

  /**
   * Delete a blog post
   */
  static async deleteBlog(id: string) {
    await this.ensureBlogsSeeded();

    const existing = await prisma.blogPost.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
    });

    if (!existing) {
      throw new Error(`Blog post with ID "${id}" not found`);
    }

    await prisma.blogPost.delete({
      where: { id: existing.id },
    });

    return { success: true, deletedId: existing.id };
  }

  /**
   * Track view for a blog article in PostgreSQL
   */
  static async trackBlogView(idOrSlug: string): Promise<{ idOrSlug: string; views: number; trackedAt: string }> {
    await this.ensureBlogsSeeded();

    const blog = await prisma.blogPost.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
    });

    if (!blog) {
      return {
        idOrSlug,
        views: 1,
        trackedAt: new Date().toISOString(),
      };
    }

    const updated = await prisma.blogPost.update({
      where: { id: blog.id },
      data: { views: { increment: 1 } },
      select: { id: true, views: true },
    });

    return {
      idOrSlug: updated.id,
      views: updated.views,
      trackedAt: new Date().toISOString(),
    };
  }

  /**
   * Get blog analytics directly from PostgreSQL
   */
  static async getBlogAnalytics() {
    await this.ensureBlogsSeeded();

    const blogs = await prisma.blogPost.findMany({
      select: {
        id: true,
        title: true,
        views: true,
        status: true,
        category: true,
      },
    });

    const viewsObj: Record<string, number> = {};
    let total = 0;

    for (const b of blogs) {
      viewsObj[b.id] = b.views;
      total += b.views;
    }

    return {
      totalViews: total,
      articlesTracked: blogs.length,
      viewsByArticle: viewsObj,
      publishedCount: blogs.filter((b) => b.status === 'Published').length,
      scheduledCount: blogs.filter((b) => b.status === 'Scheduled').length,
      draftCount: blogs.filter((b) => b.status === 'Draft').length,
      updatedAt: new Date().toISOString(),
    };
  }

  // ================= ENQUIRIES =================
  static listEnquiries(): ContactEnquirySubmission[] {
    return CmsModel.getAllEnquiries();
  }

  static submitEnquiry(input: Omit<ContactEnquirySubmission, 'id' | 'status' | 'createdAt'>): ContactEnquirySubmission {
    const enquiry: ContactEnquirySubmission = {
      id: `enq-${Date.now()}`,
      fullName: input.fullName,
      email: input.email,
      phoneNumber: input.phoneNumber,
      serviceNeeded: input.serviceNeeded,
      message: input.message,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    return CmsModel.createEnquiry(enquiry);
  }

  static updateStatus(id: string, status: 'new' | 'contacted' | 'resolved') {
    const updated = CmsModel.updateEnquiryStatus(id, status);
    if (!updated) throw new Error('Enquiry not found');
    return updated;
  }
}
