import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StudentAuthShell } from '../components/StudentAuthShell';
import { AuthService } from '../services/auth.service';
import { useAuth } from '../hooks/useAuth';

const PUBLIC_SITE_URL =
  (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined) || 'http://localhost:3000';

const GENDER_OPTIONS = ['Female', 'Male', 'Other', 'Prefer not to say'] as const;

const GOAL_OPTIONS = [
  'Learn numerology',
  'Learn astrology',
  'A personal reading',
  'Start practising professionally',
] as const;

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Outside India',
];

interface LifePathInfo {
  number: number;
  title: string;
  traits: string;
  summary: string;
}

const LIFE_PATH_DATA: Record<number, Omit<LifePathInfo, 'number'>> = {
  1: {
    title: 'The Independent Pioneer',
    traits: 'Bold · Self-driven · Original',
    summary: 'Born to lead with clarity, courage, and an unmistakable personal vision.',
  },
  2: {
    title: 'The Intuitive Peacemaker',
    traits: 'Empathetic · Diplomatic · Harmonious',
    summary: 'Deep emotional wisdom allows you to unite people and sense unspoken truths.',
  },
  3: {
    title: 'The Creative Expressive',
    traits: 'Joyful · Articulate · Magnetic',
    summary: 'Your natural warmth and storytelling gift brighten every space you enter.',
  },
  4: {
    title: 'The Steady Architect',
    traits: 'Grounded · Disciplined · Reliable',
    summary: 'Patient dedication turns ambitious visions into lasting, meaningful foundations.',
  },
  5: {
    title: 'The Free Explorer',
    traits: 'Adaptable · Curious · Dynamic',
    summary: 'You grow through change, discovery, and sharing fresh perspectives with the world.',
  },
  6: {
    title: 'The Nurturing Guardian',
    traits: 'Warm · Responsible · Devoted',
    summary: 'Love, harmony, and quiet strength make you a pillar for those around you.',
  },
  7: {
    title: 'The Mystical Seeker',
    traits: 'Reflective · Analytical · Spiritual',
    summary: 'Drawn to deeper meaning, you uncover hidden patterns and timeless wisdom.',
  },
  8: {
    title: 'The Manifesting Leader',
    traits: 'Driven · Strategic · Abundant',
    summary: 'You balance material mastery with purposeful impact and steady confidence.',
  },
  9: {
    title: 'The Wise Humanitarian',
    traits: 'Generous · Visionary · Compassionate',
    summary: 'A broad heart and old-soul insight call you to uplift communities gracefully.',
  },
  11: {
    title: 'The Intuitive Illuminator',
    traits: 'Visionary · Sensitive · Inspired',
    summary: 'A master number: heightened intuition guides you to spark awakening in others.',
  },
  22: {
    title: 'The Master Builder',
    traits: 'Practical · Visionary · Transformative',
    summary: 'A master number: you turn lofty spiritual ideals into tangible real-world impact.',
  },
  33: {
    title: 'The Master Teacher',
    traits: 'Compassionate · Selfless · Inspiring',
    summary: 'A master number: you uplift others through love and wisdom.',
  },
};

function reduceWithMasters(num: number): number {
  let n = num;
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
    n = String(n)
      .split('')
      .reduce((acc, d) => acc + Number(d), 0);
  }
  return n;
}

// TODO(numerology): Replace hardcoded 33 fallback and master-number reduction with:
// Life Path = consolidated sum of Date + Month + Year digits reduced to a single digit (1-9) by adding.
// Also prompt for Date of Birth during Google/Onboarding if missing instead of defaulting to 33.
function calculateLifePath(dateOfBirth?: string): LifePathInfo {
  const digits = (dateOfBirth || '').replace(/\D/g, '');
  if (digits.length !== 8) {
    return { number: 33, ...LIFE_PATH_DATA[33] };
  }

  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));

  const reduced = reduceWithMasters(
    reduceWithMasters(day) + reduceWithMasters(month) + reduceWithMasters(year)
  );
  const info = LIFE_PATH_DATA[reduced] || LIFE_PATH_DATA[reduceWithMasters(reduced)] || LIFE_PATH_DATA[33];
  return {
    number: reduced,
    ...info,
  };
}

export const Onboarding: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [gender, setGender] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [goals, setGoals] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.removeItem('divine_signup_pending_redirect');
    } catch {
      // ignore storage errors
    }

    if (user) {
      if (user.gender) setGender(user.gender);
      if (user.city) setCity(user.city);
      if (user.state) setStateName(user.state);
      if (user.pinCode) setPinCode(user.pinCode);
      if (user.dateOfBirth) setDateOfBirth(user.dateOfBirth);
      if (Array.isArray(user.goals) && user.goals.length > 0) setGoals(user.goals);
    }

    if (!user?.email) return;
    try {
      const raw = localStorage.getItem(`divine_student_profile_${user.email.toLowerCase()}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.gender && !user.gender) setGender(parsed.gender);
        if (parsed.city && !user.city) setCity(parsed.city);
        if (parsed.state && !user.state) setStateName(parsed.state);
        if (parsed.pinCode && !user.pinCode) setPinCode(parsed.pinCode);
        if (parsed.dateOfBirth && !user.dateOfBirth) setDateOfBirth(parsed.dateOfBirth);
        if (Array.isArray(parsed.goals) && (!user.goals || user.goals.length === 0)) setGoals(parsed.goals);
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  const toggleGoal = (goal: string) => {
    setGoals((prev) =>
      prev.includes(goal) ? prev.filter((item) => item !== goal) : [...prev, goal]
    );
  };

  const clearPendingFlags = () => {
    try {
      sessionStorage.removeItem('divine_signup_pending_redirect');
      if (user?.email) {
        const emailKey = user.email.toLowerCase();
        localStorage.removeItem(`divine_onboarding_pending_${emailKey}`);
        localStorage.setItem(`divine_onboarding_done_${emailKey}`, '1');
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleSkip = async () => {
    setSaving(true);
    try {
      await AuthService.saveOnboarding({ skipped: true });
    } catch {
      // ignore fallback network error
    } finally {
      clearPendingFlags();
      setSaving(false);
    }
    navigate('/dashboard', { replace: true });
  };

  const handleSaveAndFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await AuthService.saveOnboarding({
        gender: gender || undefined,
        city: city.trim() || undefined,
        state: stateName || undefined,
        pinCode: pinCode.trim() || undefined,
        dateOfBirth: dateOfBirth.trim() || undefined,
        goals: goals.length > 0 ? goals : undefined,
        skipped: false,
      });
    } catch {
      // Keep local sync even if backend is temporarily unreachable
    }

    try {
      if (user?.email) {
        const key = `divine_student_profile_${user.email.toLowerCase()}`;
        const existingRaw = localStorage.getItem(key);
        const existing = existingRaw ? JSON.parse(existingRaw) : {};
        localStorage.setItem(
          key,
          JSON.stringify({
            ...existing,
            fullName: existing.fullName || user.fullName,
            email: user.email,
            gender: gender || undefined,
            city: city.trim() || undefined,
            state: stateName || undefined,
            pinCode: pinCode.trim() || undefined,
            dateOfBirth: existing.dateOfBirth || dateOfBirth.trim() || undefined,
            goals: goals.length > 0 ? goals : undefined,
          })
        );
      }
      clearPendingFlags();
    } catch {
      // ignore storage errors
    }

    setSaving(false);
    setCompleted(true);
  };

  const handleRestartPrototype = () => {
    try {
      if (user?.email) {
        const emailKey = user.email.toLowerCase();
        localStorage.removeItem(`divine_onboarding_pending_${emailKey}`);
        localStorage.removeItem(`divine_onboarding_done_${emailKey}`);
      }
      sessionStorage.removeItem('divine_signup_pending_redirect');
    } catch {
      // ignore storage errors
    }
    AuthService.logout();
    navigate('/login', { replace: true });
  };

  const firstName = (user?.fullName || 'Student').trim().split(/\s+/)[0] || 'Student';
  const lifePath = calculateLifePath(dateOfBirth);

  return (
    <StudentAuthShell
      wideCard={!completed}
      mediumCard={completed}
      headline="Begin your journey of numbers and stars."
    >
      {completed ? (
        /* WELCOME & LIFE PATH NUMBER REVEAL (Exact match to server/src/html-code.md) */
        <div className="flex flex-col items-center gap-[16px] text-center">
          <p className="text-[#d9952f] text-[13px] font-bold tracking-[3px] uppercase m-0">
            WELCOME TO DIVIINE INFINITY
          </p>

          <h1 className="font-lato font-black text-[30px] sm:text-[32px] leading-[36.8px] text-[#5a2b6b] m-0">
            Namaste, <span>{firstName}</span>!
          </h1>

          <p className="text-[15px] text-[#6b5878] -mt-[4px] mb-0">
            Your account is ready. Here’s a first glimpse of your numbers.
          </p>

          {/* Cosmic Life Path Card */}
          <div
            className="w-full rounded-[20px] p-[22px] border border-[#f6c27a]/50 flex flex-col items-center gap-[6px] text-white"
            style={{
              backgroundImage:
                'radial-gradient(70% 90% at 80% 10%, rgba(170, 110, 210, 0.5), rgba(0, 0, 0, 0) 70%), linear-gradient(135deg, #2c1650, #4a2470)',
            }}
          >
            <p className="text-[#e8dcf5] text-[13px] m-0">Your Life Path number</p>
            <p className="font-gilda text-[64px] leading-[64px] text-[#f6c27a] m-0">
              {lifePath.number}
            </p>
            <p className="text-[#f6c27a] text-[19px] font-black mt-[4px] mb-0">
              {lifePath.title}
            </p>
            <p className="text-[#f3ecfa] text-[14px] m-0">{lifePath.traits}</p>
            <p className="text-[#e8dcf5] text-[13.5px] leading-[20.925px] max-w-[380px] mt-[8px] mb-0">
              {lifePath.summary}
            </p>
          </div>

          {/* Action Buttons: Explore courses / Go to my dashboard */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-[10px]">
            <a
              href={`${PUBLIC_SITE_URL}/courses`}
              className="w-full min-h-[50px] px-[22px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15px] flex items-center justify-center text-center no-underline transition-colors"
            >
              Explore courses
            </a>

            <button
              type="button"
              onClick={() => navigate('/dashboard', { replace: true })}
              className="w-full min-h-[50px] px-[22px] rounded-full bg-transparent hover:bg-[#f3ebf8]/60 border border-[#7a5aa6] text-[#7a5aa6] font-bold text-[15px] flex items-center justify-center text-center cursor-pointer transition-colors"
            >
              Go to my dashboard
            </button>
          </div>

          {/* Book a Consultation Link */}
          <p className="text-[#6b5878] text-[13.5px] m-0">
            Want a deeper reading?{' '}
            <Link
              to="/consultations"
              className="text-[#7a5aa6] font-bold hover:underline no-underline"
            >
              Book a consultation
            </Link>
          </p>

          {/* Restart Prototype */}
          <button
            type="button"
            onClick={handleRestartPrototype}
            className="text-[#8a7e96] hover:text-[#5a2b6b] text-[12.5px] bg-transparent border-0 p-0 cursor-pointer hover:underline transition-colors"
          >
            Restart prototype
          </button>
        </div>
      ) : (
        <form onSubmit={handleSaveAndFinish} className="flex flex-col gap-[16px]">
          {/* 3-Step Progress Stepper (Steps 1 & 2 Complete Green ✓, Step 3 Active Purple) */}
          <ol className="flex flex-wrap items-center gap-[8px] list-none p-0 mt-0 mb-[4px]">
            <li className="flex items-center gap-[8px] text-[13px] font-bold text-[#3d2352]">
              <span className="w-[26px] h-[26px] rounded-full bg-[#3fae6b] text-white text-[12.5px] font-black flex items-center justify-center shrink-0">
                ✓
              </span>
              <span>Your details</span>
              <span className="w-[20px] sm:w-[28px] h-[2px] rounded-[1px] bg-[#3fae6b] block shrink-0" />
            </li>

            <li className="flex items-center gap-[8px] text-[13px] font-bold text-[#3d2352]">
              <span className="w-[26px] h-[26px] rounded-full bg-[#3fae6b] text-white text-[12.5px] font-black flex items-center justify-center shrink-0">
                ✓
              </span>
              <span>Verify email</span>
              <span className="w-[20px] sm:w-[28px] h-[2px] rounded-[1px] bg-[#3fae6b] block shrink-0" />
            </li>

            <li className="flex items-center gap-[8px] text-[13px] font-bold text-[#3d2352]">
              <span className="w-[26px] h-[26px] rounded-full bg-[#7a5aa6] text-white text-[12.5px] font-black flex items-center justify-center shrink-0">
                3
              </span>
              <span>About you</span>
            </li>
          </ol>

          {/* Heading & Subtitle */}
          <div>
            <h1 className="font-lato font-black text-[30px] sm:text-[32px] leading-[36.8px] text-[#5a2b6b] m-0">
              A little about you
            </h1>
            <p className="text-[15px] leading-[23.25px] text-[#6b5878] mt-[8px] mb-0">
              Optional, but it helps Teejaswinni personalise your readings and suggest the right
              courses. You can change these later in your profile.
            </p>
          </div>

          {/* Gender Pill Selection */}
          <div>
            <p className="text-[14.5px] font-bold text-[#3d2352] mt-0 mb-[8px]">Gender</p>
            <div className="flex flex-wrap gap-[8px]">
              {GENDER_OPTIONS.map((option) => {
                const selected = gender === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setGender(selected ? '' : option)}
                    className={`h-[40px] px-[16px] rounded-full border font-lato text-[14px] inline-flex items-center justify-center transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#f3ebf8] border-[#7a5aa6] text-[#5a2b6b] font-bold'
                        : 'bg-white border-[#e2d3c0] text-[#3d2352] hover:border-[#7a5aa6]/50 font-normal'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row: City & State (Full-width on Mobile & Tablet, 2-col on Desktop) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-[14px]">
            <div>
              <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[8px]">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="w-full h-[50px] rounded-full bg-[#fdebc8] border border-transparent focus:border-[#7a5aa6]/40 px-[18px] font-lato text-[15px] text-[#3d2352] placeholder:text-[#765a60]/55 outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[8px]">
                State
              </label>
              <div className="w-full h-[50px] rounded-full bg-[#fdebc8] border border-transparent focus-within:border-[#7a5aa6]/40 relative flex items-center transition-colors">
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className={`w-full h-full bg-transparent pl-[18px] pr-[40px] font-lato text-[15px] outline-none appearance-none cursor-pointer ${
                    stateName ? 'text-[#3d2352]' : 'text-[#765a60]/55'
                  }`}
                >
                  <option value="">Select your state</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st} className="text-[#3d2352]">
                      {st}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-[16px] text-[#3d2352] flex items-center justify-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </div>
            </div>
          </div>

          {/* Row: PIN code & What brings you here? (Full-width on Mobile & Tablet, 2-col on Desktop) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-[14px]">
            <div>
              <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[8px]">
                PIN code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="e.g. 560038"
                className="w-full h-[50px] rounded-full bg-[#fdebc8] border border-transparent focus:border-[#7a5aa6]/40 px-[18px] font-lato text-[15px] text-[#3d2352] placeholder:text-[#765a60]/55 outline-none transition-colors"
              />
            </div>

            <div>
              <p className="text-[14.5px] font-bold text-[#3d2352] mt-0 mb-[8px]">
                What brings you here?
              </p>
              <div className="flex flex-wrap gap-[6px]">
                {GOAL_OPTIONS.map((goal) => {
                  const selected = goals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleGoal(goal)}
                      className={`h-[36px] px-[14px] rounded-full border font-lato text-[13px] inline-flex items-center justify-center transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#f3ebf8] border-[#7a5aa6] text-[#5a2b6b] font-bold'
                          : 'bg-white border-[#e2d3c0] text-[#3d2352] hover:border-[#7a5aa6]/50 font-normal'
                      }`}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer Actions: Skip for now / Save and finish */}
          <div className="mt-[4px] flex items-center justify-between gap-[12px]">
            <button
              type="button"
              onClick={handleSkip}
              className="text-[14.5px] text-[#6b5878] hover:text-[#3d2352] bg-transparent border-0 p-0 cursor-pointer transition-colors"
            >
              Skip for now
            </button>

            <button
              type="submit"
              disabled={saving}
              className="min-w-[180px] sm:min-w-[200px] h-[50px] px-6 rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15.5px] flex items-center justify-center transition-colors cursor-pointer border-0 disabled:opacity-60"
            >
              <span>{saving ? 'Saving...' : 'Save and finish'}</span>
            </button>
          </div>
        </form>
      )}
    </StudentAuthShell>
  );
};
