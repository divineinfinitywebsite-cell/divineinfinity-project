# Student Portal Authentication & Onboarding — Production Implementation Guide

This document outlines the current state of the Student Portal authentication system (`apps/student` + `server`) and lists every configuration, backend, database, and frontend step required to move from local prototype mode to a production-ready implementation.

---

> [!WARNING]
> ## ⚠️ TEMPORARY DUMMY AUTH CHANGES (MUST REVERT BEFORE PRODUCTION)
>
> The following temporary mocks were added so Student Portal login, signup, onboarding, and database persistence can be tested end-to-end locally **without** configuring Google Cloud OAuth2 or Resend email delivery yet. **Revert every item below when enabling real OAuth2 and real Email OTP/Magic Link validation:**
>
> | File | Symbol / Area | Temporary Dummy Behavior | What to Revert / Replace in Production |
> | --- | --- | --- | --- |
> | [`server/src/modules/auth/token.service.ts`](server/src/modules/auth/token.service.ts) | `TokenService.generateMagicCode` | Hardcodes `const code = '000000'` instead of a random 6-digit OTP. | Restore `crypto.randomInt(100000, 1000000).toString()` and send via `EmailService` (Resend). |
> | [`server/src/modules/auth/token.service.ts`](server/src/modules/auth/token.service.ts) | `TokenService.verifyMagicCode` | Accepts **only `'000000'`** and bypasses `activeMagicCodes` expiry/attempt checks. | Restore per-email `activeMagicCodes` lookup, 15-minute expiry check, and 5-attempt lockout. |
> | [`server/src/modules/auth/auth.service.ts`](server/src/modules/auth/auth.service.ts) | `AuthService.loginWithGoogle` | Allows `{ email, fullName }` sandbox payload when `GOOGLE_CLIENT_ID` is unset. | Require real Google `idToken` (`credential`) verified by `OAuth2Client.verifyIdToken` with `ENV.GOOGLE_CLIENT_ID` and remove email-only fallback. |
> | [`apps/student/src/routes/Login.tsx`](apps/student/src/routes/Login.tsx) | `handleOtpChange` & OTP helper copy | Client pre-checks `digits !== '000000'` and displays `"Dev mode: enter 000000 to verify your email."`. | Remove the `'000000'` check and dev-mode helper copy so any real 6-digit OTP is submitted to `/auth/magic-link/verify-code`. |
> | [`apps/student/src/routes/Login.tsx`](apps/student/src/routes/Login.tsx) | `showMockGoogleModal` / `handleGoogleFallbackLogin` / `handleConfirmMockGoogle` | Opens a mock Google Name + Email modal instead of Google Identity Services OAuth2 popup. | Configure `VITE_GOOGLE_CLIENT_ID` in `apps/student/.env` and remove the mock Google modal and `handleConfirmMockGoogle`. |
>
> *Keep the real database persistence (`User` onboarding fields in `server/prisma/schema.prisma`, `PATCH /api/v1/auth/onboarding`, `AuthService.saveOnboarding`, and `Dashboard` `GET STARTED` checklist sync) — those are production-ready.*
>
> **TODO (Life Path Calculation)**: Replace the placeholder `33` fallback in `Onboarding.tsx` and static `33` in `Dashboard.tsx` with the consolidated sum of **Date + Month + Year** reduced to a **single digit (1–9)** by adding digits (and prompt for Date of Birth when missing, such as after Google signup).

---

## 1. Current Architecture Overview

The Student Portal (`apps/student`) currently implements the full UI and API contract for passwordless Sign Up, Login, Magic Link / 6-digit OTP verification, Unregistered Account detection, Google OAuth, Step 3 onboarding (`A little about you`), and Life Path reveal:

| Flow | Frontend Route / File | Backend Endpoint |
| --- | --- | --- |
| **Login (`Welcome back!`)** | [`apps/student/src/routes/Login.tsx`](apps/student/src/routes/Login.tsx) | `POST /api/v1/auth/magic-link/send`, `POST /api/v1/auth/google` (`mode: 'login'`) |
| **Unregistered Email / Google Notice** | [`apps/student/src/routes/Login.tsx`](apps/student/src/routes/Login.tsx) | Triggered by `404 NO_ACCOUNT_FOUND` with `details.email` / `details.fullName` |
| **Sign Up Step 1 (`Create your account`)** | [`apps/student/src/routes/Login.tsx`](apps/student/src/routes/Login.tsx) | `POST /api/v1/auth/register`, `POST /api/v1/auth/google` (`mode: 'signup'`) |
| **Sign Up Step 2 / Login Verification (`Verify your email` / `Check your inbox`)** | [`apps/student/src/routes/Login.tsx`](apps/student/src/routes/Login.tsx) | `POST /api/v1/auth/magic-link/verify-code` (6-digit OTP — currently mocked to `000000`) |
| **Magic Link Validation & Expired Link Recovery** | [`apps/student/src/routes/VerifyMagicLink.tsx`](apps/student/src/routes/VerifyMagicLink.tsx) | `POST /api/v1/auth/magic-link/verify` |
| **Sign Up Step 3 (`A little about you`) & Life Path Welcome** | [`apps/student/src/routes/Onboarding.tsx`](apps/student/src/routes/Onboarding.tsx) | `PATCH /api/v1/auth/onboarding` (persisted to PostgreSQL `User` table) |
| **Validation Schemas** | [`packages/validation/src/index.ts`](packages/validation/src/index.ts) | `registerSchema`, `sendMagicLinkSchema`, `verifyMagicLinkSchema`, `verifyMagicCodeSchema`, `googleAuthSchema`, `onboardingSchema` |

> **Freeze Note**: `apps/web/` (marketing site) is permanently frozen per `AGENTS.md`. Do not modify files under `apps/web/` for student auth work.

---

## 2. Production Checklist (What Needs to Be Done)

### Step A — Environment Variables & Third-Party Credentials

#### 1. Backend (`server/.env`)
Currently defined with dev fallbacks in [`server/src/config/env.config.ts`](server/src/config/env.config.ts):

- `NODE_ENV=production` — Disables `devUrl` exposure in `/magic-link/send` and `/register` responses, and disables email-only sandbox Google login.
- `DATABASE_URL` & `DIRECT_URL` — PostgreSQL / Supabase connection URLs required by Prisma (`server/prisma/schema.prisma`).
- `JWT_SECRET` & `JWT_REFRESH_SECRET` — Replace the default strings with strong cryptographic secrets.
- `STUDENT_PORTAL_URL` — Deployed origin of `apps/student` (e.g. `https://portal.diviineinfinity.com`) so email magic links resolve correctly.
- `CORS_ORIGIN` — Comma-separated allowed origins (including production `STUDENT_PORTAL_URL`).
- `GOOGLE_CLIENT_ID` — Google Cloud OAuth 2.0 Web Client ID used by `OAuth2Client.verifyIdToken` in `AuthService.loginWithGoogle`.
- `RESEND_API_KEY` & `EMAIL_FROM` — Validated Resend API key and custom domain sender (e.g. `Diviine Infinity <noreply@yourdomain.com>`). Without `RESEND_API_KEY`, [`EmailService`](server/src/services/email.service.ts) runs in simulated console mode.

#### 2. Student Portal (`apps/student/.env`)
- `VITE_GOOGLE_CLIENT_ID` — Same Google Cloud OAuth 2.0 Web Client ID as `GOOGLE_CLIENT_ID`.
  - In Google Cloud Console -> **APIs & Services -> Credentials -> Authorized JavaScript origins**, add `http://localhost:3001` (dev) and your production portal origin.
- `VITE_PUBLIC_SITE_URL` — Production URL of the marketing site (used by `Back to website`, `Explore courses`, and `Book a consultation` links in `StudentAuthShell.tsx` and `Onboarding.tsx`).
- `VITE_API_URL` — **Needs wiring**: [`apps/student/src/services/api.ts`](apps/student/src/services/api.ts) currently hardcodes `const API_BASE = 'http://localhost:5000/api/v1';`. Replace this with `import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'`.

---

### Step B — Database Schema & Persistent Onboarding Profile

Currently, `model User` in [`server/prisma/schema.prisma`](server/prisma/schema.prisma) only stores:
`id`, `email`, `passwordHash`, `fullName`, `phoneNumber`, `role`, `avatarUrl`, `isBlocked`, `createdAt`, `updatedAt`.

Sign Up Step 1 (`dateOfBirth`, `marketingEmails`, Terms acceptance) and Step 3 Onboarding (`gender`, `city`, `state`, `pinCode`, `goals`) are currently persisted only in browser `localStorage` (`divine_student_profile_<email>`, `divine_onboarding_pending_<email>`, `divine_onboarding_done_<email>`).

**Required changes:**
1. Extend `User` (or create a `StudentProfile` table) in `server/prisma/schema.prisma`:
   - `dateOfBirth String?`
   - `gender String?`
   - `city String?`
   - `state String?`
   - `pinCode String?`
   - `goals String[]`
   - `marketingEmails Boolean @default(false)`
   - `termsAcceptedAt DateTime?`
   - `onboardingCompleted Boolean @default(false)`
2. Run a Prisma migration (`prisma migrate dev` / `prisma migrate deploy`) and generate the client.
3. Update `AuthModel.create` and `AuthService.register` ([`server/src/modules/auth/auth.service.ts`](server/src/modules/auth/auth.service.ts)) + `AuthController.register` ([`server/src/modules/auth/auth.controller.ts`](server/src/modules/auth/auth.controller.ts)) so `dateOfBirth`, `marketingEmails`, `termsAcceptedAt`, and `deviceNonce` are passed through and persisted in PostgreSQL. (Note: `packages/validation/src/index.ts` already defines `dateOfBirth` on `registerSchema`, while `AuthController.register` currently forwards `fullName`, `email`, `password`, `phoneNumber`, `deviceNonce`.)
4. Add an authenticated endpoint (e.g. `PATCH /api/v1/auth/onboarding` or `PATCH /api/v1/users/me`) to save Step 3 fields and set `onboardingCompleted: true` on `Save and finish` or `Skip for now`.
5. Update `User` type in `@divine/types` to expose `onboardingCompleted` (and profile fields), and replace `localStorage` / `sessionStorage` onboarding flags in `Login.tsx`, `VerifyMagicLink.tsx`, and `Onboarding.tsx` with `user.onboardingCompleted === false`.
   - This also fixes **cross-device sign-up verification**: if a user registers on Laptop A and opens the magic link on Laptop A after verifying on Phone B via the 6-digit code, the server-side `onboardingCompleted` flag reliably routes them to `/onboarding` regardless of browser storage.

---

### Step C — Persistent Magic Link Tokens, OTPs & Rate Limiting

Right now, [`server/src/modules/auth/token.service.ts`](server/src/modules/auth/token.service.ts) and [`server/src/modules/auth/auth.service.ts`](server/src/modules/auth/auth.service.ts) store temporary auth state in process memory:
- `consumedMagicTokens` (`Map<string, number>`)
- `activeMagicCodes` (`Map<string, { code, userId, expiresAt, attempts }>`)
- `magicLinkRequestsByEmail` (`Map<string, number[]>`, limit `3` per `5` minutes)

In production (server restarts or horizontal scaling across multiple instances), in-memory maps lose state.

**Required changes:**
1. Create a `MagicAuthToken` table in Prisma (or store in Redis) keyed by `jti` / `email` with:
   - `tokenJti` / `consumedAt` (prevents link replay after restarts)
   - `otpCodeHash` (hash the 6-digit code instead of keeping plaintext in memory)
   - `attempts` + `maxAttempts` (e.g. lock code after 5 invalid attempts and return a clear error)
   - `expiresAt` (`15 minutes`)
2. Move magic-link request rate limiting (`magicLinkRequestsByEmail`) to Redis or a DB table / Express rate-limiter store.

---

### Step D — Production Frontend Cleanups (`apps/student`)

1. **Expired Link Google Auth ([`apps/student/src/routes/VerifyMagicLink.tsx`](apps/student/src/routes/VerifyMagicLink.tsx))**:
   - `handleContinueWithGoogle` currently calls `AuthService.loginWithGoogle` with fallback email/name (`meera.joshi@example.com`). Mount/wire Google Identity Services (`VITE_GOOGLE_CLIENT_ID`) on the expired-link card as well, using the same GSI button overlay pattern as `Login.tsx`.
2. **Gate or Remove Prototype UI & Offline Auth Bypass**:
   - In `Login.tsx`:
     - Hide or remove the `"Prototype only: simulate tapping the link"` button when not in `import.meta.env.DEV`.
     - Remove the offline `localStorage` mock auth fallback (`prototype_preview_token`) in `handleSimulateLinkTap` and the offline catch fallback in `requestMagicLink` so failed API requests surface real server/network errors rather than silently faking an inbox or dashboard session.
   - In `Onboarding.tsx`:
     - Remove or gate the `"Restart prototype"` button behind `import.meta.env.DEV`.
3. **Automatic Access Token Refresh ([`apps/student/src/services/api.ts`](apps/student/src/services/api.ts))**:
   - Intercept `401` responses (excluding `/auth/login`, `/auth/refresh`, `/auth/magic-link/*`, and `/auth/google`) and call `POST /api/v1/auth/refresh` with `tokens.refreshToken`, update `authStore`, and retry the original request before logging the student out.
4. **Terms & Privacy Policy Pages**:
   - Currently, the `"Terms"` and `"Privacy Policy"` links in Step 1 (`Login.tsx`) call `e.preventDefault()`. Create dedicated legal routes/modals inside `apps/student` (since `apps/web` is frozen) or link to your hosted legal URLs.
5. **Email Delivery & DNS Auth**:
   - Verify SPF, DKIM, and DMARC records on your sending domain in Resend (`EMAIL_FROM`) so magic-link emails arrive in Primary inboxes rather than Spam/Promotions.

---

## 3. Quick Verification Commands (Before Deploying)

Run from repository root:

```powershell
pnpm --filter @divine/validation run typecheck
pnpm --filter @divine/server run typecheck
pnpm --filter @divine/student build
```
