import { Router, Request, Response } from 'express';
import { ConsultationsService } from './consultations.service';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';

const router = Router();

// Public/Authenticated: get consultation availability & prices settings
router.get('/settings', async (_req: Request, res: Response) => {
  try {
    const data = await ConsultationsService.getSettings();
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin: save consultation availability & prices settings
router.put('/settings', authenticate, authorize('admin'), async (req: Request, res: Response) => {
  try {
    const data = await ConsultationsService.upsertSettings(req.body);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Authenticated: get booked slots (without student PII) for conflict checking
router.get('/booked-slots', authenticate, async (req: Request, res: Response) => {
  try {
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    const data = await ConsultationsService.getBookedSlots(date);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Student: list my consultations
router.get('/my', authenticate, async (req: Request, res: Response) => {
  try {
    const data = await ConsultationsService.listForStudent(req.user!.id);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Student/Admin: pre-flight validation BEFORE charging via Razorpay (acquires 5-min slot hold)
router.post('/validate-before-payment', authenticate, async (req: Request, res: Response) => {
  try {
    const actorRole = req.user!.role === 'admin' ? 'admin' : 'student';
    const result = await ConsultationsService.validateBeforePayment(req.user!.id, req.body, actorRole);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(err?.statusCode || 400).json({ success: false, error: err.message });
  }
});

// Student: release temporary checkout slot hold if Razorpay window is closed without paying
router.post('/release-hold', authenticate, async (req: Request, res: Response) => {
  ConsultationsService.releaseHold(req.user!.id);
  res.json({ success: true });
});

// Student/Admin: create a consultation booking
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const actorRole = req.user!.role === 'admin' ? 'admin' : 'student';
    const created = await ConsultationsService.create(req.user!.id, req.body, actorRole);
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(err?.statusCode || 400).json({ success: false, error: err.message });
  }
});

// Admin: list all consultations
router.get('/', authenticate, authorize('admin'), async (_req: Request, res: Response) => {
  try {
    const data = await ConsultationsService.listAll();
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin/Student: get single consultation by ID (ownership enforced)
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const data = await ConsultationsService.getById(req.params.id as string);
    if (!data) return res.status(404).json({ success: false, error: 'Consultation not found' });
    if (req.user!.role !== 'admin' && data.userId !== req.user!.id) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Student/Admin: update consultation (ownership & role-based field rules enforced)
router.patch('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const actorRole = req.user!.role === 'admin' ? 'admin' : 'student';
    const updated = await ConsultationsService.update(
      req.params.id as string,
      req.body,
      actorRole,
      req.user!.id
    );
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err?.statusCode || 400).json({ success: false, error: err.message });
  }
});

// Student/Admin: delete expired or declined consultation
router.delete('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const actorRole = req.user!.role === 'admin' ? 'admin' : 'student';
    await ConsultationsService.deleteConsultation(
      req.params.id as string,
      actorRole,
      req.user!.id
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(err?.statusCode || 400).json({ success: false, error: err.message });
  }
});

export { router as consultationsRoutes };
