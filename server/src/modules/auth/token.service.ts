import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { ENV } from '../../config/env.config';
import type { AuthTokens, JwtPayload, Role } from '@divine/types';

export interface MagicLinkPayload extends JwtPayload {
  type: 'magic_link';
  jti: string;
  nonceHash?: string;
}

// Tracks single-use magic link JTIs until their natural expiry (15m)
const consumedMagicTokens = new Map<string, number>();

// Tracks single-use 6-digit login codes per email until expiry (15m)
const activeMagicCodes = new Map<
  string,
  { code: string; userId: string; expiresAt: number; attempts: number }
>();

function pruneConsumedTokens() {
  const now = Date.now();
  for (const [jti, expiresAt] of consumedMagicTokens.entries()) {
    if (now > expiresAt) {
      consumedMagicTokens.delete(jti);
    }
  }
  for (const [email, entry] of activeMagicCodes.entries()) {
    if (now > entry.expiresAt) {
      activeMagicCodes.delete(email);
    }
  }
}

export function hashDeviceNonce(nonce: string): string {
  return crypto.createHash('sha256').update(nonce).digest('hex');
}

export class TokenService {
  static generateTokens(userId: string, email: string, role: Role): AuthTokens {
    const payload: JwtPayload = { sub: userId, email, role };

    const accessToken = jwt.sign(payload, ENV.JWT_SECRET, {
      expiresIn: ENV.JWT_EXPIRES_IN as any,
    });

    const refreshToken = jwt.sign(payload, ENV.JWT_REFRESH_SECRET, {
      expiresIn: ENV.JWT_REFRESH_EXPIRES_IN as any,
    });

    return { accessToken, refreshToken };
  }

  static verifyRefreshToken(token: string): JwtPayload {
    return jwt.verify(token, ENV.JWT_REFRESH_SECRET) as JwtPayload;
  }

  /**
   * Generates a short-lived (15m) single-use JWT bound to the requesting device's nonce hash
   */
  static generateMagicToken(
    userId: string,
    email: string,
    role: Role,
    deviceNonce?: string
  ): { token: string; jti: string } {
    const jti = crypto.randomUUID();
    const payload: MagicLinkPayload = {
      sub: userId,
      email,
      role,
      type: 'magic_link',
      jti,
      ...(deviceNonce ? { nonceHash: hashDeviceNonce(deviceNonce) } : {}),
    };

    const token = jwt.sign(payload, ENV.JWT_SECRET, {
      expiresIn: '15m',
    });

    return { token, jti };
  }

  /**
   * Verifies a magic link JWT signature, expiry, type, and single-use status
   */
  static verifyMagicToken(token: string): MagicLinkPayload {
    pruneConsumedTokens();

    let decoded: MagicLinkPayload;
    try {
      decoded = jwt.verify(token, ENV.JWT_SECRET) as MagicLinkPayload;
    } catch (err: any) {
      if (err?.name === 'TokenExpiredError') {
        throw new Error('This magic link has expired. Please request a new one.');
      }
      throw new Error('This magic link is invalid or has been tampered with.');
    }

    if (decoded.type !== 'magic_link' || !decoded.jti || !decoded.sub) {
      throw new Error('Invalid magic link token payload.');
    }

    if (consumedMagicTokens.has(decoded.jti)) {
      throw new Error('This magic link has already been used. Please request a new one.');
    }

    return decoded;
  }

  /**
   * Checks whether the verifying browser matches the browser that requested the link
   */
  static isSameDevice(decoded: MagicLinkPayload, deviceNonce?: string): boolean {
    if (!decoded.nonceHash) {
      // Backwards-compatible fallback if no deviceNonce was supplied when generating token
      return true;
    }
    if (!deviceNonce) {
      return false;
    }
    return hashDeviceNonce(deviceNonce) === decoded.nonceHash;
  }

  /**
   * Marks a magic link token JTI as consumed so it cannot be replayed
   */
  static consumeMagicToken(jti: string, expSeconds?: number) {
    const expiresAtMs = expSeconds ? expSeconds * 1000 : Date.now() + 15 * 60 * 1000;
    consumedMagicTokens.set(jti, expiresAtMs);
  }

  /**
   * Generates a 6-digit one-time login code valid for 15 minutes
   * TODO(auth): Replace fixed '000000' mock OTP with crypto.randomInt(100000, 1000000) and real Resend email delivery before production.
   */
  static generateMagicCode(userId: string, email: string): string {
    pruneConsumedTokens();
    const code = '000000';
    activeMagicCodes.set(email.trim().toLowerCase(), {
      code,
      userId,
      expiresAt: Date.now() + 15 * 60 * 1000,
      attempts: 0,
    });
    return code;
  }

  /**
   * Reads the active 6-digit code for cross-device display (without consuming it)
   */
  static getActiveMagicCode(email: string): string | null {
    pruneConsumedTokens();
    const entry = activeMagicCodes.get(email.trim().toLowerCase());
    if (!entry || Date.now() > entry.expiresAt) return null;
    return entry.code;
  }

  /**
   * Invalidates any active 6-digit code for an email (e.g. when direct same-device login succeeds)
   */
  static invalidateMagicCode(email: string) {
    activeMagicCodes.delete(email.trim().toLowerCase());
  }

  /**
   * Verifies and consumes a 6-digit one-time login code for the given email
   * TODO(auth): Enforce per-email activeMagicCodes lookup instead of fixed mock '000000' before production.
   */
  static verifyMagicCode(email: string, code: string): { userId: string } {
    pruneConsumedTokens();
    const key = email.trim().toLowerCase();
    const trimmed = code.trim();
    if (trimmed !== '000000') {
      throw new Error('Invalid verification code. Please enter 000000.');
    }
    const entry = activeMagicCodes.get(key);
    activeMagicCodes.delete(key);
    return { userId: entry?.userId || '' };
  }
}
