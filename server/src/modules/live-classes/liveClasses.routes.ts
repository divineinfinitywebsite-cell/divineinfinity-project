import { Router, Request, Response } from 'express';
import { LiveClassesService } from './liveClasses.service';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';

const router = Router();

// GET /api/v1/live-classes (Admin / Public listing)
router.get('/', async (_req: Request, res: Response) => {
  try {
    const classes = await LiveClassesService.listClasses();
    res.json({ success: true, count: classes.length, data: classes });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Failed to list classes' });
  }
});

// GET /api/v1/live-classes/student (Authenticated student with RSVP & reminder state)
router.get('/student', authenticate, async (req: Request, res: Response) => {
  try {
    const classes = await LiveClassesService.listClassesForStudent(req.user!.id);
    res.json({ success: true, count: classes.length, data: classes });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Failed to load live sessions' });
  }
});

// POST /api/v1/live-classes (Schedule new class)
router.post('/', authenticate, authorize('admin'), async (req: Request, res: Response) => {
  try {
    const result = await LiveClassesService.scheduleClass(req.body);
    res.status(201).json({
      success: true,
      message: `Class "${result.liveClass.title}" scheduled successfully!`,
      data: result.liveClass,
      emailResult: result.emailResult,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err?.message || 'Failed to schedule class' });
  }
});

// PATCH /api/v1/live-classes/:id/status (Start / End class)
router.patch('/:id/status', authenticate, authorize('admin'), async (req: Request, res: Response) => {
  try {
    const classId = req.params.id as string;
    const { status } = req.body as { status: 'upcoming' | 'live' | 'past' };
    const updated = await LiveClassesService.updateStatus(classId, status);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err?.message || 'Failed to update class status' });
  }
});

// POST /api/v1/live-classes/:id/rsvp (Student RSVP & 1-hour reminder preference)
router.post('/:id/rsvp', authenticate, async (req: Request, res: Response) => {
  try {
    const classId = req.params.id as string;
    const result = await LiveClassesService.saveStudentRsvp(classId, req.user!.id, req.body);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err?.message || 'Failed to save RSVP' });
  }
});

// POST /api/v1/live-classes/:id/question (Student asks a question ahead)
router.post('/:id/question', authenticate, async (req: Request, res: Response) => {
  try {
    const classId = req.params.id as string;
    const created = await LiveClassesService.submitStudentQuestion(
      classId,
      req.user!.id,
      req.body?.question || ''
    );
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err?.message || 'Failed to submit question' });
  }
});

// POST /api/v1/live-classes/:id/send-reminder (Trigger manual reminder)
router.post('/:id/send-reminder', authenticate, authorize('admin'), async (req: Request, res: Response) => {
  try {
    const classId = req.params.id as string;
    const result = await LiveClassesService.sendManualReminder(classId);
    res.json({
      success: true,
      message: `Reminder sent to ${result.recipientsCount} registered students via Email & WhatsApp!`,
      data: result,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err?.message || 'Failed to send reminder' });
  }
});

// POST /api/v1/live-classes/:id/feedback (Submit one-tap feedback)
router.post('/:id/feedback', authenticate, (req: Request, res: Response) => {
  try {
    const classId = req.params.id as string;
    const { rating, studentPhone, studentEmail, studentName, feedbackText } = req.body;
    const feedback = LiveClassesService.recordFeedback({
      classId,
      rating: Number(rating) || 5,
      studentPhone,
      studentEmail,
      studentName,
      feedbackText,
    });
    res.json({
      success: true,
      message: 'Thank you for your feedback! It has been recorded.',
      data: feedback,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err?.message || 'Failed to record feedback' });
  }
});

// POST /api/v1/live-classes/:id/recording (Upload recording, thumbnail, module)
router.post('/:id/recording', authenticate, authorize('admin'), async (req: Request, res: Response) => {
  try {
    const classId = req.params.id as string;
    const result = await LiveClassesService.uploadRecording(classId, req.body);
    res.json({
      success: true,
      message: `Recording for "${result.liveClass.title}" published successfully!`,
      data: result.liveClass,
      notifiedCount: result.notifiedCount,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err?.message || 'Failed to upload recording' });
  }
});

// DELETE /api/v1/live-classes/:id
router.delete('/:id', authenticate, authorize('admin'), async (req: Request, res: Response) => {
  try {
    const classId = req.params.id as string;
    const success = await LiveClassesService.deleteClass(classId);
    if (!success) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }
    res.json({ success: true, message: 'Class cancelled and removed successfully.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Failed to delete class' });
  }
});

export const liveClassesRoutes = router;
