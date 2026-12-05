import { Router } from 'express';
import { CmsController } from './cms.controller';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';

const router = Router();

// ================= PUBLIC ENQUIRIES =================
router.post('/enquiries', CmsController.submitEnquiry);

// ================= BLOGS CMS API =================
// Public / Admin listing and viewing
router.get('/blogs', CmsController.listBlogs);
router.get('/blogs/analytics', authenticate, authorize('admin'), CmsController.getBlogAnalytics);
router.get('/blogs/:idOrSlug', CmsController.getBlog);
router.post('/blogs/:idOrSlug/view', CmsController.trackBlogView);

// Admin-managed Blog Operations
router.post('/blogs', authenticate, authorize('admin'), CmsController.createBlog);
router.put('/blogs/:id', authenticate, authorize('admin'), CmsController.updateBlog);
router.delete('/blogs/:id', authenticate, authorize('admin'), CmsController.deleteBlog);

// ================= ENQUIRIES MANAGEMENT =================
router.get('/enquiries', authenticate, authorize('admin'), CmsController.listEnquiries);
router.patch('/enquiries/:id/status', authenticate, authorize('admin'), CmsController.updateStatus);

export { router as cmsRoutes };
