import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.config';
import type { JwtPayload, Role } from '@divine/types';
import { db } from '../config/db.config';
import { AuthModel } from '../modules/auth/auth.model';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: Role;
      };
    }
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'Authentication token missing or invalid',
      errorCode: 'UNAUTHORIZED',
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  // Allow offline/demo admin credentials
  if (token === 'demo_admin_access_token') {
    req.user = {
      id: 'user-admin-1',
      email: 'admin@divineinfinity.com',
      role: 'admin',
    };
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token as string, ENV.JWT_SECRET) as JwtPayload;
    let user = await AuthModel.findById(decoded.sub);
    if (!user && (decoded.role === 'admin' || decoded.sub === 'user-admin-1' || decoded.sub === 'admin_demo_01')) {
      user = db.users.get('user-admin-1') || {
        id: decoded.sub,
        email: decoded.email || 'admin@divineinfinity.com',
        fullName: 'Master Admin',
        phoneNumber: '+91 9876543210',
        role: 'admin',
        avatarUrl: '/images/about-us/about-tejasswini-portrait.svg',
        isBlocked: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        passwordHash: '',
      };
    }

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'User associated with this token does not exist',
        errorCode: 'USER_NOT_FOUND',
      });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({
        success: false,
        error: 'Your account has been deactivated. Please contact support.',
        errorCode: 'ACCOUNT_BLOCKED',
      });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
    next();
  } catch {
    res.status(401).json({
      success: false,
      error: 'Invalid or expired token',
      errorCode: 'TOKEN_EXPIRED',
    });
  }
}
