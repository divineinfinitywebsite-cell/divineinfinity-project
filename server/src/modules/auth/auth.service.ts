import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { AuthModel, normalizePhone, type UserRecord } from './auth.model';
import { TokenService } from './token.service';
import { ENV } from '../../config/env.config';
import { EmailService } from '../../services/email.service';
import type { AuthSession, User } from '@divine/types';

export class AuthError extends Error {
  constructor(
    public errorCode: string,
    message: string,
    public statusCode = 400,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

const googleClient = new OAuth2Client(ENV.GOOGLE_CLIENT_ID || undefined);

// Per-email rate limit for magic link requests: max 3 per 5 minutes
const MAGIC_LINK_LIMIT = 3;
const MAGIC_LINK_WINDOW_MS = 5 * 60 * 1000;
const magicLinkRequestsByEmail = new Map<string, number[]>();

export class AuthService {
  private static toSafeUser(user: UserRecord): User {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phoneNumber: user.phoneNumber,
      role: user.role,
      avatarUrl: user.avatarUrl,
      dateOfBirth: user.dateOfBirth,
      birthTime: user.birthTime,
      gender: user.gender,
      city: user.city,
      state: user.state,
      pinCode: user.pinCode,
      preferredLanguage: user.preferredLanguage,
      notifyClasses: user.notifyClasses ?? true,
      notifyConsultations: user.notifyConsultations ?? true,
      notifyUpdates: user.notifyUpdates ?? true,
      goals: user.goals ?? [],
      onboardingCompleted: Boolean(user.onboardingCompleted),
      onboardingSkipped: Boolean(user.onboardingSkipped),
      isBlocked: user.isBlocked,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private static createSession(user: UserRecord): AuthSession {
    const tokens = TokenService.generateTokens(user.id, user.email, user.role);
    return {
      user: this.toSafeUser(user),
      tokens,
    };
  }

  static async login(email: string, password: string): Promise<AuthSession> {
    const user = await AuthModel.findByEmail(email);
    if (!user) {
      throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
    }

    if (user.isBlocked) {
      throw new AuthError('ACCOUNT_BLOCKED', 'Account is deactivated. Please contact support.', 403);
    }

    if (!user.passwordHash) {
      throw new AuthError(
        'PASSWORD_NOT_SET',
        'This account uses Google or Magic Link sign-in. Please continue with Google or Magic Link.',
        401
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
    }

    return this.createSession(user);
  }

  private static async issueMagicLinkForUser(
    user: UserRecord,
    deviceNonce?: string
  ): Promise<{
    email: string;
    simulated: boolean;
    devUrl?: string;
  }> {
    const normalizedEmail = user.email.trim().toLowerCase();
    const now = Date.now();

    // Enforce per-email rate limiting (max 3 requests per 5 minutes)
    const recentTimestamps = (magicLinkRequestsByEmail.get(normalizedEmail) || []).filter(
      (ts) => now - ts < MAGIC_LINK_WINDOW_MS
    );
    if (recentTimestamps.length >= MAGIC_LINK_LIMIT) {
      throw new AuthError(
        'RATE_LIMIT_EXCEEDED',
        'Too many magic link requests for this email. Please wait a few minutes before trying again.',
        429
      );
    }

    recentTimestamps.push(now);
    magicLinkRequestsByEmail.set(normalizedEmail, recentTimestamps);

    const { token } = TokenService.generateMagicToken(user.id, user.email, user.role, deviceNonce);
    // Pre-generate paired 6-digit code (kept hidden until link is tapped on a different device)
    TokenService.generateMagicCode(user.id, user.email);
    const baseUrl = ENV.STUDENT_PORTAL_URL.replace(/\/$/, '');
    const magicUrl = `${baseUrl}/verify-magic-link?token=${encodeURIComponent(token)}`;

    const emailResult = await EmailService.sendMagicLinkEmail({
      to: user.email,
      studentName: user.fullName,
      magicUrl,
    });

    if (!emailResult.success) {
      throw new AuthError(
        'EMAIL_SEND_FAILED',
        emailResult.error || 'Could not send magic link email right now. Please try again.',
        500
      );
    }

    return {
      email: user.email,
      simulated: Boolean(emailResult.simulated),
      ...(ENV.NODE_ENV !== 'production' ? { devUrl: magicUrl } : {}),
    };
  }

  static async register(
    fullName: string,
    email: string,
    password?: string,
    phoneNumber?: string,
    deviceNonce?: string,
    extra?: {
      dateOfBirth?: string;
      gender?: string;
      city?: string;
      state?: string;
      pinCode?: string;
    }
  ): Promise<{
    user: User;
    magicLink: {
      email: string;
      simulated: boolean;
      devUrl?: string;
    };
  }> {
    const existing = await AuthModel.findByEmail(email);
    if (existing) {
      throw new AuthError('EMAIL_EXISTS', 'An account with this email already exists', 400);
    }

    const normalizedPhone = normalizePhone(phoneNumber);
    if (normalizedPhone) {
      const phoneOwner = await AuthModel.findByPhone(normalizedPhone);
      if (phoneOwner) {
        throw new AuthError(
          'PHONE_EXISTS',
          'This mobile number is already registered to another account.',
          409
        );
      }
    }

    const passwordHash = password ? await bcrypt.hash(password, 10) : '';
    const id = `user-student-${Date.now()}`;
    const newUser: UserRecord = {
      id,
      email: email.trim().toLowerCase(),
      fullName,
      phoneNumber: normalizedPhone,
      role: 'student',
      dateOfBirth: extra?.dateOfBirth,
      gender: extra?.gender,
      city: extra?.city,
      state: extra?.state,
      pinCode: extra?.pinCode,
      goals: [],
      onboardingCompleted: false,
      onboardingSkipped: false,
      isBlocked: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      passwordHash,
    };

    const created = await AuthModel.create(newUser);
    const magicLink = await this.issueMagicLinkForUser(created, deviceNonce);
    return {
      user: this.toSafeUser(created),
      magicLink,
    };
  }

  static async refresh(refreshToken: string): Promise<AuthSession> {
    const decoded = TokenService.verifyRefreshToken(refreshToken);
    const user = await AuthModel.findById(decoded.sub);
    if (!user || user.isBlocked) {
      throw new AuthError('INVALID_SESSION', 'Invalid session', 401);
    }

    return this.createSession(user);
  }

  /**
   * Checks if the email is registered and dispatches a 15-minute single-use Magic Link email
   */
  static async sendMagicLink(email: string, deviceNonce?: string): Promise<{
    email: string;
    simulated: boolean;
    devUrl?: string;
  }> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await AuthModel.findByEmail(normalizedEmail);
    if (!user) {
      throw new AuthError(
        'NO_ACCOUNT_FOUND',
        'No registered student account found with this email. Please verify your email or sign in with Google.',
        404,
        { email: normalizedEmail }
      );
    }

    if (user.isBlocked) {
      throw new AuthError('ACCOUNT_BLOCKED', 'Account is deactivated. Please contact support.', 403);
    }

    return this.issueMagicLinkForUser(user, deviceNonce);
  }

  /**
   * Verifies a single-use Magic Link token:
   * - Same device (matching deviceNonce): logs in directly and returns { mode: 'direct_login', ...session }.
   * - Different device (no/mismatched deviceNonce): reveals the 6-digit OTP to enter on the original device.
   */
  static async verifyMagicLink(
    token: string,
    deviceNonce?: string
  ): Promise<
    | ({ mode: 'direct_login' } & AuthSession)
    | { mode: 'cross_device_otp'; email: string; code: string }
  > {
    let decoded;
    try {
      decoded = TokenService.verifyMagicToken(token);
    } catch (err: any) {
      const msg = err?.message || 'Invalid or expired magic link';
      const code = msg.toLowerCase().includes('expired') ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
      throw new AuthError(code, msg, 401);
    }

    const user = (await AuthModel.findById(decoded.sub)) || (await AuthModel.findByEmail(decoded.email));
    if (!user) {
      throw new AuthError('USER_NOT_FOUND', 'No account found for this magic link.', 404);
    }

    if (user.isBlocked) {
      throw new AuthError('ACCOUNT_BLOCKED', 'Account is deactivated. Please contact support.', 403);
    }

    // Consume magic link token so it can never be replayed
    TokenService.consumeMagicToken(decoded.jti, decoded.exp);

    if (TokenService.isSameDevice(decoded, deviceNonce)) {
      // Same browser/device: direct login with no OTP required; clean up unused OTP
      TokenService.invalidateMagicCode(user.email);
      return {
        mode: 'direct_login',
        ...this.createSession(user),
      };
    }

    // Different device: reveal the 6-digit OTP to type into the waiting device
    const code = TokenService.getActiveMagicCode(user.email) || TokenService.generateMagicCode(user.id, user.email);
    return {
      mode: 'cross_device_otp',
      email: user.email,
      code,
    };
  }

  /**
   * Verifies a 6-digit email login code and issues authenticated session tokens
   */
  static async verifyMagicCode(email: string, code: string): Promise<AuthSession> {
    let verified;
    try {
      verified = TokenService.verifyMagicCode(email, code);
    } catch (err: any) {
      throw new AuthError('INVALID_CODE', err?.message || 'Invalid or expired verification code.', 401);
    }

    const user =
      (verified.userId ? await AuthModel.findById(verified.userId) : undefined) ||
      (await AuthModel.findByEmail(email));
    if (!user) {
      throw new AuthError('USER_NOT_FOUND', 'No account found for this verification code.', 404);
    }

    if (user.isBlocked) {
      throw new AuthError('ACCOUNT_BLOCKED', 'Account is deactivated. Please contact support.', 403);
    }

    return this.createSession(user);
  }

  /**
   * Saves "A little about you" onboarding answers or skip status into PostgreSQL
   */
  static async saveOnboarding(
    userId: string,
    input: {
      fullName?: string;
      phoneNumber?: string;
      avatarUrl?: string;
      gender?: string;
      city?: string;
      state?: string;
      pinCode?: string;
      dateOfBirth?: string;
      birthTime?: string;
      preferredLanguage?: string;
      notifyClasses?: boolean;
      notifyConsultations?: boolean;
      notifyUpdates?: boolean;
      goals?: string[];
      skipped?: boolean;
    }
  ): Promise<User> {
    const normalizedPhone =
      input.phoneNumber !== undefined ? normalizePhone(input.phoneNumber) : undefined;
    if (normalizedPhone) {
      const phoneOwner = await AuthModel.findByPhone(normalizedPhone);
      if (phoneOwner && phoneOwner.id !== userId) {
        throw new AuthError(
          'PHONE_EXISTS',
          'This mobile number is already registered to another account.',
          409
        );
      }
    }

    const updated = await AuthModel.updateOnboarding(userId, {
      ...input,
      ...(input.phoneNumber !== undefined ? { phoneNumber: normalizedPhone || '' } : {}),
    });
    if (!updated) {
      throw new AuthError('USER_NOT_FOUND', 'Authenticated student account not found.', 404);
    }
    return this.toSafeUser(updated);
  }

  /**
   * Authenticates a student using a Google OAuth 2.0 ID token credential (or dev mock profile)
   * TODO(auth): Enforce real Google OAuth2 ID token verification via GOOGLE_CLIENT_ID in production.
   */
  static async loginWithGoogle(input: {
    credential?: string;
    email?: string;
    fullName?: string;
    avatarUrl?: string;
    mode?: 'login' | 'signup';
  }): Promise<AuthSession> {
    let verifiedEmail: string | undefined;
    let verifiedName: string | undefined;
    let verifiedPicture: string | undefined;

    if (input.credential) {
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: input.credential,
          audience: ENV.GOOGLE_CLIENT_ID || undefined,
        });
        const payload = ticket.getPayload();
        if (!payload?.email || !payload.email_verified) {
          throw new AuthError('GOOGLE_UNVERIFIED_EMAIL', 'Google account email is not verified.', 401);
        }
        verifiedEmail = payload.email;
        verifiedName = payload.name || payload.email.split('@')[0];
        verifiedPicture = payload.picture;
      } catch (err: any) {
        if (err instanceof AuthError) throw err;
        throw new AuthError('GOOGLE_AUTH_FAILED', 'Failed to verify Google Sign-In token.', 401);
      }
    } else if (ENV.NODE_ENV !== 'production' && !ENV.GOOGLE_CLIENT_ID && input.email) {
      // Development-only sandbox mode when Google Cloud Client ID is not yet configured
      verifiedEmail = input.email;
      verifiedName = input.fullName || input.email.split('@')[0];
      verifiedPicture = input.avatarUrl;
    } else {
      throw new AuthError('GOOGLE_AUTH_FAILED', 'Google ID token credential is required.', 401);
    }

    const normalizedEmail = verifiedEmail.trim().toLowerCase();
    const existing = await AuthModel.findByEmail(normalizedEmail);

    if (!existing && input.mode !== 'signup') {
      throw new AuthError(
        'NO_ACCOUNT_FOUND',
        'No registered student account found for this Google email.',
        404,
        {
          email: normalizedEmail,
          fullName: verifiedName || 'Student',
          avatarUrl: verifiedPicture,
        }
      );
    }

    const user = await AuthModel.upsertGoogleStudent({
      email: normalizedEmail,
      fullName: verifiedName || 'Student',
      avatarUrl: verifiedPicture,
    });

    if (user.isBlocked) {
      throw new AuthError('ACCOUNT_BLOCKED', 'Account is deactivated. Please contact support.', 403);
    }

    return this.createSession(user);
  }
}
