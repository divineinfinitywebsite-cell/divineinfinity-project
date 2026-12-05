import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StudentSidebar } from '../components/StudentSidebar';
import { StudentHeader } from '../components/StudentHeader';
import { StudentFooter } from '../components/StudentFooter';
import { AuthService } from '../services/auth.service';
import { authStore } from '../store/authStore';
import { useAuth } from '../hooks/useAuth';

type ProfileTab = 'profile' | 'birth' | 'billing' | 'security' | 'notifications' | 'privacy';

const LANGUAGE_OPTIONS = ['English', 'Kannada', 'Hindi'] as const;
const GENDER_OPTIONS = ['Female', 'Male', 'Other', 'Prefer not to say'] as const;

function normalizeDobToIso(rawDob?: string): string {
  if (!rawDob) return '';
  const trimmed = rawDob.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const ddmmyyyy = trimmed.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 8) return `${digits.slice(4, 8)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`;
  return '';
}

const CROP_BOX_SIZE = 220;

async function renderCroppedAvatarDataUrl(
  src: string,
  natW: number,
  natH: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
  outSize = 320
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Failed to load image for cropping'));
    img.onload = () => {
      const coverScale = Math.max(CROP_BOX_SIZE / natW, CROP_BOX_SIZE / natH);
      const dispW = natW * coverScale * zoom;
      const dispH = natH * coverScale * zoom;
      const ratio = outSize / CROP_BOX_SIZE;

      const canvas = document.createElement('canvas');
      canvas.width = outSize;
      canvas.height = outSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(src);
        return;
      }

      const drawX = (CROP_BOX_SIZE / 2 - dispW / 2 + offsetX) * ratio;
      const drawY = (CROP_BOX_SIZE / 2 - dispH / 2 + offsetY) * ratio;
      ctx.drawImage(img, drawX, drawY, dispW * ratio, dispH * ratio);
      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.src = src;
  });
}

const LIFE_PATH_INFO: Record<number, { title: string; description: string }> = {
  1: {
    title: 'The Leader',
    description:
      'Independent, pioneering, and driven by originality — you thrive when initiating new paths with confidence.',
  },
  2: {
    title: 'The Peacemaker',
    description:
      'Diplomatic, intuitive, and deeply empathetic — you bring harmony, patience, and emotional balance to every space.',
  },
  3: {
    title: 'The Creator',
    description:
      'Expressive, joyful, and imaginative — your gift lies in communication, storytelling, and inspiring others.',
  },
  4: {
    title: 'The Builder',
    description:
      'Grounded, disciplined, and practical — you turn big visions into lasting foundations through steady dedication.',
  },
  5: {
    title: 'The Explorer',
    description:
      'Curious, adaptable, and freedom-loving — you grow through change, travel, and embracing fresh experiences.',
  },
  6: {
    title: 'The Nurturer',
    description:
      'Caring, responsible, and heart-centered — you naturally protect, heal, and create warmth for family and community.',
  },
  7: {
    title: 'The Seeker',
    description:
      'Reflective, analytical, and spiritually inclined — you are drawn to deeper truths, wisdom, and inner stillness.',
  },
  8: {
    title: 'The Achiever',
    description:
      'Ambitious, resourceful, and strategic — your path balances material mastery with purposeful leadership.',
  },
  9: {
    title: 'The Humanitarian',
    description:
      'Compassionate, wise, and generous — you carry an old-soul perspective focused on service and universal love.',
  },
  11: {
    title: 'The Intuitive',
    description:
      'Highly sensitive, visionary, and spiritually attuned — a Master Number of heightened intuition and illumination.',
  },
  22: {
    title: 'The Master Builder',
    description:
      'Visionary yet grounded — a Master Number capable of manifesting large-scale ideas into real-world impact.',
  },
  33: {
    title: 'The Master Teacher',
    description:
      'Deeply compassionate and uplifting — a Master Number dedicated to healing, teaching, and selfless guidance.',
  },
};

function calculateLifePath(
  dobStr: string
): { number: number; title: string; description: string } | null {
  const digits = dobStr.replace(/\D/g, '');
  if (digits.length < 6) return null;
  let sum = digits.split('').reduce((acc, d) => acc + Number(d), 0);
  while (sum > 9 && sum !== 11 && sum !== 22 && sum !== 33) {
    sum = String(sum)
      .split('')
      .reduce((acc, d) => acc + Number(d), 0);
  }
  const info = LIFE_PATH_INFO[sum] || LIFE_PATH_INFO[7];
  return { number: sum, title: info.title, description: info.description };
}

export const Profile: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState('');

  // Photo crop / adjust modal state (only persisted when user clicks Save changes)
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropNatSize, setCropNatSize] = useState({ w: 1, h: 1 });
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

  // Load initial profile from authStore user + localStorage fallback
  const readStoredProfile = () => {
    try {
      if (user?.email) {
        const raw = localStorage.getItem(`divine_student_profile_${user.email.toLowerCase()}`);
        if (raw) return JSON.parse(raw);
      }
    } catch {
      // ignore storage errors
    }
    return {};
  };

  const storedProfile = readStoredProfile();

  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatarUrl || null);
  const [fullNameInput, setFullNameInput] = useState(
    user?.fullName || storedProfile.fullName || 'Priya Sharma'
  );
  const [mobileInput, setMobileInput] = useState(
    user?.phoneNumber || storedProfile.phoneNumber || '9886130210'
  );
  const [cityInput, setCityInput] = useState(user?.city || storedProfile.city || 'Bengaluru');
  const [preferredLanguage, setPreferredLanguage] = useState<'English' | 'Kannada' | 'Hindi'>(
    (user?.preferredLanguage as 'English' | 'Kannada' | 'Hindi' | undefined) ||
      storedProfile.language ||
      'English'
  );

  // Birth details tab state
  const [birthNameInput, setBirthNameInput] = useState(
    storedProfile.birthName || user?.fullName || ''
  );
  const [dobInput, setDobInput] = useState(
    normalizeDobToIso(user?.dateOfBirth || storedProfile.dateOfBirth) ||
      user?.dateOfBirth ||
      storedProfile.dateOfBirth ||
      ''
  );
  const [dobFocused, setDobFocused] = useState(false);
  const [birthTimeInput, setBirthTimeInput] = useState(
    user?.birthTime || storedProfile.birthTime || ''
  );
  const [birthTimeFocused, setBirthTimeFocused] = useState(false);
  const [placeOfBirthInput, setPlaceOfBirthInput] = useState(
    storedProfile.placeOfBirth ||
      [user?.city || storedProfile.city, user?.state || storedProfile.state]
        .filter(Boolean)
        .join(', ')
  );
  const [genderInput, setGenderInput] = useState(user?.gender || storedProfile.gender || '');
  const [stateInput, setStateInput] = useState(user?.state || storedProfile.state || '');
  const [pinCodeInput, setPinCodeInput] = useState(user?.pinCode || storedProfile.pinCode || '');

  // Billing details tab state (synced with Payments page)
  const billingStorageKey = `divine_student_billing_${(user?.email || 'guest').toLowerCase()}`;
  const [billingNameInput, setBillingNameInput] = useState(() => {
    try {
      const saved = localStorage.getItem(billingStorageKey);
      if (saved) return JSON.parse(saved).name || user?.fullName || '';
    } catch {
      // ignore
    }
    return user?.fullName || '';
  });
  const [billingAddressInput, setBillingAddressInput] = useState(() => {
    try {
      const saved = localStorage.getItem(billingStorageKey);
      if (saved) return JSON.parse(saved).address || user?.city || '';
    } catch {
      // ignore
    }
    return user?.city || '';
  });
  const [billingGstinInput, setBillingGstinInput] = useState(() => {
    try {
      const saved = localStorage.getItem(billingStorageKey);
      if (saved) return JSON.parse(saved).gstin || '';
    } catch {
      // ignore
    }
    return '';
  });

  const handleSaveBillingDetails = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = {
      name: billingNameInput.trim() || user?.fullName || 'Student',
      address: billingAddressInput.trim() || user?.city || 'India',
      gstin: billingGstinInput.trim().toUpperCase(),
    };
    try {
      localStorage.setItem(billingStorageKey, JSON.stringify(cleaned));
    } catch {
      // ignore storage errors
    }
    setBillingNameInput(cleaned.name);
    setBillingAddressInput(cleaned.address);
    setBillingGstinInput(cleaned.gstin);
    showToast('Billing details saved for future invoices.');
  };

  // Security tab state
  const [googleConnected, setGoogleConnected] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [loggedInDevices, setLoggedInDevices] = useState([
    {
      id: 'stu-dev-1',
      name: 'MacBook Air · Chrome',
      meta: 'Bengaluru · active now',
      isCurrent: true,
      icon: 'laptop' as const,
    },
    {
      id: 'stu-dev-2',
      name: 'iPhone 15 · Safari',
      meta: 'Bengaluru · 2 hours ago',
      isCurrent: false,
      icon: 'phone' as const,
    },
    {
      id: 'stu-dev-3',
      name: 'Windows PC · Edge',
      meta: 'Mysuru · 9 days ago',
      isCurrent: false,
      icon: 'monitor' as const,
    },
  ]);

  // Notifications tab state
  const [notifyClasses, setNotifyClasses] = useState(user?.notifyClasses ?? true);
  const [notifyConsultations, setNotifyConsultations] = useState(
    user?.notifyConsultations ?? true
  );
  const [notifyUpdates, setNotifyUpdates] = useState(user?.notifyUpdates ?? true);

  const initials = (fullNameInput || user?.fullName || 'PS')
    .trim()
    .split(/\s+/)
    .map((n: string) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const validateMobileNumber = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (/[^\d+\s()-]/.test(trimmed)) {
      return 'Mobile number can only contain digits and +, -, spaces.';
    }
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      return 'Please enter a valid mobile number (10–15 digits).';
    }
    return null;
  };

  const mobileError = validateMobileNumber(mobileInput);

  const showToast = (msg: string, duration = 1500) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, duration);
  };

  const getCropBounds = (natW: number, natH: number, zoom: number) => {
    const coverScale = Math.max(CROP_BOX_SIZE / natW, CROP_BOX_SIZE / natH);
    const dispW = natW * coverScale * zoom;
    const dispH = natH * coverScale * zoom;
    return {
      dispW,
      dispH,
      maxX: Math.max(0, (dispW - CROP_BOX_SIZE) / 2),
      maxY: Math.max(0, (dispH - CROP_BOX_SIZE) / 2),
    };
  };

  const clampCropOffset = (x: number, y: number, natW: number, natH: number, zoom: number) => {
    const { maxX, maxY } = getCropBounds(natW, natH, zoom);
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onerror = () => showToast('Could not read the selected image file.');
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        setCropNatSize({ w: img.width || 1, h: img.height || 1 });
        setCropZoom(1);
        setCropOffset({ x: 0, y: 0 });
        setCropSrc(result);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCroppedPhoto = async () => {
    if (!cropSrc) return;
    try {
      const croppedUrl = await renderCroppedAvatarDataUrl(
        cropSrc,
        cropNatSize.w,
        cropNatSize.h,
        cropZoom,
        cropOffset.x,
        cropOffset.y,
        320
      );
      setAvatarPreview(croppedUrl);
      setCropSrc(null);
      showToast('Photo adjusted. Click Save changes to update your profile.');
    } catch {
      showToast('Could not process the selected image.');
    }
  };

  const syncLocalProfile = (overrides?: Record<string, unknown>) => {
    if (!user?.email) return;
    try {
      const key = `divine_student_profile_${user.email.toLowerCase()}`;
      const existing = readStoredProfile();
      localStorage.setItem(
        key,
        JSON.stringify({
          ...existing,
          fullName: fullNameInput.trim() || user.fullName,
          phoneNumber: mobileInput.trim() || undefined,
          city: cityInput.trim() || undefined,
          language: preferredLanguage,
          birthName: birthNameInput.trim() || undefined,
          placeOfBirth: placeOfBirthInput.trim() || cityInput.trim() || undefined,
          dateOfBirth: dobInput.trim() || undefined,
          birthTime: birthTimeInput.trim() || undefined,
          gender: genderInput || undefined,
          state: stateInput.trim() || undefined,
          pinCode: pinCodeInput.trim() || undefined,
          ...overrides,
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedFullName =
      activeTab === 'birth' && birthNameInput.trim().length >= 2
        ? birthNameInput.trim()
        : fullNameInput.trim();
    if (resolvedFullName && resolvedFullName.length < 2) {
      showToast('Full name must be at least 2 characters.', 2800);
      return;
    }
    if (mobileError) {
      showToast(mobileError, 2000);
      return;
    }

    const resolvedCity =
      activeTab === 'birth' && placeOfBirthInput.trim()
        ? placeOfBirthInput.trim()
        : cityInput.trim();
    if (activeTab === 'birth' && placeOfBirthInput.trim() && placeOfBirthInput.trim() !== cityInput.trim()) {
      setCityInput(placeOfBirthInput.trim());
    } else if (activeTab === 'profile' && cityInput.trim() && !placeOfBirthInput.trim()) {
      setPlaceOfBirthInput(cityInput.trim());
    }

    setSaving(true);
    let savedToDb = false;
    try {
      await AuthService.saveOnboarding({
        fullName: resolvedFullName || undefined,
        phoneNumber: mobileInput.trim(),
        avatarUrl: avatarPreview || undefined,
        city: resolvedCity,
        preferredLanguage,
        dateOfBirth: dobInput.trim(),
        birthTime: birthTimeInput.trim(),
        gender: genderInput,
        state: stateInput.trim(),
        pinCode: pinCodeInput.trim(),
        notifyClasses,
        notifyConsultations,
        notifyUpdates,
        skipped: false,
      });
      savedToDb = true;
    } catch (err: any) {
      if (err?.statusCode === 409 || err?.errorCode === 'PHONE_EXISTS') {
        setSaving(false);
        showToast(err.message || 'This mobile number is already registered.', 2800);
        return;
      }
      if (err?.statusCode === 400) {
        setSaving(false);
        showToast(err.message || 'Please check your profile details and try again.', 2800);
        return;
      }
      savedToDb = false;
    }

    if (user && !savedToDb) {
      authStore.updateUser({
        ...user,
        fullName: resolvedFullName || user.fullName,
        phoneNumber: mobileInput.trim() || undefined,
        city: resolvedCity || undefined,
        preferredLanguage,
        dateOfBirth: dobInput.trim() || undefined,
        birthTime: birthTimeInput.trim() || undefined,
        gender: genderInput || undefined,
        state: stateInput.trim() || undefined,
        pinCode: pinCodeInput.trim() || undefined,
        notifyClasses,
        notifyConsultations,
        notifyUpdates,
        ...(avatarPreview ? { avatarUrl: avatarPreview } : {}),
      });
    }

    syncLocalProfile({
      fullName: resolvedFullName || user?.fullName,
      city: resolvedCity || undefined,
      placeOfBirth: placeOfBirthInput.trim() || resolvedCity || undefined,
    });
    setSaving(false);
    showToast(savedToDb ? 'Saved successfully' : 'Saved locally');
  };

  const handleRequestEmailChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmailInput.trim()) return;
    setShowEmailModal(false);
    showToast(`Verification link sent to ${newEmailInput.trim()} (mock preview).`);
    setNewEmailInput('');
  };

  const handleDownloadData = () => {
    const payload = {
      fullName: fullNameInput,
      email: user?.email || 'priya.sharma@gmail.com',
      phoneNumber: mobileInput,
      city: cityInput,
      preferredLanguage,
      dateOfBirth: dobInput,
      birthTime: birthTimeInput,
      gender: genderInput,
      state: stateInput,
      pinCode: pinCodeInput,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'diviine-infinity-profile.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Your profile data export has started.');
  };

  return (
    <div
      className="min-h-screen bg-[#fdf8ef] text-[#3d2352] flex flex-col overflow-x-hidden"
      style={{ fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif' }}
    >
      <div className="flex-1 flex p-[clamp(10px,4.1px_+_1.38vw,24px)] gap-[clamp(14px,10.6px_+_0.79vw,22px)] relative min-w-0">
        {/* 1. Left Sidebar Navigation */}
        <StudentSidebar
          isMobileOpen={mobileMenuOpen}
          onToggleMobile={() => setMobileMenuOpen(false)}
        />

        {/* 2. Main Profile & Settings Column */}
        <main className="flex-1 flex flex-col gap-[clamp(14px,11.5px_+_0.59vw,20px)] min-w-0 max-w-[1130px] w-full mx-auto pb-[clamp(20px,15px_+_1.18vw,32px)]">
          {/* Top Header Bar */}
          <StudentHeader
            title="Profile & settings"
            onToggleMobileMenu={() => setMobileMenuOpen(true)}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
          />

          {/* Page Heading */}
          <div>
            <h2 className="font-lato font-black text-[clamp(23px,20.07px_+_0.69vw,30px)] leading-[1.2] text-[#3d2352] m-0">
              Profile &amp; settings
            </h2>
            <p className="text-[clamp(13.5px,12.87px_+_0.15vw,15px)] leading-[1.35] text-[#5d4d6e] mt-[6px] mb-0">
              Your details, how you log in, and what we email you about.
            </p>
          </div>

          {/* 2-Column Layout: Left Section Tabs + Right Settings Card */}
          <div className="grid grid-cols-1 lg:grid-cols-[clamp(210px,180px_+_4vw,240px)_minmax(0,1fr)] gap-[clamp(14px,11.5px_+_0.59vw,20px)] items-start">
            {/* Left Settings Sub-Navigation */}
            <nav
              aria-label="Profile sections"
              className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[10px] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-row lg:flex-col gap-[4px] overflow-x-auto lg:overflow-visible"
            >
              {(
                [
                  {
                    key: 'profile',
                    label: 'Profile',
                    icon: (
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
                      >
                        <circle cx="12" cy="8.5" r="3.5" />
                        <path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" />
                      </svg>
                    ),
                  },
                  {
                    key: 'birth',
                    label: 'Birth details',
                    icon: (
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
                      >
                        <path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7z" />
                      </svg>
                    ),
                  },
                  {
                    key: 'billing',
                    label: 'Billing details',
                    icon: (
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
                      >
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <path d="M3 10h18" />
                      </svg>
                    ),
                  },
                  {
                    key: 'security',
                    label: 'Log in & security',
                    icon: (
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
                      >
                        <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                    ),
                  },
                  {
                    key: 'notifications',
                    label: 'Notifications',
                    icon: (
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
                      >
                        <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
                        <path d="M10 20a2 2 0 0 0 4 0" />
                      </svg>
                    ),
                  },
                  {
                    key: 'privacy',
                    label: 'Privacy & data',
                    icon: (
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
                      >
                        <ellipse cx="12" cy="6" rx="7" ry="2.5" />
                        <path d="M5 6v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-6" />
                      </svg>
                    ),
                  },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`h-[46px] px-[14px] rounded-[12px] flex items-center gap-[12px] font-lato text-[15px] text-left whitespace-nowrap shrink-0 border-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#7a5aa6] text-white font-bold'
                        : 'bg-transparent text-[#3d2352] font-normal hover:bg-[#faf5ec]'
                    }`}
                  >
                    <span className="flex items-center justify-center shrink-0">{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Section Content */}
            <div className="flex flex-col gap-[20px] min-w-0">
              {activeTab === 'profile' && (
                <form
                  onSubmit={handleSaveProfile}
                  className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(16px,14.3px_+_0.4vw,20px)] px-[clamp(14px,10.6px_+_0.79vw,22px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[16px]"
                >
                  <div>
                    <h2 className="font-lato font-black text-[clamp(17.5px,16.45px_+_0.25vw,20px)] leading-[1.2] text-[#3d2352] m-0">
                      Your profile
                    </h2>
                    <p className="text-[14px] leading-[16.8px] text-[#5d4d6e] mt-[4px] mb-0">
                      How you appear in live classes and on your certificates.
                    </p>
                  </div>

                  {/* Avatar + Upload Photo Row */}
                  <div className="flex flex-wrap items-center gap-[18px]">
                    <span
                      className="w-[clamp(68px,61.3px_+_1.58vw,84px)] h-[clamp(68px,61.3px_+_1.58vw,84px)] rounded-full bg-[#c9b4f0] text-[#3a2468] font-gilda text-[clamp(26px,23.5px_+_0.59vw,32px)] flex items-center justify-center shrink-0 overflow-hidden select-none"
                      style={{
                        boxShadow: '0 0 0 3px rgb(255, 255, 255), 0 0 0 4.5px rgb(217, 149, 47)',
                      }}
                    >
                      {avatarPreview ? (
                        <img
                          src={avatarPreview}
                          alt={fullNameInput}
                          className="w-full h-full object-cover block"
                        />
                      ) : (
                        <span>{initials}</span>
                      )}
                    </span>

                    <div className="flex flex-col gap-[6px]">
                      <label className="h-[40px] px-[16px] rounded-full border border-[#7a5aa6] text-[#7a5aa6] hover:bg-[#faf5ff] text-[14px] font-bold inline-flex items-center gap-[8px] cursor-pointer self-start transition-colors">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="shrink-0"
                        >
                          <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                          <circle cx="12" cy="13" r="3.5" />
                        </svg>
                        <span>Upload photo</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handlePhotoUpload}
                          className="sr-only"
                        />
                      </label>
                      <span className="text-[12.5px] text-[#8a7e96] leading-[14.4px]">
                        JPG or PNG. A clear face photo works best.
                      </span>
                    </div>
                  </div>

                  {/* Row 1: Full name & Mobile number */}
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-[14px]">
                    <div>
                      <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                        Full name
                      </label>
                      <input
                        type="text"
                        value={fullNameInput}
                        onChange={(e) => setFullNameInput(e.target.value)}
                        placeholder="e.g. Priya Sharma"
                        className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                      />
                    </div>

                    <div>
                      <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                        Mobile number
                      </label>
                      <input
                        type="tel"
                        value={mobileInput}
                        onChange={(e) => setMobileInput(e.target.value)}
                        placeholder="e.g. 9886130210"
                        className={`w-full h-[48px] rounded-[12px] bg-white border px-[16px] text-[15.5px] text-[#3d2352] outline-none ${
                          mobileError
                            ? 'border-[#b42318] focus:border-[#b42318]'
                            : 'border-[#e6d9c6] focus:border-[#7a5aa6]'
                        }`}
                      />
                      {mobileError ? (
                        <p className="text-[12px] text-[#b42318] font-medium mt-[6px] ml-[4px] mb-0 leading-[14.4px]">
                          {mobileError}
                        </p>
                      ) : (
                        <p className="text-[12.5px] text-[#8a7e96] mt-[6px] ml-[4px] mb-0 leading-[14.4px]">
                          For class updates only. Never shared.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Email Verified Row */}
                  <div>
                    <p className="text-[14.5px] font-bold text-[#3d2352] mt-0 mb-[7px]">Email</p>
                    <div className="bg-[#faf5ec] rounded-[12px] py-[12px] px-[14px] flex flex-wrap items-center gap-[10px]">
                      <strong className="font-bold text-[15px] text-[#3d2352] break-all">
                        {user?.email || 'priya.sharma@gmail.com'}
                      </strong>
                      <span className="bg-[#e7f6ec] text-[#1f7a45] rounded-full py-[2px] px-[9px] text-[12px] font-bold leading-normal">
                        Verified
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowEmailModal(true)}
                        className="text-[14px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                    <p className="text-[12.5px] text-[#8a7e96] mt-[6px] ml-[4px] mb-0 leading-[14.4px]">
                      You log in with this email. Changing it sends a link to the new address first.
                    </p>
                  </div>

                  {/* Row 2: City & Preferred language */}
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-[14px]">
                    <div>
                      <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                        City
                      </label>
                      <input
                        type="text"
                        value={cityInput}
                        onChange={(e) => setCityInput(e.target.value)}
                        placeholder="e.g. Bengaluru"
                        className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                      />
                    </div>

                    <div>
                      <p className="text-[14.5px] font-bold text-[#3d2352] mt-0 mb-[7px]">
                        Preferred language
                      </p>
                      <div className="flex flex-wrap gap-[8px]">
                        {LANGUAGE_OPTIONS.map((lang) => {
                          const isSelected = preferredLanguage === lang;
                          return (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => setPreferredLanguage(lang)}
                              className={`h-[44px] px-[16px] rounded-full border font-lato text-[14px] flex items-center justify-center cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[#7a5aa6] border-[#7a5aa6] text-white font-bold'
                                  : 'bg-white border-[#e2d3c0] text-[#3d2352] hover:border-[#7a5aa6]/50 font-normal'
                              }`}
                            >
                              {lang}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="h-[44px] px-[22px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15px] border-0 cursor-pointer transition-colors disabled:opacity-60"
                    >
                      {saving ? 'Saving…' : 'Save changes'}
                    </button>
                  </div>
                </form>
              )}

              {activeTab === 'birth' && (() => {
                const lifePath = calculateLifePath(dobInput);
                return (
                  <form
                    onSubmit={handleSaveProfile}
                    className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(16px,14.3px_+_0.4vw,20px)] px-[clamp(14px,10.6px_+_0.79vw,22px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[16px]"
                  >
                    <div>
                      <h2 className="font-lato font-black text-[clamp(17.5px,16.45px_+_0.25vw,20px)] leading-[1.2] text-[#3d2352] m-0">
                        Birth details
                      </h2>
                      <p className="text-[14px] leading-[16.8px] text-[#5d4d6e] mt-[4px] mb-0">
                        Used for your Life Path, personal day number and consultation readings.
                      </p>
                    </div>

                    {/* Row 1: Full name at birth & Date of birth */}
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-[14px]">
                      <div>
                        <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                          Full name at birth
                        </label>
                        <input
                          type="text"
                          value={birthNameInput}
                          onChange={(e) => setBirthNameInput(e.target.value)}
                          placeholder="e.g. Priya Ramesh Sharma"
                          className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                        />
                        <p className="text-[12.5px] text-[#8a7e96] mt-[6px] ml-[4px] mb-0 leading-[14.4px]">
                          Include middle names. Used for name numbers.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                          Date of birth
                        </label>
                        <input
                          type={dobInput || dobFocused ? 'date' : 'text'}
                          value={dobInput}
                          onFocus={() => setDobFocused(true)}
                          onBlur={() => setDobFocused(false)}
                          onChange={(e) => setDobInput(e.target.value)}
                          placeholder="DD/MM/YYYY"
                          className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                        />
                      </div>
                    </div>

                    {/* Row 2: Time of birth & Place of birth */}
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-[14px]">
                      <div>
                        <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                          Time of birth (optional)
                        </label>
                        <input
                          type={birthTimeInput || birthTimeFocused ? 'time' : 'text'}
                          value={birthTimeInput}
                          onFocus={() => setBirthTimeFocused(true)}
                          onBlur={() => setBirthTimeFocused(false)}
                          onChange={(e) => setBirthTimeInput(e.target.value)}
                          placeholder="e.g. 06:40 AM"
                          className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                        />
                        <p className="text-[12.5px] text-[#8a7e96] mt-[6px] ml-[4px] mb-0 leading-[14.4px]">
                          For astrology readings. Leave empty if unsure.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                          Place of birth
                        </label>
                        <input
                          type="text"
                          value={placeOfBirthInput}
                          onChange={(e) => setPlaceOfBirthInput(e.target.value)}
                          placeholder="e.g. Bengaluru, Karnataka"
                          className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] placeholder:text-[#8a7e96] outline-none focus:border-[#7a5aa6]"
                        />
                      </div>
                    </div>

                    {/* Cosmic Purple Live Life Path Banner */}
                    <div
                      className="rounded-[16px] py-[16px] px-[20px] text-white flex items-center gap-[16px]"
                      style={{
                        backgroundImage:
                          'linear-gradient(135deg, #22133d 0%, #3d2168 55%, #552b7d 100%)',
                      }}
                    >
                      <span className="w-[52px] h-[52px] rounded-full border border-[#f6c27a]/60 bg-white/[0.08] text-[#f6c27a] font-lato font-black text-[22px] flex items-center justify-center shrink-0">
                        {lifePath ? lifePath.number : '—'}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold tracking-[1.5px] text-[#f6c27a] uppercase m-0">
                          YOUR LIFE PATH
                        </p>
                        <p className="font-lato font-black text-[18px] text-white mt-[2px] mb-0">
                          {lifePath ? lifePath.title : 'Enter your date of birth'}
                        </p>
                        <p className="text-[12.5px] leading-[1.45] text-[#e8dcf5] mt-[3px] mb-0">
                          {lifePath
                            ? lifePath.description
                            : 'Select your date of birth above to reveal your Life Path description.'}
                        </p>
                      </div>
                    </div>

                    {/* Privacy Note */}
                    <p className="flex items-center gap-[8px] text-[12.5px] text-[#8a7e96] m-0">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="shrink-0"
                      >
                        <rect x="5" y="11" width="14" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                      <span>
                        Only you and Teejaswinni can see these details. They’ll fill in
                        automatically when you book a consultation.
                      </span>
                    </p>

                    {/* Gender, State & PIN code (Saved to DB) */}
                    <div>
                      <p className="text-[14.5px] font-bold text-[#3d2352] mt-0 mb-[7px]">Gender</p>
                      <div className="flex flex-wrap gap-[8px]">
                        {GENDER_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setGenderInput(genderInput === opt ? '' : opt)}
                            className={`h-[40px] px-[16px] rounded-full border font-lato text-[14px] cursor-pointer transition-colors ${
                              genderInput === opt
                                ? 'bg-[#7a5aa6] border-[#7a5aa6] text-white font-bold'
                                : 'bg-white border-[#e2d3c0] text-[#3d2352] hover:border-[#7a5aa6]/50'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-[14px]">
                      <div>
                        <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                          State
                        </label>
                        <input
                          type="text"
                          value={stateInput}
                          onChange={(e) => setStateInput(e.target.value)}
                          placeholder="e.g. Karnataka"
                          className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                        />
                      </div>

                      <div>
                        <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                          PIN code
                        </label>
                        <input
                          type="text"
                          value={pinCodeInput}
                          onChange={(e) => setPinCodeInput(e.target.value)}
                          placeholder="e.g. 560038"
                          className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                        />
                      </div>
                    </div>

                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={saving}
                        className="h-[44px] px-[22px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15px] border-0 cursor-pointer transition-colors disabled:opacity-60"
                      >
                        {saving ? 'Saving…' : 'Save birth details'}
                      </button>
                    </div>
                  </form>
                );
              })()}

              {/* TAB 3B: Billing Details */}
              {activeTab === 'billing' && (
                <form
                  onSubmit={handleSaveBillingDetails}
                  className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] p-[clamp(14px,10.6px_+_0.79vw,22px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[clamp(14px,11.5px_+_0.59vw,20px)]"
                >
                  <div>
                    <h3 className="font-lato font-black text-[clamp(19px,17.7px_+_0.3vw,22px)] leading-[1.2] text-[#3d2352] m-0">
                      Billing details
                    </h3>
                    <p className="text-[13.5px] text-[#5d4d6e] mt-[6px] mb-0">
                      Used on future Tax Invoices. Past paid invoices remain unchanged.
                    </p>
                  </div>

                  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-[14px]">
                    <div>
                      <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                        Billing name / Legal name
                      </label>
                      <input
                        type="text"
                        value={billingNameInput}
                        onChange={(e) => setBillingNameInput(e.target.value)}
                        placeholder="e.g. Priya Sharma"
                        className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                      />
                    </div>

                    <div>
                      <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                        GSTIN (optional)
                      </label>
                      <input
                        type="text"
                        value={billingGstinInput}
                        onChange={(e) => setBillingGstinInput(e.target.value)}
                        placeholder="e.g. 29ABCDE1234F1Z5"
                        className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6] uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[14.5px] font-bold text-[#3d2352] mb-[7px]">
                      Billing address
                    </label>
                    <input
                      type="text"
                      value={billingAddressInput}
                      onChange={(e) => setBillingAddressInput(e.target.value)}
                      placeholder="e.g. 42, 5th Cross, Indiranagar, Bengaluru 560038"
                      className="w-full h-[48px] rounded-[12px] bg-white border border-[#e6d9c6] px-[16px] text-[15.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="h-[46px] px-[26px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[15px] border-0 cursor-pointer transition-colors"
                    >
                      Save billing details
                    </button>
                  </div>
                </form>
              )}

              {activeTab === 'security' && (
                <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(16px,14.3px_+_0.4vw,20px)] px-[clamp(14px,10.6px_+_0.79vw,22px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[16px]">
                  <div>
                    <h2 className="font-lato font-black text-[clamp(17.5px,16.45px_+_0.25vw,20px)] leading-[1.2] text-[#3d2352] m-0">
                      Log in &amp; security
                    </h2>
                    <p className="text-[14px] leading-[16.8px] text-[#5d4d6e] mt-[4px] mb-0">
                      No passwords here. You log in with an email link or Google.
                    </p>
                  </div>

                  {/* Email login link card */}
                  <div className="rounded-[12px] border border-[#efe4d2] bg-white p-[14px] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-[12px] min-w-0">
                      <span className="w-[38px] h-[38px] rounded-full bg-[#f4eff7] text-[#7a5aa6] flex items-center justify-center shrink-0">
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
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <path d="m3 7 9 6 9-6" />
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-[15px] text-[#3d2352] m-0">
                          Email login link
                        </p>
                        <p className="text-[13px] text-[#8a7e96] mt-[2px] mb-0 truncate">
                          {user?.email || 'priya.sharma@gmail.com'} · always on
                        </p>
                      </div>
                    </div>
                    <span className="bg-[#e7f6ec] text-[#1f7a45] rounded-full py-[3px] px-[12px] text-[12px] font-bold shrink-0">
                      On
                    </span>
                  </div>

                  {/* Google connection card */}
                  <div className="rounded-[12px] border border-[#efe4d2] bg-white p-[14px] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-[12px] min-w-0">
                      <span className="w-[38px] h-[38px] rounded-full bg-[#faf5ec] border border-[#efe4d2] flex items-center justify-center shrink-0">
                        <img
                          src="/images/google-icon.svg"
                          alt="Google"
                          className="w-[18px] h-[18px]"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-[15px] text-[#3d2352] m-0">Google</p>
                        <p className="text-[13px] text-[#8a7e96] mt-[2px] mb-0 truncate">
                          {googleConnected
                            ? `Connected as ${user?.email || 'priya.sharma@gmail.com'}`
                            : 'Not connected'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setGoogleConnected((prev) => !prev);
                        showToast(
                          googleConnected ? 'Google sign-in disconnected.' : 'Google sign-in connected.'
                        );
                      }}
                      className={`h-[34px] px-[14px] rounded-full border text-[13px] font-bold bg-white cursor-pointer transition-colors shrink-0 ${
                        googleConnected
                          ? 'border-[#b42318]/40 text-[#b42318] hover:bg-red-50'
                          : 'border-[#7a5aa6] text-[#7a5aa6] hover:bg-[#faf5ff]'
                      }`}
                    >
                      {googleConnected ? 'Disconnect' : 'Connect'}
                    </button>
                  </div>

                  {/* Where you're logged in */}
                  <div className="pt-1 flex flex-col gap-[10px]">
                    <p className="font-bold text-[14.5px] text-[#3d2352] m-0">
                      Where you’re logged in
                    </p>

                    <div className="flex flex-col divide-y divide-[#efe4d2]">
                      {loggedInDevices.map((dev) => (
                        <div
                          key={dev.id}
                          className="py-[10px] flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-[12px] min-w-0">
                            <span className="text-[#8a7e96] flex items-center justify-center shrink-0">
                              {dev.icon === 'laptop' && (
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
                                  <rect x="3" y="4" width="18" height="12" rx="2" />
                                  <path d="M2 20h20" />
                                </svg>
                              )}
                              {dev.icon === 'phone' && (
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
                                  <rect x="7" y="2" width="10" height="20" rx="2" />
                                  <path d="M12 18h.01" />
                                </svg>
                              )}
                              {dev.icon === 'monitor' && (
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
                                  <rect x="2" y="3" width="20" height="14" rx="2" />
                                  <path d="M8 21h8M12 17v4" />
                                </svg>
                              )}
                            </span>
                            <div>
                              <p className="font-bold text-[14px] text-[#3d2352] m-0">
                                {dev.name}
                              </p>
                              <p className="text-[12.5px] text-[#8a7e96] mt-[1px] mb-0">
                                {dev.meta}
                              </p>
                            </div>
                          </div>

                          {dev.isCurrent ? (
                            <span className="bg-[#e7f6ec] text-[#1f7a45] rounded-full py-[3px] px-[10px] text-[12px] font-bold shrink-0">
                              This device
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setLoggedInDevices((prev) =>
                                  prev.filter((item) => item.id !== dev.id)
                                );
                                showToast(`Logged out of ${dev.name}.`);
                              }}
                              className="text-[13px] font-bold text-[#b42318] hover:underline bg-transparent border-0 p-0 cursor-pointer shrink-0"
                            >
                              Log out
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setLoggedInDevices((prev) => prev.filter((item) => item.isCurrent));
                        showToast('Logged out of all other devices.');
                      }}
                      className="h-[40px] px-[18px] rounded-full border border-[#7a5aa6]/40 bg-white text-[#3d2352] hover:bg-[#faf5ec] font-bold text-[13.5px] cursor-pointer transition-colors"
                    >
                      Log out of all other devices
                    </button>
                  </div>
                </section>
              )}

              {activeTab === 'notifications' && (
                <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(16px,14.3px_+_0.4vw,20px)] px-[clamp(14px,10.6px_+_0.79vw,22px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[16px]">
                  <div>
                    <h2 className="font-lato font-black text-[clamp(17.5px,16.45px_+_0.25vw,20px)] leading-[1.2] text-[#3d2352] m-0">
                      Notifications
                    </h2>
                    <p className="text-[14px] leading-[16.8px] text-[#5d4d6e] mt-[4px] mb-0">
                      Choose which emails and reminders you’d like to receive.
                    </p>
                  </div>

                  <div className="flex flex-col gap-3">
                    {[
                      {
                        key: 'notifyClasses' as const,
                        label: 'Live class & Q&A reminders',
                        desc: '1-hour reminder before Teejaswinni goes live.',
                        checked: notifyClasses,
                        toggle: (next: boolean) => setNotifyClasses(next),
                      },
                      {
                        key: 'notifyConsultations' as const,
                        label: 'Consultation updates',
                        desc: 'Booking confirmations, Google Meet links, and summary alerts.',
                        checked: notifyConsultations,
                        toggle: (next: boolean) => setNotifyConsultations(next),
                      },
                      {
                        key: 'notifyUpdates' as const,
                        label: 'New lessons & portal announcements',
                        desc: 'Occasional updates when new courses or notes are added.',
                        checked: notifyUpdates,
                        toggle: (next: boolean) => setNotifyUpdates(next),
                      },
                    ].map((item) => (
                      <label
                        key={item.label}
                        className="flex items-center justify-between gap-4 p-[14px] rounded-[12px] bg-[#faf5ec] cursor-pointer"
                      >
                        <div>
                          <p className="font-bold text-[14.5px] text-[#3d2352] m-0">{item.label}</p>
                          <p className="text-[13px] text-[#5d4d6e] mt-0.5 mb-0">{item.desc}</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={async () => {
                            const nextVal = !item.checked;
                            item.toggle(nextVal);
                            try {
                              await AuthService.saveOnboarding({ [item.key]: nextVal });
                              showToast('Notification preference saved.');
                            } catch {
                              showToast('Notification preference updated locally.');
                            }
                          }}
                          className="w-[18px] h-[18px] accent-[#7a5aa6] cursor-pointer shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                </section>
              )}

              {activeTab === 'privacy' && (
                <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(16px,14.3px_+_0.4vw,20px)] px-[clamp(14px,10.6px_+_0.79vw,22px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[16px]">
                  <div>
                    <h2 className="font-lato font-black text-[clamp(17.5px,16.45px_+_0.25vw,20px)] leading-[1.2] text-[#3d2352] m-0">
                      Privacy &amp; data
                    </h2>
                    <p className="text-[14px] leading-[16.8px] text-[#5d4d6e] mt-[4px] mb-0">
                      Your birth chart details and consultation notes stay private between you and
                      Teejaswinni.
                    </p>
                  </div>

                  <div className="rounded-[12px] bg-[#faf5ec] p-[14px] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[14.5px] text-[#3d2352] m-0">
                        Download your profile data
                      </p>
                      <p className="text-[13px] text-[#5d4d6e] mt-0.5 mb-0">
                        Export a JSON copy of your profile and birth details.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadData}
                      className="h-[38px] px-[16px] rounded-full border border-[#7a5aa6] bg-white text-[#7a5aa6] hover:bg-[#faf5ff] font-bold text-[13.5px] cursor-pointer transition-colors"
                    >
                      Export JSON
                    </button>
                  </div>

                  <div className="rounded-[12px] bg-[#fff5f5] border border-[#b42318]/20 p-[14px] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[14.5px] text-[#b42318] m-0">
                        Delete my account
                      </p>
                      <p className="text-[13px] text-[#5d4d6e] mt-0.5 mb-0">
                        Permanently remove your account, birth details, and all portal data from
                        our database.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteConfirmText('');
                        setShowDeleteModal(true);
                      }}
                      className="h-[38px] px-[16px] rounded-full border border-[#b42318]/40 bg-white text-[#b42318] hover:bg-red-50 font-bold text-[13.5px] cursor-pointer transition-colors"
                    >
                      Delete my account
                    </button>
                  </div>
                </section>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Footer */}
      <StudentFooter />

      {/* Compact Floating Toast Pill */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] px-5 py-2.5 rounded-full bg-[#22133d]/90 text-white text-[13.5px] font-bold shadow-lg backdrop-blur-xs pointer-events-none whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}

      {/* Modal: Delete My Account */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <h3 className="font-lato font-black text-[20px] text-[#b42318] m-0">
                Delete your account?
              </h3>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-[14px] leading-[1.5] text-[#5d4d6e] mt-4 mb-3">
              This will permanently delete your account, birth details, enrollments, and progress.
              This action cannot be undone.
            </p>

            <label className="block text-[13px] font-bold text-[#3d2352] mb-1.5">
              Type <span className="text-[#b42318]">DELETE</span> to confirm
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full h-[44px] rounded-[12px] bg-white border border-[#e6d9c6] px-4 text-[14.5px] text-[#3d2352] outline-none focus:border-[#b42318]"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#3d2352] font-bold text-[14px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmText.trim() !== 'DELETE' || deletingAccount}
                onClick={async () => {
                  setDeletingAccount(true);
                  try {
                    const emailKey = user?.email?.toLowerCase();
                    await AuthService.deleteAccount();
                    if (emailKey) {
                      try {
                        localStorage.removeItem(`divine_student_profile_${emailKey}`);
                      } catch {
                        // ignore
                      }
                    }
                    navigate('/login');
                  } catch (err: any) {
                    showToast(err?.message || 'Could not delete account.');
                  } finally {
                    setDeletingAccount(false);
                  }
                }}
                className="px-5 h-[40px] rounded-full bg-[#b42318] hover:bg-[#911d14] disabled:opacity-50 text-white font-bold text-[14px] border-0 cursor-pointer"
              >
                {deletingAccount ? 'Deleting…' : 'Permanently delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Change Email */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <h3 className="font-lato font-black text-[20px] m-0">Change login email</h3>
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRequestEmailChange} className="mt-4 flex flex-col gap-4">
              <p className="text-[13.5px] text-[#5d4d6e] m-0">
                We’ll send a verification link to your new email before updating your login address.
              </p>
              <input
                type="email"
                required
                value={newEmailInput}
                onChange={(e) => setNewEmailInput(e.target.value)}
                placeholder="new.email@example.com"
                className="w-full h-[46px] rounded-[12px] bg-white border border-[#e6d9c6] px-3.5 text-[14.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
              />
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowEmailModal(false)}
                  className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#3d2352] font-bold text-[14px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
                >
                  Send link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Adjust / Crop Uploaded Photo */}
      {cropSrc && (() => {
        const { dispW, dispH } = getCropBounds(
          cropNatSize.w,
          cropNatSize.h,
          cropZoom
        );
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
            <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
              <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
                <h3 className="font-lato font-black text-[20px] m-0">Adjust your photo</h3>
                <button
                  type="button"
                  onClick={() => setCropSrc(null)}
                  className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
                >
                  ✕
                </button>
              </div>

              <p className="text-[13.5px] text-[#5d4d6e] mt-3 mb-4">
                Drag or swipe to move, and use the Zoom slider or pinch to frame your photo inside
                the circle, then click Apply.
              </p>

              {/* Circular Crop Frame (Supports 1-finger drag + 2-finger pinch-to-zoom) */}
              <div className="flex justify-center">
                <div
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

                    if (activePointersRef.current.size === 2) {
                      const pts = Array.from(activePointersRef.current.values());
                      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
                      pinchStartRef.current = { dist: Math.max(1, dist), zoom: cropZoom };
                      dragStartRef.current = null;
                    } else if (activePointersRef.current.size === 1) {
                      pinchStartRef.current = null;
                      dragStartRef.current = {
                        x: e.clientX,
                        y: e.clientY,
                        origX: cropOffset.x,
                        origY: cropOffset.y,
                      };
                    }
                  }}
                  onPointerMove={(e) => {
                    if (!activePointersRef.current.has(e.pointerId)) return;
                    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

                    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
                      const pts = Array.from(activePointersRef.current.values());
                      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
                      const nextZoom = Math.min(
                        3,
                        Math.max(1, pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist))
                      );
                      setCropZoom(nextZoom);
                      setCropOffset((prev) =>
                        clampCropOffset(prev.x, prev.y, cropNatSize.w, cropNatSize.h, nextZoom)
                      );
                    } else if (activePointersRef.current.size === 1 && dragStartRef.current) {
                      const dx = e.clientX - dragStartRef.current.x;
                      const dy = e.clientY - dragStartRef.current.y;
                      setCropOffset(
                        clampCropOffset(
                          dragStartRef.current.origX + dx,
                          dragStartRef.current.origY + dy,
                          cropNatSize.w,
                          cropNatSize.h,
                          cropZoom
                        )
                      );
                    }
                  }}
                  onPointerUp={(e) => {
                    activePointersRef.current.delete(e.pointerId);
                    if (activePointersRef.current.size < 2) {
                      pinchStartRef.current = null;
                    }
                    if (activePointersRef.current.size === 1) {
                      const remaining = Array.from(activePointersRef.current.values())[0];
                      dragStartRef.current = {
                        x: remaining.x,
                        y: remaining.y,
                        origX: cropOffset.x,
                        origY: cropOffset.y,
                      };
                    } else {
                      dragStartRef.current = null;
                    }
                  }}
                  onPointerCancel={(e) => {
                    activePointersRef.current.delete(e.pointerId);
                    pinchStartRef.current = null;
                    dragStartRef.current = null;
                  }}
                  className="relative rounded-full overflow-hidden border-[3px] border-[#d9952f] bg-[#efe4d2] cursor-grab active:cursor-grabbing touch-none select-none shadow-md"
                  style={{ width: `${CROP_BOX_SIZE}px`, height: `${CROP_BOX_SIZE}px` }}
                >
                  <img
                    src={cropSrc}
                    alt="Adjust crop"
                    draggable={false}
                    className="pointer-events-none select-none max-w-none block"
                    style={{
                      position: 'absolute',
                      width: `${dispW}px`,
                      height: `${dispH}px`,
                      left: `${CROP_BOX_SIZE / 2 - dispW / 2 + cropOffset.x}px`,
                      top: `${CROP_BOX_SIZE / 2 - dispH / 2 + cropOffset.y}px`,
                    }}
                  />
                </div>
              </div>

              {/* Zoom Slider (Mobile, Tablet, and Desktop) */}
              <div className="flex mt-5 flex-col gap-3">
                <label className="flex items-center justify-between gap-3 text-[13px] font-bold text-[#3d2352]">
                  <span className="w-14 shrink-0">Zoom</span>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={cropZoom}
                    onChange={(e) => {
                      const nextZoom = Number(e.target.value);
                      setCropZoom(nextZoom);
                      setCropOffset((prev) =>
                        clampCropOffset(prev.x, prev.y, cropNatSize.w, cropNatSize.h, nextZoom)
                      );
                    }}
                    className="flex-1 accent-[#7a5aa6] cursor-pointer"
                  />
                </label>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCropSrc(null)}
                  className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#3d2352] font-bold text-[14px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyCroppedPhoto}
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
                >
                  Apply photo
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
