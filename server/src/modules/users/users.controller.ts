import type { Request, Response } from 'express';
import { UsersService } from './users.service';
import { AuthModel } from '../auth/auth.model';

export class UsersController {
  static async listStudents(_req: Request, res: Response): Promise<void> {
    try {
      const students = await UsersService.getAllStudents();
      res.status(200).json({ success: true, data: students });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  static async listAll(_req: Request, res: Response): Promise<void> {
    try {
      const users = await UsersService.getAllUsers();
      res.status(200).json({ success: true, data: users });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const requestedId = req.params.id as string | undefined;
      if (requestedId && requestedId !== req.user?.id && req.user?.role !== 'admin') {
        res.status(403).json({ success: false, error: 'Forbidden' });
        return;
      }
      const id = requestedId || req.user?.id;
      if (!id) {
        res.status(400).json({ success: false, error: 'User ID missing' });
        return;
      }
      const profile = await UsersService.getUserProfile(id);
      res.status(200).json({ success: true, data: profile });
    } catch (err: any) {
      res.status(404).json({ success: false, error: err.message });
    }
  }

  static async updateStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { isBlocked } = req.body;
      const user = await UsersService.toggleBlockUser(id as string, isBlocked);
      res.status(200).json({ success: true, data: user });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async updateRole(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { role } = req.body;
      const user = await UsersService.updateRole(id as string, role);
      res.status(200).json({ success: true, data: user });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async deleteMe(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const deleted = await AuthModel.deleteAccountPermanently(userId);
      if (!deleted) {
        res.status(404).json({ success: false, error: 'Account not found' });
        return;
      }
      res.status(200).json({ success: true, message: 'Account deleted successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Failed to delete account' });
    }
  }
}
