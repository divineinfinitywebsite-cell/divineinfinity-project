import { Router } from 'express';
import { AuthController } from './auth.controller';
import { validate } from '../../middleware/validate';
import { authenticate } from '../../middleware/authenticate';
import {
  loginSchema,
  registerSchema,
  sendMagicLinkSchema,
  verifyMagicLinkSchema,
  verifyMagicCodeSchema,
  googleAuthSchema,
  onboardingSchema,
} from './auth.validation';

const router = Router();

router.post('/login', validate(loginSchema), AuthController.login);
router.post('/register', validate(registerSchema), AuthController.register);
router.post('/magic-link/send', validate(sendMagicLinkSchema), AuthController.sendMagicLink);
router.post('/magic-link/verify', validate(verifyMagicLinkSchema), AuthController.verifyMagicLink);
router.post('/magic-link/verify-code', validate(verifyMagicCodeSchema), AuthController.verifyMagicCode);
router.post('/google', validate(googleAuthSchema), AuthController.googleLogin);
router.patch('/onboarding', authenticate, validate(onboardingSchema), AuthController.saveOnboarding);
router.post('/refresh', AuthController.refresh);
router.get('/me', authenticate, AuthController.me);

export { router as authRoutes };
