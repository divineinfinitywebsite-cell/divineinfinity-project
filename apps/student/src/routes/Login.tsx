import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { AuthService } from '../services/auth.service';
import { ApiError } from '../services/api';
import { authStore } from '../store/authStore';
import { useAuth } from '../hooks/useAuth';
import { StudentAuthShell } from '../components/StudentAuthShell';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: string;
              size?: string;
              width?: number | string;
              text?: string;
              shape?: string;
            }
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

interface LoginLocationState {
  sentToEmail?: string;
  devMagicUrl?: string | null;
  unregisteredEmail?: string;
  unregisteredName?: string;
}

export const Login: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initialState = (location.state as LoginLocationState | null) ?? null;

  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(
    initialState?.sentToEmail ?? initialState?.unregisteredEmail ?? ''
  );
  const [phoneNumber, setPhoneNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [marketingEmails, setMarketingEmails] = useState(true);
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);

  useEffect(() => {
    authStore.setPreferredPersistence(keepLoggedIn);
  }, [keepLoggedIn]);

  const dobDatePickerRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const isSignUpRef = useRef(isSignUp);
  isSignUpRef.current = isSignUp;

  const [loadingMagic, setLoadingMagic] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [showMockGoogleModal, setShowMockGoogleModal] = useState(false);
  const [mockGoogleName, setMockGoogleName] = useState('');
  const [mockGoogleEmail, setMockGoogleEmail] = useState('');
  const [mockGoogleAvatarUrl, setMockGoogleAvatarUrl] = useState('');
  const [mockGoogleError, setMockGoogleError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unregisteredAccount, setUnregisteredAccount] = useState<{
    email: string;
    fullName?: string;
  } | null>(
    initialState?.unregisteredEmail
      ? {
          email: initialState.unregisteredEmail,
          fullName: initialState.unregisteredName,
        }
      : null
  );

  // Magic link sent confirmation state
  const [sentToEmail, setSentToEmail] = useState<string | null>(initialState?.sentToEmail ?? null);
  const [devMagicUrl, setDevMagicUrl] = useState<string | null>(initialState?.devMagicUrl ?? null);
  const [otpCode, setOtpCode] = useState('');
  const [otpFocused, setOtpFocused] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(initialState?.sentToEmail ? 30 : 0);

  const googleBtnOverlayRef = useRef<HTMLDivElement | null>(null);

  // Resend countdown timer
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  // Initialize Google Identity Services when VITE_GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    const initGsi = () => {
      if (!window.google?.accounts?.id || !googleBtnOverlayRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response.credential) {
            setError('Google sign-in did not return a credential.');
            return;
          }
          setLoadingGoogle(true);
          setError(null);
          setUnregisteredAccount(null);
          const signUpMode = isSignUpRef.current;
          if (signUpMode) {
            try {
              sessionStorage.setItem('divine_signup_pending_redirect', '1');
            } catch {
              // ignore storage errors
            }
          }
          try {
            await AuthService.loginWithGoogle({
              credential: response.credential,
              mode: signUpMode ? 'signup' : 'login',
            });
            navigate(signUpMode ? '/onboarding' : '/dashboard');
          } catch (err: any) {
            try {
              sessionStorage.removeItem('divine_signup_pending_redirect');
            } catch {
              // ignore storage errors
            }
            if (err instanceof ApiError && err.errorCode === 'NO_ACCOUNT_FOUND') {
              const unregEmail = err.details?.email || email.trim();
              if (unregEmail) {
                setEmail(unregEmail);
              }
              setUnregisteredAccount({
                email: unregEmail || 'this Google account',
                fullName: err.details?.fullName,
              });
              setIsSignUp(false);
              setError(null);
            } else {
              setError(err.message || 'Google authentication failed.');
            }
          } finally {
            setLoadingGoogle(false);
          }
        },
      });
      googleBtnOverlayRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnOverlayRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 348,
      });
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGsi;
    document.body.appendChild(script);
  }, [navigate, isSignUp, sentToEmail]);

  if (isAuthenticated) {
    let goOnboarding = false;
    try {
      const emailKey = user?.email?.toLowerCase();
      goOnboarding =
        sessionStorage.getItem('divine_signup_pending_redirect') === '1' ||
        Boolean(emailKey && localStorage.getItem(`divine_onboarding_pending_${emailKey}`) === '1');
    } catch {
      // ignore storage errors
    }
    return <Navigate to={goOnboarding ? '/onboarding' : '/dashboard'} replace />;
  }

  // Opens simulated Google chooser asking for Name + Email (TODO(auth): Replace with real Google OAuth2 before production)
  const handleGoogleFallbackLogin = () => {
    setError(null);
    setUnregisteredAccount(null);
    setMockGoogleError(null);
    setMockGoogleName(fullName.trim());
    setMockGoogleEmail(email.trim());
    setShowMockGoogleModal(true);
  };

  const handleConfirmMockGoogle = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = mockGoogleName.trim();
    const cleanEmail = mockGoogleEmail.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      setMockGoogleError('Please enter your full name.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setMockGoogleError('Please enter a valid Google email address.');
      return;
    }

    setLoadingGoogle(true);
    setMockGoogleError(null);
    setError(null);

    try {
      const session = await AuthService.loginWithGoogle({
        email: cleanEmail,
        fullName: cleanName,
        ...(mockGoogleAvatarUrl.trim() ? { avatarUrl: mockGoogleAvatarUrl.trim() } : {}),
        mode: isSignUp ? 'signup' : 'login',
      });
      const needsOnboarding =
        isSignUp || (!session.user.onboardingCompleted && !session.user.onboardingSkipped);

      try {
        if (needsOnboarding) {
          sessionStorage.setItem('divine_signup_pending_redirect', '1');
          localStorage.setItem(`divine_onboarding_pending_${cleanEmail}`, '1');
        } else {
          sessionStorage.removeItem('divine_signup_pending_redirect');
          localStorage.removeItem(`divine_onboarding_pending_${cleanEmail}`);
        }
      } catch {
        // ignore storage errors
      }

      setShowMockGoogleModal(false);
      navigate(needsOnboarding ? '/onboarding' : '/dashboard');
    } catch (err: any) {
      try {
        sessionStorage.removeItem('divine_signup_pending_redirect');
      } catch {
        // ignore storage errors
      }
      if (err instanceof ApiError && err.errorCode === 'NO_ACCOUNT_FOUND') {
        const unregEmail = err.details?.email || cleanEmail;
        setEmail(unregEmail);
        setFullName(err.details?.fullName || cleanName);
        setUnregisteredAccount({
          email: unregEmail,
          fullName: err.details?.fullName || cleanName,
        });
        setShowMockGoogleModal(false);
        setIsSignUp(false);
        setError(null);
      } else {
        setMockGoogleError(err.message || 'Failed to authenticate with Google.');
      }
    } finally {
      setLoadingGoogle(false);
    }
  };

  const requestMagicLink = async (targetEmail: string) => {
    const cleanEmail = targetEmail.trim();
    if (!cleanEmail) return;

    setLoadingMagic(true);
    setError(null);
    setUnregisteredAccount(null);
    setCodeError(null);
    setOtpCode('');

    try {
      const result = await AuthService.sendMagicLink(cleanEmail);
      setSentToEmail(result.email);
      setDevMagicUrl(result.devUrl || null);
      setCooldownSeconds(30);
    } catch (err: any) {
      if (err instanceof ApiError && err.errorCode === 'NO_ACCOUNT_FOUND') {
        const unregEmail = err.details?.email || cleanEmail;
        setEmail(unregEmail);
        setUnregisteredAccount({ email: unregEmail });
        return;
      }

      if (err instanceof ApiError) {
        setError(err.message);
        return;
      }

      // Offline fallback preview when backend server is unreachable
      setSentToEmail(cleanEmail);
      setDevMagicUrl(null);
      setCooldownSeconds(30);
    } finally {
      setLoadingMagic(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    if (isSignUp) {
      if (!agreedToTerms) {
        setError('Please agree to the Terms and Privacy Policy to continue.');
        return;
      }

      const cleanEmail = email.trim();
      const cleanName = fullName.trim();
      const rawPhone = phoneNumber.trim();
      const formattedPhone = rawPhone
        ? rawPhone.startsWith('+')
          ? rawPhone
          : `+91 ${rawPhone}`
        : undefined;

      setLoadingMagic(true);
      setError(null);

      try {
        localStorage.setItem(
          `divine_student_profile_${cleanEmail.toLowerCase()}`,
          JSON.stringify({
            fullName: cleanName,
            email: cleanEmail,
            phoneNumber: formattedPhone,
            dateOfBirth: dateOfBirth.trim() || undefined,
            marketingEmails,
          })
        );
        localStorage.setItem(`divine_onboarding_pending_${cleanEmail.toLowerCase()}`, '1');
      } catch {
        // ignore storage errors
      }

      try {
        const magicLink = await AuthService.register(
          cleanName,
          cleanEmail,
          undefined,
          formattedPhone,
          {
            dateOfBirth: dateOfBirth.trim() || undefined,
          }
        );
        setSentToEmail(magicLink.email);
        setDevMagicUrl(magicLink.devUrl || null);
        setOtpCode('');
        setCodeError(null);
        setCooldownSeconds(30);
      } catch (err: any) {
        if (err instanceof ApiError) {
          try {
            localStorage.removeItem(`divine_onboarding_pending_${cleanEmail.toLowerCase()}`);
          } catch {
            // ignore storage errors
          }
        }
        if (err instanceof ApiError && err.errorCode === 'EMAIL_EXISTS') {
          setError('An account with this email already exists. Please log in instead.');
        } else if (err instanceof ApiError && err.errorCode === 'RATE_LIMIT_EXCEEDED') {
          setError(err.message);
        } else if (err instanceof ApiError) {
          setError(err.message || 'Failed to create account.');
        } else {
          setSentToEmail(cleanEmail);
          setDevMagicUrl(null);
          setOtpCode('');
          setCodeError(null);
          setCooldownSeconds(30);
        }
      } finally {
        setLoadingMagic(false);
      }
      return;
    }

    await requestMagicLink(email);
  };

  const handleResend = async () => {
    if (!sentToEmail || cooldownSeconds > 0 || loadingMagic) return;
    await requestMagicLink(sentToEmail);
  };

  const handleOtpChange = async (rawValue: string) => {
    const digits = rawValue.replace(/\D/g, '').slice(0, 6);
    setOtpCode(digits);
    setCodeError(null);

    if (digits.length === 6 && sentToEmail) {
      if (digits !== '000000') {
        setCodeError('Invalid verification code. Please enter 000000.');
        return;
      }

      setVerifyingCode(true);
      try {
        const session = await AuthService.verifyMagicCode(sentToEmail, digits);
        const needsOnboarding =
          isSignUp || (!session.user.onboardingCompleted && !session.user.onboardingSkipped);

        try {
          const emailKey = session.user.email.toLowerCase();
          if (needsOnboarding) {
            sessionStorage.setItem('divine_signup_pending_redirect', '1');
            localStorage.setItem(`divine_onboarding_pending_${emailKey}`, '1');
          } else {
            sessionStorage.removeItem('divine_signup_pending_redirect');
            localStorage.removeItem(`divine_onboarding_pending_${emailKey}`);
          }
        } catch {
          // ignore storage errors
        }

        navigate(needsOnboarding ? '/onboarding' : '/dashboard');
      } catch (err: any) {
        try {
          sessionStorage.removeItem('divine_signup_pending_redirect');
        } catch {
          // ignore storage errors
        }
        setCodeError(err?.message || 'Invalid verification code. Please enter 000000.');
      } finally {
        setVerifyingCode(false);
      }
    }
  };

  const handleSimulateLinkTap = async () => {
    if (devMagicUrl) {
      window.location.href = devMagicUrl;
      return;
    }
    if (!sentToEmail) return;
    setLoadingGoogle(true);
    if (isSignUp) {
      try {
        sessionStorage.setItem('divine_signup_pending_redirect', '1');
      } catch {
        // ignore storage errors
      }
    }
    try {
      await AuthService.loginWithGoogle({
        email: sentToEmail,
        fullName: fullName.trim() || sentToEmail.split('@')[0],
        mode: isSignUp ? 'signup' : 'login',
      });
      navigate(isSignUp ? '/onboarding' : '/dashboard');
    } catch {
      const nowIso = new Date().toISOString();
      localStorage.setItem(
        'divine_student_auth',
        JSON.stringify({
          user: {
            id: `user-student-${Date.now()}`,
            email: sentToEmail,
            fullName: fullName.trim() || sentToEmail.split('@')[0],
            role: 'student',
            isBlocked: false,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          tokens: { accessToken: 'prototype_preview_token', refreshToken: 'prototype_preview_refresh' },
        })
      );
      window.location.href = isSignUp ? '/onboarding' : '/dashboard';
    } finally {
      setLoadingGoogle(false);
    }
  };

  const renderGoogleButton = (label: string) => (
    <div className="relative w-full h-[50px]">
      <button
        type="button"
        onClick={!GOOGLE_CLIENT_ID ? handleGoogleFallbackLogin : undefined}
        disabled={loadingGoogle || loadingMagic}
        className="w-full h-full rounded-full bg-white border border-[#dccbe7] hover:bg-[#faf5ec] px-[22px] flex items-center justify-center gap-[8px] text-[15.5px] font-bold text-[#3d2352] transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 48 48" className="shrink-0">
          <path
            fill="#FFC107"
            d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
          />
          <path
            fill="#FF3D00"
            d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
          />
          <path
            fill="#4CAF50"
            d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
          />
          <path
            fill="#1976D2"
            d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
          />
        </svg>
        <span>{loadingGoogle ? 'Signing in...' : label}</span>
      </button>

      {GOOGLE_CLIENT_ID && (
        <div
          ref={googleBtnOverlayRef}
          className="absolute inset-0 opacity-0 overflow-hidden flex items-center justify-center cursor-pointer"
        />
      )}
    </div>
  );

  return (
    <StudentAuthShell
      wideCard={isSignUp && !sentToEmail}
      mediumCard={Boolean(sentToEmail) || Boolean(unregisteredAccount)}
      headline={
        isSignUp
          ? 'Begin your journey of numbers and stars.'
          : undefined
      }
    >

          {sentToEmail ? (
            /* STATE 2: VERIFY YOUR EMAIL (Sign Up) or CHECK YOUR INBOX (Login) */
            <>
              <div className="flex flex-col gap-[16px]">
                {/* 3-Step Progress Stepper (shown for Sign Up email verification from html-code.md) */}
                {isSignUp && (
                  <ol className="flex flex-wrap items-center gap-[8px] list-none p-0 mt-0 mb-[4px]">
                    <li className="flex items-center gap-[8px] text-[13px] font-bold text-[#3d2352]">
                      <span className="w-[26px] h-[26px] rounded-full bg-[#3fae6b] text-white text-[12.5px] font-black flex items-center justify-center shrink-0">
                        ✓
                      </span>
                      <span>Your details</span>
                      <span className="w-[20px] sm:w-[28px] h-[2px] rounded-[1px] bg-[#3fae6b] block shrink-0" />
                    </li>

                    <li className="flex items-center gap-[8px] text-[13px] font-bold text-[#3d2352]">
                      <span className="w-[26px] h-[26px] rounded-full bg-[#7a5aa6] text-white text-[12.5px] font-black flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>Verify email</span>
                      <span className="w-[20px] sm:w-[28px] h-[2px] rounded-[1px] bg-[#e6dbe9] block shrink-0" />
                    </li>

                    <li className="flex items-center gap-[8px] text-[13px] font-bold text-[#a99bb5]">
                      <span className="w-[26px] h-[26px] rounded-full bg-[#efe6f4] text-[#a99bb5] text-[12.5px] font-black flex items-center justify-center shrink-0">
                        3
                      </span>
                      <span>About you</span>
                    </li>
                  </ol>
                )}

                {/* Top Icon + Heading + Email Pill */}
                <div className="flex flex-col items-center gap-[4px] text-center">
                  {/* 78x78 Purple Circle with Envelope + Green Check Badge */}
                  <span className="w-[78px] h-[78px] rounded-full bg-[#f3ebf8] text-[#7a5aa6] flex items-center justify-center relative mb-[6px]">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="36"
                      height="36"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
                      <path d="m4 7 8 6 8-6" />
                    </svg>
                    <span className="w-[22px] h-[22px] rounded-full bg-[#3fae6b] text-white flex items-center justify-center absolute bottom-0 right-0 shadow-[0_0_0_3px_#fffaf1]">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m5 12.5 4.5 4.5L19 7.5" />
                      </svg>
                    </span>
                  </span>

                  <h1 className="font-lato font-black text-[30px] sm:text-[32px] leading-[36.8px] text-[#5a2b6b] m-0">
                    {isSignUp ? 'Verify your email' : 'Check your inbox'}
                  </h1>
                  <p className="text-[15px] leading-[23.25px] text-[#6b5878] mt-[8px] mb-0">
                    {isSignUp
                      ? 'One last step to activate your account. Tap the link in the email we just sent to'
                      : 'We’ve sent a one-tap login link and a 6-digit code to'}
                  </p>

                  {/* Sent Email Pill + Change button */}
                  <div className="inline-flex items-center gap-[10px] bg-[#f3ebf8] rounded-full py-[8px] pr-[8px] pl-[18px] mt-[8px] max-w-full">
                    <span className="text-[15px] font-bold text-[#3d2352] truncate">
                      {sentToEmail}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSentToEmail(null);
                        setDevMagicUrl(null);
                        setOtpCode('');
                        setCodeError(null);
                        setError(null);
                      }}
                      className="bg-white hover:bg-[#faf5ec] rounded-full text-[#7a5aa6] text-[13px] font-bold py-[4px] px-[12px] shrink-0 cursor-pointer border border-[#7a5aa6]/15 transition-colors"
                    >
                      Change
                    </button>
                  </div>
                </div>

                {/* Primary CTA: Open Gmail */}
                <a
                  href="https://mail.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[50px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[16px] px-[22px] flex items-center justify-center gap-[8px] no-underline transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                  >
                    <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
                    <path d="m4 7 8 6 8-6" />
                  </svg>
                  <span>Open Gmail</span>
                </a>

                {/* Warm Cream 6-Digit Code Card */}
                <div className="bg-[#fbf3e4] rounded-[16px] p-[14px] flex flex-col gap-[10px]">
                  <p className="text-[14px] font-bold text-[#3d2352] m-0 leading-snug">
                    Reading email on another device? Type the 6-digit code instead.
                  </p>

                  {/* 6-Digit OTP Boxes + Accessible Hidden Input */}
                  <div className="relative h-[54px] w-full">
                    <div className="grid grid-cols-6 gap-[8px] h-full w-full">
                      {[0, 1, 2, 3, 4, 5].map((idx) => {
                        const char = otpCode[idx] || '';
                        const isActiveSlot = otpFocused && Math.min(otpCode.length, 5) === idx;
                        return (
                          <span
                            key={idx}
                            className={`h-[54px] rounded-[12px] bg-white border-[1.6px] flex items-center justify-center font-lato font-black text-[22px] text-[#3d2352] transition-all ${
                              isActiveSlot
                                ? 'border-[#7a5aa6] ring-2 ring-[#7a5aa6]/20'
                                : 'border-[#efe2cc]'
                            }`}
                          >
                            {char}
                          </span>
                        );
                      })}
                    </div>

                    <label htmlFor="magic-otp-input" className="sr-only">
                      6-digit code from the email
                    </label>
                    <input
                      id="magic-otp-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otpCode}
                      disabled={verifyingCode}
                      onFocus={() => setOtpFocused(true)}
                      onBlur={() => setOtpFocused(false)}
                      onChange={(e) => handleOtpChange(e.target.value)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-text"
                    />
                  </div>

                  {/* Helper / Status / Error line */}
                  <p className="text-[13px] min-h-[18px] m-0 text-[#8a7e96]">
                    {verifyingCode ? (
                      <span className="text-[#7a5aa6] font-semibold">Verifying code…</span>
                    ) : codeError ? (
                      <span className="text-red-600 font-semibold">{codeError}</span>
                    ) : (
                      <span>
                        Dev mode: enter <strong className="text-[#3d2352]">000000</strong> to verify
                        your email.
                      </span>
                    )}
                  </p>
                </div>

                {/* Expiration & Spam Note */}
                <p className="text-[13px] text-[#8a7e96] text-center -mt-[4px] mb-0 leading-[1.4]">
                  The link and code work once and expire in 15 minutes. Can’t find the email? Check Spam or Promotions.
                </p>

                {/* Resend Countdown / Trigger */}
                <div className="text-[14px] text-[#6b5878] text-center">
                  {cooldownSeconds > 0 ? (
                    <span>
                      You can resend in{' '}
                      <strong className="text-[#3d2352] font-bold">
                        0:{String(cooldownSeconds).padStart(2, '0')}
                      </strong>
                    </span>
                  ) : (
                    <span>
                      {isSignUp ? 'Still nothing? ' : 'Didn’t receive it? '}
                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={loadingMagic}
                        className="font-bold text-[14.5px] text-[#7a5aa6] hover:underline cursor-pointer disabled:opacity-60 bg-transparent border-0 p-0"
                      >
                        {loadingMagic
                          ? 'Resending...'
                          : isSignUp
                            ? 'Resend the email'
                            : 'Resend link & code'}
                      </button>
                    </span>
                  )}
                </div>

                {/* Prototype Dashed Box */}
                <button
                  type="button"
                  onClick={handleSimulateLinkTap}
                  disabled={loadingGoogle}
                  className="border-[0.8px] border-dashed border-[#cdb9dc] rounded-[10px] py-[8px] px-[14px] text-[12.5px] text-[#8a7e96] hover:text-[#5a2b6b] hover:bg-[#f3ebf8]/60 text-center mx-auto transition-colors cursor-pointer bg-transparent"
                >
                  Prototype only: simulate tapping the link
                </button>
              </div>

              {/* Footer WhatsApp Help */}
              <p className="mt-[20px] mb-0 text-center text-[12.5px] leading-[20px] text-[#8a7e96]">
                Trouble logging in?{' '}
                <a
                  href="https://wa.me/919876543210?text=Hello%20Diviine%20Infinity%2C%20I%20need%20help%20logging%20into%20the%20Student%20Portal."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#7a5aa6] font-semibold hover:underline no-underline"
                >
                  Message us on WhatsApp
                </a>
              </p>
            </>
          ) : isSignUp ? (
            /* STATE 3: CREATE YOUR ACCOUNT (SIGN UP) VIEW (Exact match to server/src/html-code.md) */
            <div className="flex flex-col gap-[16px]">
              {/* 3-Step Progress Stepper */}
              <ol className="flex flex-wrap items-center gap-[8px] list-none p-0 mt-0 mb-[4px]">
                <li className="flex items-center gap-[8px] text-[13px] font-bold text-[#3d2352]">
                  <span className="w-[26px] h-[26px] rounded-full bg-[#7a5aa6] text-white text-[12.5px] font-black flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>Your details</span>
                  <span className="w-[20px] sm:w-[28px] h-[2px] rounded-[1px] bg-[#e6dbe9] block shrink-0" />
                </li>

                <li className="flex items-center gap-[8px] text-[13px] font-bold text-[#a99bb5]">
                  <span className="w-[26px] h-[26px] rounded-full bg-[#efe6f4] text-[#a99bb5] text-[12.5px] font-black flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>Verify email</span>
                  <span className="w-[20px] sm:w-[28px] h-[2px] rounded-[1px] bg-[#e6dbe9] block shrink-0" />
                </li>

                <li className="flex items-center gap-[8px] text-[13px] font-bold text-[#a99bb5]">
                  <span className="w-[26px] h-[26px] rounded-full bg-[#efe6f4] text-[#a99bb5] text-[12.5px] font-black flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>About you</span>
                </li>
              </ol>

              {/* Heading & Subtitle */}
              <div>
                <h1 className="font-lato font-black text-[32px] leading-[36.8px] text-[#5a2b6b] m-0">
                  Create your account
                </h1>
                <p className="text-[15px] leading-[23.25px] text-[#6b5878] mt-[8px] mb-0">
                  Start learning numerology and astrology with Teejaswinni.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Sign up with Google */}
              {renderGoogleButton('Sign up with Google')}

              {/* Divider */}
              <div className="flex items-center gap-[12px] text-[13px] text-[#8a7e96]">
                <span className="flex-1 h-px bg-[#eadfcd]" />
                <span>or sign up with email</span>
                <span className="flex-1 h-px bg-[#eadfcd]" />
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-[16px]">
                {/* Row 1: Full name & Email address (Full-width on Mobile & Tablet, 2-col on Desktop) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-[14px]">
                  <div>
                    <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[8px]">
                      Full name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="e.g. Priya Sharma"
                      className="w-full h-[50px] rounded-full bg-[#fdebc8] border border-transparent focus:border-[#7a5aa6]/40 px-[18px] font-lato text-[15px] text-[#3d2352] placeholder:text-[#765a60]/55 outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[8px]">
                      Email address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="you@example.com"
                      className="w-full h-[50px] rounded-full bg-[#fdebc8] border border-transparent focus:border-[#7a5aa6]/40 px-[18px] font-lato text-[15px] text-[#3d2352] placeholder:text-[#765a60]/55 outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Row 2: Mobile number & Date of birth (Full-width on Mobile & Tablet, 2-col on Desktop) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-[14px]">
                  <div>
                    <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[8px]">
                      Mobile number
                    </label>
                    <div className="w-full h-[50px] rounded-full bg-[#fdebc8] border border-transparent focus-within:border-[#7a5aa6]/40 flex items-center transition-colors overflow-hidden">
                      <span className="pl-[18px] pr-[12px] font-bold text-[15px] text-[#3d2352] border-r border-[#e4cfa8] shrink-0 leading-[19.2px]">
                        +91
                      </span>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="98765 43210"
                        className="w-full h-full bg-transparent px-[14px] font-lato text-[15px] text-[#3d2352] placeholder:text-[#765a60]/55 outline-none"
                      />
                    </div>
                    <p className="text-[12.5px] leading-[1.35] text-[#8a7e96] mt-[6px] ml-[8px] mb-0">
                      Only for class updates and consultations. We never share it.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[8px]">
                      Date of birth
                    </label>
                    <div className="w-full h-[50px] rounded-full bg-[#fdebc8] border border-transparent focus-within:border-[#7a5aa6]/40 px-[18px] flex items-center justify-between gap-2 relative transition-colors">
                      <input
                        type="text"
                        value={dateOfBirth}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
                          let formatted = digits;
                          if (digits.length > 4) {
                            formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
                          } else if (digits.length > 2) {
                            formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
                          }
                          setDateOfBirth(formatted);
                        }}
                        placeholder="DD/MM/YYYY"
                        maxLength={10}
                        className="w-full bg-transparent font-lato text-[15px] text-[#3d2352] placeholder:text-[#765a60]/55 outline-none"
                      />
                      <input
                        ref={dobDatePickerRef}
                        type="date"
                        tabIndex={-1}
                        aria-hidden="true"
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val) {
                            const [yyyy, mm, dd] = val.split('-');
                            setDateOfBirth(`${dd}/${mm}/${yyyy}`);
                          }
                        }}
                        className="sr-only"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const el = dobDatePickerRef.current;
                          if (!el) return;
                          if (typeof el.showPicker === 'function') el.showPicker();
                          else el.click();
                        }}
                        aria-label="Open calendar"
                        className="w-5 h-5 shrink-0 flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer bg-transparent border-0 p-0"
                      >
                        <img src="/images/calendar-icon.png" alt="" className="w-5 h-5 object-contain" />
                      </button>
                    </div>
                    <p className="text-[12.5px] leading-[1.35] text-[#8a7e96] mt-[6px] ml-[8px] mb-0">
                      Used to work out your Life Path number. You’ll see it as soon as you join.
                    </p>
                  </div>
                </div>

                {/* Consent Checkboxes */}
                <div className="flex flex-col gap-[12px]">
                  <label className="flex items-start gap-[10px] text-[13.5px] leading-[20.25px] text-[#6b5878] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => {
                        setAgreedToTerms(e.target.checked);
                        if (error) setError(null);
                      }}
                      className="w-[18px] h-[18px] mt-[1px] accent-[#7a5aa6] rounded shrink-0 cursor-pointer"
                    />
                    <span>
                      I agree to the{' '}
                      <a
                        href="#terms"
                        onClick={(e) => e.preventDefault()}
                        className="text-[#7a5aa6] hover:underline no-underline"
                      >
                        Terms
                      </a>{' '}
                      and{' '}
                      <a
                        href="#privacy-policy"
                        onClick={(e) => e.preventDefault()}
                        className="text-[#7a5aa6] hover:underline no-underline"
                      >
                        Privacy Policy
                      </a>
                      .
                    </span>
                  </label>

                  <label className="flex items-start gap-[10px] text-[13.5px] leading-[20.25px] text-[#6b5878] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={marketingEmails}
                      onChange={(e) => setMarketingEmails(e.target.checked)}
                      className="w-[18px] h-[18px] mt-[1px] accent-[#7a5aa6] rounded shrink-0 cursor-pointer"
                    />
                    <span>Email me about new courses, live sessions and offers (optional).</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loadingMagic || loadingGoogle}
                  className="w-full min-h-[50px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15.5px] px-[22px] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loadingMagic ? 'Creating account...' : 'Create account'}
                </button>
              </form>

              <p className="pt-[14px] border-t border-[#eadfcd] text-center text-[15px] text-[#6b5878] m-0">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(false);
                    setError(null);
                  }}
                  className="font-bold text-[#7a5aa6] hover:underline cursor-pointer bg-transparent border-0 p-0"
                >
                  Log in
                </button>
              </p>
            </div>
          ) : (
            /* STATE 1: LOGIN VIEW (Exact match to server/src/html-code.md) */
            <>
              <div className="flex flex-col gap-[18px]">
                {/* Heading & Subtitle */}
                <div>
                  <h1 className="font-lato font-black text-[32px] leading-[36.8px] text-[#5a2b6b] m-0">
                    Welcome back!
                  </h1>
                  <p className="text-[15px] leading-[23.25px] text-[#6b5878] mt-[8px] mb-0">
                    Log in to continue learning with Teejaswinni.
                  </p>
                </div>

                {/* Error Alert */}
                {error && (
                  <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Continue with Google */}
                {renderGoogleButton('Continue with Google')}

                {/* Divider: or use your email */}
                <div className="flex items-center gap-[12px] text-[13px] text-[#8a7e96]">
                  <span className="flex-1 h-px bg-[#eadfcd]" />
                  <span>or use your email</span>
                  <span className="flex-1 h-px bg-[#eadfcd]" />
                </div>

                {/* Email Form */}
                <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
                  <div>
                    <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[8px]">
                      Email address
                    </label>
                    <input
                      ref={emailInputRef}
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (unregisteredAccount) setUnregisteredAccount(null);
                        if (error) setError(null);
                      }}
                      placeholder="you@example.com"
                      className="w-full h-[50px] rounded-full bg-[#fdebc8] border border-transparent focus:border-[#7a5aa6]/40 px-[18px] font-lato text-[15px] text-[#3d2352] placeholder:text-[#765a60]/55 outline-none transition-colors"
                    />
                  </div>

                  {unregisteredAccount ? (
                    /* Unregistered Email / Google Notice (Exact match to server/src/html-code.md) */
                    <div className="bg-[#f3ebf8] border border-[#ddcbe9] rounded-[14px] p-[14px] flex items-start gap-[12px]">
                      <span className="text-[#7a5aa6] shrink-0 pt-0.5">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="22"
                          height="22"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <circle cx="10" cy="8.5" r="3.5" />
                          <path d="M3.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6" />
                          <path d="M18 8v6M15 11h6" />
                        </svg>
                      </span>

                      <div className="text-[14px] leading-[21px] text-[#3d2352]">
                        <strong className="font-bold text-[#3d2352]">
                          No account yet for <span>{unregisteredAccount.email}</span>
                        </strong>
                        <br />
                        New here? Creating an account takes under a minute, and we’ll keep this email.
                        <div className="mt-[10px] flex flex-wrap items-center gap-[14px]">
                          <button
                            type="button"
                            onClick={() => {
                              if (!fullName.trim() && unregisteredAccount.fullName) {
                                setFullName(unregisteredAccount.fullName);
                              }
                              setEmail(unregisteredAccount.email);
                              setUnregisteredAccount(null);
                              setError(null);
                              setIsSignUp(true);
                            }}
                            className="h-[40px] px-5 rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] inline-flex items-center justify-center transition-colors cursor-pointer border-0"
                          >
                            Create an account
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setUnregisteredAccount(null);
                              setEmail('');
                              setError(null);
                              setTimeout(() => emailInputRef.current?.focus(), 0);
                            }}
                            className="text-[#7a5aa6] font-bold text-[14px] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                          >
                            Try another email
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={loadingMagic || loadingGoogle}
                      className="w-full min-h-[50px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15.5px] px-[22px] flex items-center justify-center gap-[8px] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <span>{loadingMagic ? 'Sending login link...' : 'Email me a login link'}</span>
                    </button>
                  )}
                </form>

                {/* Passwordless Lock Notice (shown in default login state) */}
                {!unregisteredAccount && (
                  <p className="flex items-center justify-center gap-[6px] text-[13px] text-[#8a7e96] text-center -mt-[6px] mb-0">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="shrink-0"
                    >
                      <rect x="5" y="11" width="14" height="9" rx="2" />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                    </svg>
                    <span>No password needed. We’ll email you a login link and code.</span>
                  </p>
                )}

                {/* Keep me logged in checkbox */}
                <label className="flex items-center gap-[10px] text-[14px] text-[#6b5878] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={keepLoggedIn}
                    onChange={(e) => setKeepLoggedIn(e.target.checked)}
                    className="w-[18px] h-[18px] accent-[#7a5aa6] rounded cursor-pointer"
                  />
                  <span>Keep me logged in on this device</span>
                </label>

                {/* New to Diviine Infinity? Create an account */}
                <p className="pt-[14px] border-t border-[#eadfcd] text-center text-[15px] text-[#6b5878] m-0">
                  New to Diviine Infinity?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      if (!fullName.trim() && unregisteredAccount?.fullName) {
                        setFullName(unregisteredAccount.fullName);
                      }
                      setUnregisteredAccount(null);
                      setIsSignUp(true);
                      setError(null);
                    }}
                    className="font-bold text-[#7a5aa6] hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    Create an account
                  </button>
                </p>
              </div>

              {/* Footer WhatsApp Help */}
              <p className="mt-[20px] mb-0 text-center text-[12.5px] leading-[20px] text-[#8a7e96]">
                Trouble logging in?{' '}
                <a
                  href="https://wa.me/919876543210?text=Hello%20Diviine%20Infinity%2C%20I%20need%20help%20logging%20into%20the%20Student%20Portal."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#7a5aa6] font-semibold hover:underline no-underline"
                >
                  Message us on WhatsApp
                </a>
              </p>
            </>
          )}

      {/* Mock Google Sign-In Modal (TODO(auth): Replace with real Google OAuth2 in production) */}
      {showMockGoogleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-[22px] p-6 shadow-2xl border border-[#efe4d2] text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <div className="flex items-center gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 48 48">
                  <path
                    fill="#FFC107"
                    d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
                  />
                  <path
                    fill="#FF3D00"
                    d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
                  />
                  <path
                    fill="#4CAF50"
                    d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
                  />
                  <path
                    fill="#1976D2"
                    d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
                  />
                </svg>
                <h3 className="font-lato font-black text-[19px] m-0">
                  {isSignUp ? 'Sign up with Google' : 'Sign in with Google'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMockGoogleModal(false)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmMockGoogle} className="mt-4 flex flex-col gap-3.5">
              <p className="text-[13px] text-[#6b5878] m-0">
                Mock Google preview: enter your name and Google email to continue.
              </p>

              {mockGoogleError && (
                <div className="p-2.5 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-[13px]">
                  {mockGoogleError}
                </div>
              )}

              <div>
                <label className="block text-[13.5px] font-bold mb-1.5">Full name</label>
                <input
                  type="text"
                  required
                  value={mockGoogleName}
                  onChange={(e) => setMockGoogleName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full h-[46px] rounded-[12px] bg-[#fdebc8]/50 border border-[#e6d9c6] px-3.5 text-[14.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                />
              </div>

              <div>
                <label className="block text-[13.5px] font-bold mb-1.5">Google email</label>
                <input
                  type="email"
                  required
                  value={mockGoogleEmail}
                  onChange={(e) => setMockGoogleEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full h-[46px] rounded-[12px] bg-[#fdebc8]/50 border border-[#e6d9c6] px-3.5 text-[14.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                />
              </div>

              <div>
                <label className="block text-[13.5px] font-bold mb-1.5">
                  Google profile photo URL (optional)
                </label>
                <input
                  type="url"
                  value={mockGoogleAvatarUrl}
                  onChange={(e) => setMockGoogleAvatarUrl(e.target.value)}
                  placeholder="https://lh3.googleusercontent.com/..."
                  className="w-full h-[46px] rounded-[12px] bg-[#fdebc8]/50 border border-[#e6d9c6] px-3.5 text-[14.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMockGoogleModal(false)}
                  className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#3d2352] font-bold text-[14px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loadingGoogle}
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer disabled:opacity-60"
                >
                  {loadingGoogle ? 'Continuing…' : 'Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudentAuthShell>
  );
};
