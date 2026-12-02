import type { Request, Response } from 'express';
import { AuthError, AuthService } from './auth.service';

function handleAuthError(res: Response, err: unknown, fallbackCode: string, fallbackStatus = 400) {
  if (err instanceof AuthError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
      errorCode: err.errorCode,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  res.status(fallbackStatus).json({
    success: false,
    error: (err as Error)?.message || 'Authentication failed',
    errorCode: fallbackCode,
  });
}

export class AuthController {
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      const session = await AuthService.login(email, password);
      res.status(200).json({
        success: true,
        data: session,
        message: 'Login successful',
      });
    } catch (err) {
      handleAuthError(res, err, 'INVALID_CREDENTIALS', 401);
    }
  }

  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { fullName, email, password, phoneNumber, deviceNonce, dateOfBirth, gender, city, state, pinCode } =
        req.body;
      const result = await AuthService.register(fullName, email, password, phoneNumber, deviceNonce, {
        dateOfBirth,
        gender,
        city,
        state,
        pinCode,
      });
      res.status(201).json({
        success: true,
        data: result,
        message: 'Account created! Enter code 000000 to verify your email.',
      });
    } catch (err) {
      handleAuthError(res, err, 'REGISTRATION_FAILED', 400);
    }
  }

  static async sendMagicLink(req: Request, res: Response): Promise<void> {
    try {
      const { email, deviceNonce } = req.body;
      const result = await AuthService.sendMagicLink(email, deviceNonce);
      res.status(200).json({
        success: true,
        data: result,
        message: 'Magic link sent! Please check your email and click Validate Email.',
      });
    } catch (err) {
      handleAuthError(res, err, 'MAGIC_LINK_SEND_FAILED', 400);
    }
  }

  static async verifyMagicLink(req: Request, res: Response): Promise<void> {
    try {
      const { token, deviceNonce } = req.body;
      const result = await AuthService.verifyMagicLink(token, deviceNonce);
      res.status(200).json({
        success: true,
        data: result,
        message:
          result.mode === 'cross_device_otp'
            ? 'Cross-device verification: enter the 6-digit code on your login device.'
            : 'Email validated! Login successful.',
      });
    } catch (err) {
      handleAuthError(res, err, 'MAGIC_LINK_INVALID', 401);
    }
  }

  static async verifyMagicCode(req: Request, res: Response): Promise<void> {
    try {
      const { email, code } = req.body;
      const session = await AuthService.verifyMagicCode(email, code);
      res.status(200).json({
        success: true,
        data: session,
        message: 'Code verified! Login successful.',
      });
    } catch (err) {
      handleAuthError(res, err, 'INVALID_CODE', 401);
    }
  }

  static async googleLogin(req: Request, res: Response): Promise<void> {
    try {
      const session = await AuthService.loginWithGoogle(req.body);
      res.status(200).json({
        success: true,
        data: session,
        message: 'Google authentication successful',
      });
    } catch (err) {
      handleAuthError(res, err, 'GOOGLE_AUTH_FAILED', 401);
    }
  }

  static async me(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      res.status(200).json({
        success: true,
        data: req.user,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  static async saveOnboarding(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const user = await AuthService.saveOnboarding(req.user.id, req.body);
      res.status(200).json({
        success: true,
        data: user,
        message: 'Onboarding profile saved',
      });
    } catch (err) {
      handleAuthError(res, err, 'ONBOARDING_SAVE_FAILED', 400);
    }
  }

  static async refresh(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        res.status(400).json({ success: false, error: 'Refresh token is required' });
        return;
      }
      const session = await AuthService.refresh(refreshToken);
      res.status(200).json({
        success: true,
        data: session,
      });
    } catch (err) {
      handleAuthError(res, err, 'INVALID_SESSION', 401);
    }
  }
}
