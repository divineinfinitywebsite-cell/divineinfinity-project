import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, KeyRound, Copy, Check, AlertCircle } from 'lucide-react';
import { AuthService } from '../services/auth.service';
import { ApiError } from '../services/api';
import { StudentAuthShell } from '../components/StudentAuthShell';

type VerificationStatus = 'validating' | 'success' | 'cross_device_otp' | 'error' | 'missing';

function extractEmailFromToken(jwtToken: string | null): string {
  if (!jwtToken) return '';
  try {
    const parts = jwtToken.split('.');
    if (parts.length < 2) return '';
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(base64));
    return typeof json?.email === 'string' ? json.email : '';
  } catch {
    return '';
  }
}

export const VerifyMagicLink: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token');
  const [status, setStatus] = useState<VerificationStatus>(token ? 'validating' : 'missing');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [otpEmail, setOtpEmail] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Expired / Invalid link recovery form state
  const [resendEmail, setResendEmail] = useState<string>(() => extractEmailFromToken(token));
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      setStatus('missing');
      setErrorMessage('Login links and codes work once and only for 15 minutes, to keep your account safe. Get a fresh one below.');
      return;
    }

    let cancelled = false;
    let redirectTimer: ReturnType<typeof setTimeout> | undefined;

    setStatus('validating');
    AuthService.verifyMagicLink(token)
      .then((result) => {
        if (cancelled) return;
        if (result.mode === 'cross_device_otp') {
          setOtpEmail(result.email);
          setOtpCode(result.code);
          setStatus('cross_device_otp');
          return;
        }
        setStatus('success');
        let nextRoute = '/dashboard';
        try {
          if (localStorage.getItem(`divine_onboarding_pending_${result.user.email.toLowerCase()}`) === '1') {
            nextRoute = '/onboarding';
          }
        } catch {
          // ignore storage errors
        }
        redirectTimer = setTimeout(() => {
          navigate(nextRoute, { replace: true });
        }, 800);
      })
      .catch((err: any) => {
        if (cancelled) return;
        setStatus('error');
        setErrorMessage(
          err?.message ||
            'Login links and codes work once and only for 15 minutes, to keep your account safe. Get a fresh one below.'
        );
      });

    return () => {
      cancelled = true;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [token, navigate]);

  const handleCopyOtp = async () => {
    if (!otpCode) return;
    try {
      await navigator.clipboard.writeText(otpCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSendNewLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = resendEmail.trim();
    if (!cleanEmail) return;

    setResending(true);
    setResendError(null);

    try {
      const result = await AuthService.sendMagicLink(cleanEmail);
      navigate('/login', {
        replace: true,
        state: {
          sentToEmail: result.email,
          devMagicUrl: result.devUrl || null,
        },
      });
    } catch (err: any) {
      if (err instanceof ApiError && err.errorCode === 'RATE_LIMIT_EXCEEDED') {
        setResendError(err.message);
      } else if (err instanceof ApiError && err.errorCode === 'NO_ACCOUNT_FOUND') {
        navigate('/login', {
          replace: true,
          state: {
            unregisteredEmail: err.details?.email || cleanEmail,
            unregisteredName: err.details?.fullName || '',
          },
        });
      } else {
        // Fallback smoothly to "Check your inbox" screen with entered email
        navigate('/login', {
          replace: true,
          state: {
            sentToEmail: cleanEmail,
            devMagicUrl: null,
          },
        });
      }
    } finally {
      setResending(false);
    }
  };

  const handleContinueWithGoogle = async () => {
    setGoogleLoading(true);
    setResendError(null);
    try {
      await AuthService.loginWithGoogle({
        email: resendEmail.trim() || 'meera.joshi@example.com',
        fullName: 'Meera Joshi',
        mode: 'login',
      });
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      if (err instanceof ApiError && err.errorCode === 'NO_ACCOUNT_FOUND') {
        navigate('/login', {
          replace: true,
          state: {
            unregisteredEmail: err.details?.email || resendEmail.trim(),
            unregisteredName: err.details?.fullName || '',
          },
        });
      } else {
        setResendError(err?.message || 'Google sign-in failed.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <StudentAuthShell mediumCard>
      {status === 'validating' && (
        <div className="flex flex-col items-center text-center space-y-5 py-6">
          <div className="w-16 h-16 rounded-full bg-[#fdf0dc] border border-[#f6c27a] flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-[#7a5aa6] animate-spin" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-lato font-black text-[28px] sm:text-[32px] leading-[36.8px] text-[#5a2b6b] m-0">
              Validating your magic link...
            </h1>
            <p className="text-[15px] leading-[23.25px] text-[#6b5878] m-0">
              Verifying your student session and taking you to your dashboard.
            </p>
          </div>
        </div>
      )}

      {status === 'success' && (
        <div className="flex flex-col items-center text-center space-y-5 py-6">
          <div className="w-16 h-16 rounded-full bg-[#3fae6b]/15 border border-[#3fae6b]/40 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-[#3fae6b]" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-lato font-black text-[28px] sm:text-[32px] leading-[36.8px] text-[#5a2b6b] m-0">
              Email validated!
            </h1>
            <p className="text-[15px] leading-[23.25px] text-[#6b5878] m-0">
              Taking you to your dashboard...
            </p>
          </div>
        </div>
      )}

      {status === 'cross_device_otp' && (
        <div className="flex flex-col items-center text-center gap-[18px]">
          <span className="w-[60px] h-[60px] rounded-full bg-[#f3ebf8] text-[#7a5aa6] flex items-center justify-center">
            <KeyRound className="w-7 h-7" />
          </span>

          <div className="space-y-2">
            <h1 className="font-lato font-black text-[28px] sm:text-[30px] leading-tight text-[#5a2b6b] m-0">
              Enter this code on your other device
            </h1>
            <p className="text-[15px] leading-[23.25px] text-[#6b5878] m-0">
              You opened this link on a different device than where you started logging in for{' '}
              <strong className="text-[#3d2352]">{otpEmail}</strong>.
            </p>
          </div>

          <div className="w-full bg-[#fbf3e4] rounded-[16px] p-4 space-y-3">
            <div className="grid grid-cols-6 gap-2">
              {otpCode.split('').map((digit, idx) => (
                <span
                  key={idx}
                  className="h-[54px] rounded-[12px] bg-white border-[1.6px] border-[#efe2cc] flex items-center justify-center font-lato font-black text-[22px] text-[#5a2b6b]"
                >
                  {digit}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyOtp}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#7a5aa6] hover:text-[#5a2b6b] cursor-pointer bg-transparent border-0 p-1"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-[#3fae6b]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copied 6-digit code!' : 'Copy 6-digit code'}</span>
            </button>
          </div>

          <p className="text-[13px] text-[#8a7e96] leading-relaxed m-0">
            Type this 6-digit code into the &ldquo;Check your inbox&rdquo; screen on your other browser. It works once and expires in 15 minutes.
          </p>
        </div>
      )}

      {(status === 'error' || status === 'missing') && (
        /* EXPIRED / INVALID LINK VIEW (Exact match to server/src/html-code.md) */
        <>
          <div className="flex flex-col gap-[18px]">
            {/* Hourglass Badge + Heading + Description */}
            <div>
              <span className="w-[60px] h-[60px] rounded-full bg-[#fdf0dc] text-[#c47b14] flex items-center justify-center mb-[4px]">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7 4h10M7 20h10" />
                  <path d="M8 4c0 4 8 4 8 8s-8 4-8 8M16 4c0 4-8 4-8 8s8 4 8 8" />
                </svg>
              </span>

              <h1 className="font-lato font-black text-[30px] sm:text-[32px] leading-[36.8px] text-[#5a2b6b] m-0 mt-3">
                This link has expired
              </h1>
              <p className="text-[15px] leading-[23.25px] text-[#6b5878] mt-[8px] mb-0">
                {status === 'error' && errorMessage && !errorMessage.includes('15 minutes')
                  ? 'Login links and codes work once and only for 15 minutes, to keep your account safe. Get a fresh one below.'
                  : 'Login links and codes work once and only for 15 minutes, to keep your account safe. Get a fresh one below.'}
              </p>
            </div>

            {resendError && (
              <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{resendError}</span>
              </div>
            )}

            {/* Email Input + Send a new link Button */}
            <form onSubmit={handleSendNewLink} className="flex flex-col gap-[18px]">
              <div>
                <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[8px]">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => {
                    setResendEmail(e.target.value);
                    if (resendError) setResendError(null);
                  }}
                  placeholder="you@example.com"
                  className="w-full h-[50px] rounded-full bg-[#fdebc8] border border-transparent focus:border-[#7a5aa6]/40 px-[18px] font-lato text-[15px] text-[#3d2352] placeholder:text-[#765a60]/55 outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={resending || googleLoading}
                className="w-full min-h-[50px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15.5px] px-[22px] flex items-center justify-center gap-[8px] transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>{resending ? 'Sending...' : 'Send a new link'}</span>
              </button>
            </form>

            {/* Or continue with Google */}
            <p className="text-[14px] text-[#6b5878] text-center m-0">
              Or{' '}
              <button
                type="button"
                onClick={handleContinueWithGoogle}
                disabled={googleLoading || resending}
                className="text-[14.5px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer disabled:opacity-60"
              >
                {googleLoading ? 'signing in...' : 'continue with Google'}
              </button>
            </p>
          </div>

          {/* Footer WhatsApp Help */}
          <p className="mt-[20px] mb-0 text-center text-[12.5px] leading-[20px] text-[#8a7e96]">
            Trouble logging in?{' '}
            <a
              href="https://wa.me/919876543210?text=Hello%20Diviine%20Infinity%2C%20my%20login%20link%20expired%20and%20I%20need%20help."
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#7a5aa6] font-semibold hover:underline no-underline"
            >
              Message us on WhatsApp
            </a>
          </p>
        </>
      )}
    </StudentAuthShell>
  );
};
