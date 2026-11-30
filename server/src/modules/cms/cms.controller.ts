import type { Request, Response } from 'express';
import { CmsService } from './cms.service';

export class CmsController {
  // ================= BLOGS CRUD =================
  static async listBlogs(req: Request, res: Response): Promise<void> {
    try {
      const { category, status, search } = req.query;
      const data = await CmsService.listBlogs({
        category: category ? String(category) : undefined,
        status: status ? String(status) : undefined,
        search: search ? String(search) : undefined,
      });
      res.status(200).json({ success: true, count: data.length, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getBlog(req: Request, res: Response): Promise<void> {
    try {
      const { idOrSlug } = req.params;
      const data = await CmsService.getBlogByIdOrSlug(idOrSlug as string);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(404).json({ success: false, error: err.message });
    }
  }

  static async createBlog(req: Request, res: Response): Promise<void> {
    try {
      const data = await CmsService.createBlog(req.body);
      res.status(201).json({ success: true, data, message: 'Article created successfully in database.' });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async updateBlog(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = await CmsService.updateBlog(id as string, req.body);
      res.status(200).json({ success: true, data, message: 'Article updated successfully in database.' });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async deleteBlog(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = await CmsService.deleteBlog(id as string);
      res.status(200).json({ success: true, data, message: 'Article deleted from database.' });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async trackBlogView(req: Request, res: Response): Promise<void> {
    try {
      const { idOrSlug } = req.params;
      const data = await CmsService.trackBlogView(idOrSlug as string);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async getBlogAnalytics(_req: Request, res: Response): Promise<void> {
    try {
      const data = await CmsService.getBlogAnalytics();
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  // ================= ENQUIRIES =================
  static async submitEnquiry(req: Request, res: Response): Promise<void> {
    try {
      const data = CmsService.submitEnquiry(req.body);
      res.status(201).json({ success: true, data, message: 'Enquiry received. Our team will contact you soon.' });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async listEnquiries(_req: Request, res: Response): Promise<void> {
    try {
      const data = CmsService.listEnquiries();
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  static async updateStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const updated = CmsService.updateStatus(id as string, status);
      res.status(200).json({ success: true, data: updated });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }
}
