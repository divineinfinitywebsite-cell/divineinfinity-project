import React, { useEffect, useState } from 'react';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import {
  User as UserIcon,
  Home,
  CircleDollarSign,
  Bell,
  Plug,
  Shield,
  Camera,
  CheckCircle2,
  ExternalLink,
  Laptop,
  Smartphone,
  Monitor,
  Check,
} from 'lucide-react';

type SettingsTab = 'profile' | 'academy' | 'payments' | 'notifications' | 'connections' | 'security';

interface NotificationRow {
  id: string;
  label: string;
  whatsapp: boolean;
  email: boolean;
  inAdmin: boolean;
}

interface SettingsState {
  profile: {
    avatarUrl: string;
    websiteName: string;
    title: string;
    about: string;
    loginEmail: string;
    mobile: string;
  };
  academy: {
    academyName: string;
    tagline: string;
    contactPhone: string;
    contactEmail: string;
    address: string;
    gstin: string;
    whatsappNumber: string;
    instagram: string;
    youtube: string;
    facebook: string;
  };
  payments: {
    defaultAccessPeriod: string;
    remindBeforeEnd: string;
    addGst: boolean;
    invoicePrefix: string;
    gstRate: string;
  };
  notifications: {
    rows: NotificationRow[];
    quietHours: boolean;
  };
  connections: {
    zoomConnected: boolean;
    wordpressUrl: string;
    wordpressConnected: boolean;
  };
  security: {
    twoFactorEnabled: boolean;
  };
}

const STORAGE_KEY = 'divine_admin_settings_v2';

const DEFAULT_SETTINGS: SettingsState = {
  profile: {
    avatarUrl: '/images/logo2.webp',
    websiteName: 'Teejaswinni K Lokesh',
    title: 'Numerologist and Astrologer',
    about:
      'For over 5 years, Teejaswinni K Lokesh has been helping people through Numerology, Astrology, Tarot, Vaastu, and Manifestation. Through structured courses and one-on-one consultations, she has guided hundreds of people in making informed life decisions.',
    loginEmail: 'teejaswinni@example.com',
    mobile: '+91 98765 43210',
  },
  academy: {
    academyName: 'Diviine Infinity Numerology',
    tagline: 'Sarve Jana Sukhino Bhavantu',
    contactPhone: '+91 98765 43210',
    contactEmail: 'abcdef@gmail.com',
    address: '123, Green Valley Road, Indiranagar, Bengaluru, Karnataka 560038, India',
    gstin: '29ABCDE1234F1Z5',
    whatsappNumber: '+91 98765 43210',
    instagram: 'https://instagram.com/diviineinfinity',
    youtube: 'https://youtube.com/@diviineinfinity',
    facebook: 'https://facebook.com/diviineinfinity',
  },
  payments: {
    defaultAccessPeriod: '1 year',
    remindBeforeEnd: '30 days',
    addGst: true,
    invoicePrefix: 'INV-',
    gstRate: '18%',
  },
  notifications: {
    rows: [
      { id: 'new_enrollment', label: 'New enrollment', whatsapp: true, email: false, inAdmin: true },
      { id: 'payment_received', label: 'Payment received', whatsapp: false, email: true, inAdmin: true },
      { id: 'course_ending', label: 'Course access ending', whatsapp: true, email: false, inAdmin: true },
      { id: 'consultation_req', label: 'Consultation request', whatsapp: true, email: true, inAdmin: true },
      { id: 'student_question', label: 'New student question', whatsapp: false, email: false, inAdmin: true },
      { id: 'review_approve', label: 'Review to approve', whatsapp: false, email: false, inAdmin: true },
      { id: 'daily_summary', label: 'Daily summary at 8 AM', whatsapp: true, email: true, inAdmin: false },
    ],
    quietHours: true,
  },
  connections: {
    zoomConnected: false,
    wordpressUrl: 'https://blog.diviineinfinity.in',
    wordpressConnected: false,
  },
  security: {
    twoFactorEnabled: true,
  },
};

const TABS: { id: SettingsTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'profile', label: 'Profile', Icon: UserIcon },
  { id: 'academy', label: 'Academy details', Icon: Home },
  { id: 'payments', label: 'Payments', Icon: CircleDollarSign },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'connections', label: 'Connections', Icon: Plug },
  { id: 'security', label: 'Security', Icon: Shield },
];

export const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [settings, setSettings] = useState<SettingsState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [passwordForm, setPasswordForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [devices, setDevices] = useState([
    {
      id: 'dev-1',
      name: 'MacBook Air · Chrome',
      meta: 'Bengaluru · active now',
      isCurrent: true,
      icon: 'laptop' as const,
    },
    {
      id: 'dev-2',
      name: 'iPhone 15 · Safari',
      meta: 'Bengaluru · 2 hours ago',
      isCurrent: false,
      icon: 'phone' as const,
    },
    {
      id: 'dev-3',
      name: 'Windows PC · Edge',
      meta: 'Mysuru · 6 days ago',
      isCurrent: false,
      icon: 'monitor' as const,
    },
  ]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const persist = (next: SettingsState, msg?: string) => {
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    if (msg) setToastMsg(msg);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        persist(
          {
            ...settings,
            profile: { ...settings.profile, avatarUrl: reader.result as string },
          },
          'Profile photo updated.'
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.current || !passwordForm.next) {
      setToastMsg('Please fill in your current and new password.');
      return;
    }
    if (passwordForm.next.length < 8 || !/\d/.test(passwordForm.next)) {
      setToastMsg('Password must be at least 8 characters and include a number.');
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      setToastMsg('New passwords do not match.');
      return;
    }
    setPasswordForm({ current: '', next: '', confirm: '' });
    setToastMsg('Password updated.');
  };

  const toggleMatrixCell = (rowId: string, channel: 'whatsapp' | 'email' | 'inAdmin') => {
    const nextRows = settings.notifications.rows.map((r) =>
      r.id === rowId ? { ...r, [channel]: !r[channel] } : r
    );
    persist({
      ...settings,
      notifications: { ...settings.notifications, rows: nextRows },
    });
  };

  const inputClass =
    'w-full h-[46px] mt-2 px-[14px] rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[#f3eefb] text-[clamp(14px,13.58px_+_0.1vw,15px)] placeholder:text-[#b9addb]/60 focus:outline-none focus:border-[#fdd9a3] transition-colors';

  const selectClass =
    'w-full h-[46px] mt-2 px-[14px] rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[#f3eefb] text-[clamp(14px,13.58px_+_0.1vw,15px)] focus:outline-none focus:border-[#fdd9a3] transition-colors cursor-pointer';

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.875rem,0.5rem_+_1.2vw,1.75rem)] gap-[clamp(0.875rem,0.6rem_+_0.8vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif',
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
      }}
    >
      <AdminSidebar />

      <div className="flex-1 flex flex-col gap-[clamp(0.875rem,0.6rem_+_0.8vw,1.25rem)] min-w-0 max-w-[1286px] w-full">
        <AdminHeader title="Settings" />

        {toastMsg && (
          <div className="rounded-[12px] bg-[#1f7a45]/25 border border-[#3fae6b]/40 text-[#d8f7e3] px-4 py-2.5 text-[13.5px] font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#3fae6b] shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Page Heading */}
        <div>
          <h2
            className="text-[clamp(24px,21.5px_+_0.59vw,30px)] leading-[1.2] text-[#f7d2a0] font-normal m-0"
            style={{ fontFamily: '"Gilda Display", Georgia, serif' }}
          >
            Settings
          </h2>
          <p className="text-[clamp(13.5px,12.66px_+_0.2vw,15.5px)] leading-[1.35] text-[#f3eefb] mt-[6px] mb-0">
            Your profile, academy details, payments, alerts, connected apps and security.
          </p>
        </div>

        {/* 2-Column Settings Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[clamp(220px,195px_+_3vw,250px)_minmax(0,1fr)] gap-[clamp(14px,11.5px_+_0.59vw,20px)] items-start">
          {/* Left Settings Sub-Navigation */}
          <nav className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[10px] flex flex-row lg:flex-col gap-[4px] overflow-x-auto">
            {TABS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`h-[clamp(40px,37.5px_+_0.59vw,46px)] px-[14px] rounded-[12px] flex items-center gap-[12px] text-[clamp(13.5px,12.87px_+_0.15vw,15px)] whitespace-nowrap border-0 cursor-pointer transition-colors text-left shrink-0 ${
                    isActive
                      ? 'bg-[#fdd9a3] text-[#3a2468] font-bold'
                      : 'bg-transparent text-[#f3eefb] font-normal hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon
                    className={`w-[19px] h-[19px] shrink-0 ${
                      isActive ? 'text-[#3a2468]' : 'text-[#f3eefb]'
                    }`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Settings Panel */}
          <div className="flex flex-col gap-[20px] min-w-0">
            {/* 1. PROFILE */}
            {activeTab === 'profile' && (
              <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(14px,12.3px_+_0.39vw,18px)] pb-[20px] flex flex-col gap-[16px]">
                <div>
                  <h2 className="font-lato font-black text-[clamp(18px,17.16px_+_0.2vw,20px)] leading-[24px] text-[#f7d2a0] m-0">
                    Your profile
                  </h2>
                  <p className="text-[13.5px] text-[#b9addb] mt-[4px] mb-0">
                    How you appear to students and on the website.
                  </p>
                </div>

                {/* Avatar Upload Row */}
                <div className="flex flex-wrap items-center gap-[16px]">
                  <img
                    src={settings.profile.avatarUrl}
                    alt={settings.profile.websiteName}
                    className="w-[80px] h-[80px] rounded-full object-cover border-[1.6px] border-[#fdd9a3] shrink-0"
                  />
                  <div className="flex flex-col gap-[6px]">
                    <label className="inline-flex items-center gap-[8px] h-[38px] px-[16px] rounded-full border border-[#fdd9a3] text-[#fdd9a3] hover:bg-[#fdd9a3]/10 text-[14px] font-medium cursor-pointer self-start transition-colors">
                      <Camera className="w-[17px] h-[17px] shrink-0" />
                      <span>Change photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="sr-only"
                      />
                    </label>
                    <span className="text-[12.5px] text-[#b9addb]">
                      Shown in the admin and on the website’s About section
                    </span>
                  </div>
                </div>

                {/* Name + Title */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Name on the website
                    <input
                      type="text"
                      value={settings.profile.websiteName}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          profile: { ...prev.profile, websiteName: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Title
                    <input
                      type="text"
                      value={settings.profile.title}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          profile: { ...prev.profile, title: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                    <span className="block text-[12.5px] text-[#b9addb] mt-[6px]">
                      e.g. Numerologist and Astrologer
                    </span>
                  </label>
                </div>

                {/* About you */}
                <label className="block text-[14.5px] text-[#f3eefb]">
                  About you
                  <textarea
                    rows={4}
                    value={settings.profile.about}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        profile: { ...prev.profile, about: e.target.value },
                      }))
                    }
                    className="w-full min-h-[120px] mt-2 py-[12px] px-[14px] rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[#f3eefb] text-[clamp(14px,13.58px_+_0.1vw,15px)] leading-[24px] focus:outline-none focus:border-[#fdd9a3] transition-colors resize-y"
                  />
                  <span className="block text-[12.5px] text-[#b9addb] mt-[6px]">
                    Appears in “About Teejaswinni” on the homepage.
                  </span>
                </label>

                {/* Login email + Mobile */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Login email
                    <input
                      type="email"
                      value={settings.profile.loginEmail}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          profile: { ...prev.profile, loginEmail: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Mobile for sign-in codes
                    <input
                      type="tel"
                      value={settings.profile.mobile}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          profile: { ...prev.profile, mobile: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => persist(settings, 'Profile settings saved.')}
                    className="h-[40px] px-5 rounded-full bg-[#fdd9a3] hover:bg-[#ffe4bc] text-[#3a2468] font-bold text-[14px] border-0 cursor-pointer transition-colors"
                  >
                    Save changes
                  </button>
                </div>
              </section>
            )}

            {/* 2. ACADEMY DETAILS */}
            {activeTab === 'academy' && (
              <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(14px,12.3px_+_0.39vw,18px)] pb-[20px] flex flex-col gap-[16px]">
                <div>
                  <h2 className="font-lato font-black text-[clamp(18px,17.16px_+_0.2vw,20px)] leading-[24px] text-[#f7d2a0] m-0">
                    Academy details
                  </h2>
                  <p className="text-[13.5px] text-[#b9addb] mt-[4px] mb-0">
                    Used in the website footer, emails and invoices, so they always match.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Academy name
                    <input
                      type="text"
                      value={settings.academy.academyName}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academy: { ...prev.academy, academyName: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Tagline
                    <input
                      type="text"
                      value={settings.academy.tagline}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academy: { ...prev.academy, tagline: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                    <span className="block text-[12.5px] text-[#b9addb] mt-[6px]">
                      Shown above the homepage heading
                    </span>
                  </label>

                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Contact phone
                    <input
                      type="tel"
                      value={settings.academy.contactPhone}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academy: { ...prev.academy, contactPhone: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Contact email
                    <input
                      type="email"
                      value={settings.academy.contactEmail}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academy: { ...prev.academy, contactEmail: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                <label className="block text-[14.5px] text-[#f3eefb]">
                  Address
                  <textarea
                    rows={2}
                    value={settings.academy.address}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        academy: { ...prev.academy, address: e.target.value },
                      }))
                    }
                    className="w-full min-h-[72px] mt-2 py-[12px] px-[14px] rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[#f3eefb] text-[clamp(14px,13.58px_+_0.1vw,15px)] leading-[22px] focus:outline-none focus:border-[#fdd9a3] transition-colors resize-y"
                  />
                </label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                  <label className="block text-[14.5px] text-[#f3eefb]">
                    GSTIN
                    <input
                      type="text"
                      value={settings.academy.gstin}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academy: { ...prev.academy, gstin: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                    <span className="block text-[12.5px] text-[#b9addb] mt-[6px]">
                      Printed on invoices. Leave empty if not registered.
                    </span>
                  </label>

                  <label className="block text-[14.5px] text-[#f3eefb]">
                    WhatsApp number for students
                    <input
                      type="tel"
                      value={settings.academy.whatsappNumber}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academy: { ...prev.academy, whatsappNumber: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                    <span className="block text-[12.5px] text-[#b9addb] mt-[6px]">
                      Used by the green WhatsApp button on the website
                    </span>
                  </label>
                </div>

                <p className="text-[13px] font-bold tracking-[1.5px] text-[#b9addb] uppercase m-0 pt-1">
                  SOCIAL LINKS
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Instagram
                    <input
                      type="url"
                      value={settings.academy.instagram}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academy: { ...prev.academy, instagram: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="block text-[14.5px] text-[#f3eefb]">
                    YouTube
                    <input
                      type="url"
                      value={settings.academy.youtube}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academy: { ...prev.academy, youtube: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                <label className="block text-[14.5px] text-[#f3eefb]">
                  Facebook
                  <input
                    type="url"
                    value={settings.academy.facebook}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        academy: { ...prev.academy, facebook: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </label>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => persist(settings, 'Academy details saved.')}
                    className="h-[40px] px-5 rounded-full bg-[#fdd9a3] hover:bg-[#ffe4bc] text-[#3a2468] font-bold text-[14px] border-0 cursor-pointer transition-colors"
                  >
                    Save changes
                  </button>
                </div>
              </section>
            )}

            {/* 3. PAYMENTS */}
            {activeTab === 'payments' && (
              <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(14px,12.3px_+_0.39vw,18px)] pb-[20px] flex flex-col gap-[16px]">
                <div>
                  <h2 className="font-lato font-black text-[clamp(18px,17.16px_+_0.2vw,20px)] leading-[24px] text-[#f7d2a0] m-0">
                    Payments
                  </h2>
                  <p className="text-[13.5px] text-[#b9addb] mt-[4px] mb-0">
                    How students pay and how you get paid.
                  </p>
                </div>

                {/* Connected Payment Cards */}
                <div className="flex flex-col gap-[10px]">
                  <div className="bg-white/[0.04] border border-white/10 rounded-[12px] py-[14px] px-[16px] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-bold text-[#f3eefb] m-0">Razorpay</p>
                      <p className="text-[13px] text-[#b9addb] mt-[2px] mb-0">
                        Account acc_N2kR8x · cards, UPI and net banking
                      </p>
                    </div>
                    <div className="flex items-center gap-[10px] shrink-0">
                      <span className="bg-[#3fd07a]/[0.16] text-[#3fd07a] rounded-full py-[3px] px-[10px] text-[12.5px]">
                        Connected
                      </span>
                      <a
                        href="https://dashboard.razorpay.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-[34px] px-[14px] rounded-full border border-white/25 hover:border-[#fdd9a3] text-[#f3eefb] text-[13px] inline-flex items-center gap-[6px] no-underline transition-colors"
                      >
                        <ExternalLink className="w-[14px] h-[14px]" />
                        <span>Open Razorpay</span>
                      </a>
                    </div>
                  </div>

                  <div className="bg-white/[0.04] border border-white/10 rounded-[12px] py-[14px] px-[16px] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-bold text-[#f3eefb] m-0">
                        Payout bank account
                      </p>
                      <p className="text-[13px] text-[#b9addb] mt-[2px] mb-0">
                        HDFC Bank ••4417 · payouts every 2 working days
                      </p>
                    </div>
                    <div className="flex items-center gap-[10px] shrink-0">
                      <span className="bg-[#3fd07a]/[0.16] text-[#3fd07a] rounded-full py-[3px] px-[10px] text-[12.5px]">
                        Connected
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setToastMsg('Bank account updates are managed in your Razorpay dashboard.')
                        }
                        className="h-[34px] px-[14px] rounded-full border border-white/25 hover:border-[#fdd9a3] bg-transparent text-[#f3eefb] text-[13px] cursor-pointer transition-colors"
                      >
                        Change
                      </button>
                    </div>
                  </div>
                </div>

                {/* Course access */}
                <div className="pt-1">
                  <h3 className="text-[15px] font-bold text-[#f3eefb] m-0">Course access</h3>
                  <p className="text-[13px] text-[#b9addb] mt-[2px] mb-0">
                    Students pay once, in full. Each course can override the default length.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Default access period
                    <select
                      value={settings.payments.defaultAccessPeriod}
                      onChange={(e) =>
                        persist(
                          {
                            ...settings,
                            payments: {
                              ...settings.payments,
                              defaultAccessPeriod: e.target.value,
                            },
                          },
                          'Default access period updated.'
                        )
                      }
                      className={selectClass}
                    >
                      <option value="6 months" className="bg-[#271f54]">
                        6 months
                      </option>
                      <option value="1 year" className="bg-[#271f54]">
                        1 year
                      </option>
                      <option value="2 years" className="bg-[#271f54]">
                        2 years
                      </option>
                      <option value="Lifetime" className="bg-[#271f54]">
                        Lifetime
                      </option>
                    </select>
                  </label>

                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Remind students before access ends
                    <select
                      value={settings.payments.remindBeforeEnd}
                      onChange={(e) =>
                        persist(
                          {
                            ...settings,
                            payments: {
                              ...settings.payments,
                              remindBeforeEnd: e.target.value,
                            },
                          },
                          'Access reminder timing updated.'
                        )
                      }
                      className={selectClass}
                    >
                      <option value="7 days" className="bg-[#271f54]">
                        7 days
                      </option>
                      <option value="15 days" className="bg-[#271f54]">
                        15 days
                      </option>
                      <option value="30 days" className="bg-[#271f54]">
                        30 days
                      </option>
                      <option value="60 days" className="bg-[#271f54]">
                        60 days
                      </option>
                    </select>
                  </label>
                </div>

                {/* Add GST to invoices toggle */}
                <div className="flex items-center justify-between gap-[14px] py-[6px]">
                  <div>
                    <span className="block text-[15px] font-bold text-[#f3eefb]">
                      Add GST to invoices
                    </span>
                    <span className="block text-[13px] text-[#b9addb] mt-[2px]">
                      Shows CGST and SGST (or IGST) on every invoice
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.payments.addGst}
                    onClick={() =>
                      persist(
                        {
                          ...settings,
                          payments: { ...settings.payments, addGst: !settings.payments.addGst },
                        },
                        'GST invoice setting updated.'
                      )
                    }
                    className={`w-[48px] h-[26px] rounded-[13px] p-[3px] border-0 cursor-pointer transition-colors shrink-0 flex items-center ${
                      settings.payments.addGst
                        ? 'bg-[#fdd9a3] justify-end'
                        : 'bg-white/20 justify-start'
                    }`}
                  >
                    <span className="w-[20px] h-[20px] rounded-full bg-[#3a2468] block" />
                  </button>
                </div>

                {/* Invoice prefix + GST rate */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                  <label className="block text-[14.5px] text-[#f3eefb]">
                    Invoice number prefix
                    <input
                      type="text"
                      value={settings.payments.invoicePrefix}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          payments: { ...prev.payments, invoicePrefix: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                    <span className="block text-[12.5px] text-[#b9addb] mt-[6px]">
                      Next invoice: {settings.payments.invoicePrefix || 'INV-'}2062
                    </span>
                  </label>

                  <label className="block text-[14.5px] text-[#f3eefb]">
                    GST rate
                    <select
                      value={settings.payments.gstRate}
                      onChange={(e) =>
                        persist(
                          {
                            ...settings,
                            payments: { ...settings.payments, gstRate: e.target.value },
                          },
                          'GST rate updated.'
                        )
                      }
                      className={selectClass}
                    >
                      <option value="0%" className="bg-[#271f54]">
                        0%
                      </option>
                      <option value="5%" className="bg-[#271f54]">
                        5%
                      </option>
                      <option value="12%" className="bg-[#271f54]">
                        12%
                      </option>
                      <option value="18%" className="bg-[#271f54]">
                        18%
                      </option>
                    </select>
                  </label>
                </div>

                <p className="text-[12.5px] text-[#b9addb] m-0">
                  Check the GST rate and invoice format with your accountant.
                </p>
              </section>
            )}

            {/* 4. NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(14px,12.3px_+_0.39vw,18px)] pb-[20px] flex flex-col gap-[16px]">
                <div>
                  <h2 className="font-lato font-black text-[clamp(18px,17.16px_+_0.2vw,20px)] leading-[24px] text-[#f7d2a0] m-0">
                    Notifications
                  </h2>
                  <p className="text-[13.5px] text-[#b9addb] mt-[4px] mb-0">
                    Choose what you hear about, and where.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[460px]">
                    {/* Table Header */}
                    <div className="grid grid-cols-[minmax(180px,1fr)_90px_90px_90px] items-center pb-[10px] border-b border-white/10 text-[12px] font-bold tracking-[1.2px] text-[#b9addb] uppercase">
                      <span>ALERT ME ABOUT</span>
                      <span className="text-center">WHATSAPP</span>
                      <span className="text-center">EMAIL</span>
                      <span className="text-center">IN ADMIN</span>
                    </div>

                    {/* Rows */}
                    {settings.notifications.rows.map((row) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-[minmax(180px,1fr)_90px_90px_90px] items-center py-[12px] border-b border-white/[0.08] text-[14.5px] text-[#f3eefb]"
                      >
                        <span>{row.label}</span>
                        {(['whatsapp', 'email', 'inAdmin'] as const).map((channel) => {
                          const checked = row[channel];
                          return (
                            <div key={channel} className="flex justify-center">
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                aria-label={`${row.label} via ${channel}`}
                                onClick={() => toggleMatrixCell(row.id, channel)}
                                className={`w-[20px] h-[20px] rounded-[4px] flex items-center justify-center border-0 cursor-pointer transition-colors ${
                                  checked
                                    ? 'bg-[#fdd9a3] text-[#3a2468]'
                                    : 'bg-white text-transparent'
                                }`}
                              >
                                <Check className="w-[14px] h-[14px] stroke-[3]" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quiet hours toggle */}
                <div className="flex items-center justify-between gap-[14px] pt-[6px]">
                  <div>
                    <span className="block text-[15px] font-bold text-[#f3eefb]">
                      Quiet hours, 10 PM to 7 AM
                    </span>
                    <span className="block text-[13px] text-[#b9addb] mt-[2px]">
                      WhatsApp alerts wait until morning, except consultation requests for the same
                      day
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.notifications.quietHours}
                    onClick={() =>
                      persist(
                        {
                          ...settings,
                          notifications: {
                            ...settings.notifications,
                            quietHours: !settings.notifications.quietHours,
                          },
                        },
                        'Quiet hours preference updated.'
                      )
                    }
                    className={`w-[48px] h-[26px] rounded-[13px] p-[3px] border-0 cursor-pointer transition-colors shrink-0 flex items-center ${
                      settings.notifications.quietHours
                        ? 'bg-[#fdd9a3] justify-end'
                        : 'bg-white/20 justify-start'
                    }`}
                  >
                    <span className="w-[20px] h-[20px] rounded-full bg-[#3a2468] block" />
                  </button>
                </div>
              </section>
            )}

            {/* 5. CONNECTIONS */}
            {activeTab === 'connections' && (
              <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(14px,12.3px_+_0.39vw,18px)] pb-[20px] flex flex-col gap-[16px]">
                <div>
                  <h2 className="font-lato font-black text-[clamp(18px,17.16px_+_0.2vw,20px)] leading-[24px] text-[#f7d2a0] m-0">
                    Connections
                  </h2>
                  <p className="text-[13.5px] text-[#b9addb] mt-[4px] mb-0">
                    Apps the academy uses behind the scenes.
                  </p>
                </div>

                <div className="flex flex-col gap-[12px]">
                  {/* WhatsApp Business */}
                  <div className="bg-white/[0.04] border border-white/10 rounded-[12px] py-[14px] px-[16px] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-[14px] min-w-[220px] flex-1">
                      <span className="w-[42px] h-[42px] rounded-[10px] bg-[#25D366] text-white font-black text-[18px] flex items-center justify-center shrink-0">
                        W
                      </span>
                      <div>
                        <p className="text-[15px] font-bold text-[#f3eefb] m-0">
                          WhatsApp Business
                        </p>
                        <p className="text-[13px] text-[#b9addb] mt-[2px] mb-0">
                          Sends reminders, confirmations and announcements from +91 98765 43210
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-[10px] shrink-0">
                      <span className="bg-[#3fd07a]/[0.16] text-[#3fd07a] rounded-full py-[3px] px-[10px] text-[12.5px]">
                        Connected
                      </span>
                      <button
                        type="button"
                        onClick={() => setToastMsg('WhatsApp Business Cloud API is active.')}
                        className="h-[34px] px-[14px] rounded-full border border-white/25 hover:border-[#fdd9a3] bg-transparent text-[#f3eefb] text-[13px] cursor-pointer transition-colors"
                      >
                        Manage
                      </button>
                    </div>
                  </div>

                  {/* Google Meet */}
                  <div className="bg-white/[0.04] border border-white/10 rounded-[12px] py-[14px] px-[16px] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-[14px] min-w-[220px] flex-1">
                      <span className="w-[42px] h-[42px] rounded-[10px] bg-[#1a73e8] text-white font-black text-[18px] flex items-center justify-center shrink-0">
                        G
                      </span>
                      <div>
                        <p className="text-[15px] font-bold text-[#f3eefb] m-0">Google Meet</p>
                        <p className="text-[13px] text-[#b9addb] mt-[2px] mb-0">
                          Creates links for consultations and live classes ·{' '}
                          {settings.profile.loginEmail}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-[10px] shrink-0">
                      <span className="bg-[#3fd07a]/[0.16] text-[#3fd07a] rounded-full py-[3px] px-[10px] text-[12.5px]">
                        Connected
                      </span>
                      <button
                        type="button"
                        onClick={() => setToastMsg('Google Meet integration is connected.')}
                        className="h-[34px] px-[14px] rounded-full border border-white/25 hover:border-[#fdd9a3] bg-transparent text-[#f3eefb] text-[13px] cursor-pointer transition-colors"
                      >
                        Manage
                      </button>
                    </div>
                  </div>

                  {/* Zoom */}
                  <div className="bg-white/[0.04] border border-white/10 rounded-[12px] py-[14px] px-[16px] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-[14px] min-w-[220px] flex-1">
                      <span className="w-[42px] h-[42px] rounded-[10px] bg-[#2D8CFF] text-white font-black text-[18px] flex items-center justify-center shrink-0">
                        Z
                      </span>
                      <div>
                        <p className="text-[15px] font-bold text-[#f3eefb] m-0">Zoom</p>
                        <p className="text-[13px] text-[#b9addb] mt-[2px] mb-0">
                          Optional. Use it instead of Google Meet for some classes
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-[10px] shrink-0">
                      <span
                        className={`rounded-full py-[3px] px-[10px] text-[12.5px] ${
                          settings.connections.zoomConnected
                            ? 'bg-[#3fd07a]/[0.16] text-[#3fd07a]'
                            : 'bg-white/10 text-[#b9addb]'
                        }`}
                      >
                        {settings.connections.zoomConnected ? 'Connected' : 'Not connected'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          persist(
                            {
                              ...settings,
                              connections: {
                                ...settings.connections,
                                zoomConnected: !settings.connections.zoomConnected,
                              },
                            },
                            settings.connections.zoomConnected
                              ? 'Zoom disconnected.'
                              : 'Zoom connected.'
                          )
                        }
                        className="h-[34px] px-[14px] rounded-full border border-white/25 hover:border-[#fdd9a3] bg-transparent text-[#f3eefb] text-[13px] cursor-pointer transition-colors"
                      >
                        {settings.connections.zoomConnected ? 'Disconnect' : 'Connect'}
                      </button>
                    </div>
                  </div>

                  {/* WordPress blog */}
                  <div className="bg-white/[0.04] border border-white/10 rounded-[12px] py-[14px] px-[16px] flex flex-col gap-[12px]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-[14px] min-w-[220px] flex-1">
                        <span className="w-[42px] h-[42px] rounded-[10px] bg-[#21759b] text-white font-black text-[18px] flex items-center justify-center shrink-0">
                          W
                        </span>
                        <div>
                          <p className="text-[15px] font-bold text-[#f3eefb] m-0">
                            WordPress blog
                          </p>
                          <p className="text-[13px] text-[#b9addb] mt-[2px] mb-0">
                            The homepage shows your latest 3 posts. The sidebar’s Blogs link opens
                            your WordPress dashboard.
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full py-[3px] px-[10px] text-[12.5px] shrink-0 ${
                          settings.connections.wordpressConnected
                            ? 'bg-[#3fd07a]/[0.16] text-[#3fd07a]'
                            : 'bg-white/10 text-[#b9addb]'
                        }`}
                      >
                        {settings.connections.wordpressConnected ? 'Connected' : 'Not connected'}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[13.5px] text-[#f3eefb] mb-1">Site address</span>
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-[10px]">
                        <input
                          type="url"
                          value={settings.connections.wordpressUrl}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              connections: { ...prev.connections, wordpressUrl: e.target.value },
                            }))
                          }
                          className="flex-1 min-w-[200px] h-[44px] px-[14px] rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[#f3eefb] text-[14.5px] focus:outline-none focus:border-[#fdd9a3]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            persist(
                              {
                                ...settings,
                                connections: {
                                  ...settings.connections,
                                  wordpressConnected: true,
                                },
                              },
                              `Tested connection to ${settings.connections.wordpressUrl}`
                            )
                          }
                          className="h-[44px] px-[18px] rounded-full bg-[#fdd9a3] hover:bg-[#ffe4bc] text-[#3a2468] font-bold text-[14px] border-0 cursor-pointer transition-colors shrink-0"
                        >
                          Test connection
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 6. SECURITY */}
            {activeTab === 'security' && (
              <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-[clamp(14px,12.3px_+_0.39vw,18px)] pb-[20px] flex flex-col gap-[16px]">
                <h2 className="font-lato font-black text-[clamp(18px,17.16px_+_0.2vw,20px)] leading-[24px] text-[#f7d2a0] m-0">
                  Security
                </h2>

                <p className="text-[14px] font-bold tracking-[1.5px] text-[#b9addb] uppercase m-0">
                  CHANGE PASSWORD
                </p>

                <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-[16px]">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                    <label className="block text-[14.5px] text-[#f3eefb]">
                      Current password
                      <input
                        type="password"
                        value={passwordForm.current}
                        onChange={(e) =>
                          setPasswordForm((prev) => ({ ...prev, current: e.target.value }))
                        }
                        className={inputClass}
                      />
                    </label>
                    <span className="hidden md:block" />
                    <label className="block text-[14.5px] text-[#f3eefb]">
                      New password
                      <input
                        type="password"
                        value={passwordForm.next}
                        onChange={(e) =>
                          setPasswordForm((prev) => ({ ...prev, next: e.target.value }))
                        }
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-[14.5px] text-[#f3eefb]">
                      Confirm new password
                      <input
                        type="password"
                        value={passwordForm.confirm}
                        onChange={(e) =>
                          setPasswordForm((prev) => ({ ...prev, confirm: e.target.value }))
                        }
                        className={inputClass}
                      />
                    </label>
                  </div>

                  {/* Password requirements */}
                  {(() => {
                    const hasMinLen = passwordForm.next.length >= 8;
                    const hasNumber = /\d/.test(passwordForm.next);
                    const bothMatch =
                      Boolean(passwordForm.next) && passwordForm.next === passwordForm.confirm;
                    return (
                      <div className="flex flex-wrap gap-[14px] text-[13px]">
                        <span
                          className={`inline-flex items-center gap-[5px] ${
                            hasMinLen ? 'text-[#3fd07a]' : 'text-[#b9addb]'
                          }`}
                        >
                          <span>{hasMinLen ? '✓' : '○'}</span>
                          <span>At least 8 characters</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-[5px] ${
                            hasNumber ? 'text-[#3fd07a]' : 'text-[#b9addb]'
                          }`}
                        >
                          <span>{hasNumber ? '✓' : '○'}</span>
                          <span>A number</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-[5px] ${
                            bothMatch ? 'text-[#3fd07a]' : 'text-[#b9addb]'
                          }`}
                        >
                          <span>{bothMatch ? '✓' : '○'}</span>
                          <span>Both match</span>
                        </span>
                      </div>
                    );
                  })()}

                  <div>
                    <button
                      type="submit"
                      className="h-[42px] px-[18px] rounded-full border border-[#fdd9a3] bg-transparent hover:bg-[#fdd9a3]/10 text-[#fdd9a3] text-[14.5px] font-normal cursor-pointer transition-colors"
                    >
                      Update password
                    </button>
                  </div>
                </form>

                <div className="h-[1px] bg-white/10 w-full" />

                {/* Two-step sign-in */}
                <div className="flex items-center justify-between gap-[14px] py-[6px]">
                  <div>
                    <span className="block text-[15px] font-bold text-[#f3eefb]">
                      Two-step sign-in
                    </span>
                    <span className="block text-[13px] text-[#b9addb] mt-[2px]">
                      A 6-digit code on WhatsApp after your password. Strongly recommended
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.security.twoFactorEnabled}
                    onClick={() =>
                      persist(
                        {
                          ...settings,
                          security: { twoFactorEnabled: !settings.security.twoFactorEnabled },
                        },
                        'Two-step sign-in preference updated.'
                      )
                    }
                    className={`w-[48px] h-[26px] rounded-[13px] p-[3px] border-0 cursor-pointer transition-colors shrink-0 flex items-center ${
                      settings.security.twoFactorEnabled
                        ? 'bg-[#fdd9a3] justify-end'
                        : 'bg-white/20 justify-start'
                    }`}
                  >
                    <span className="w-[20px] h-[20px] rounded-full bg-[#3a2468] block" />
                  </button>
                </div>

                <div className="h-[1px] bg-white/10 w-full" />

                <p className="text-[14px] font-bold tracking-[1.5px] text-[#b9addb] uppercase m-0">
                  SIGNED IN ON
                </p>

                <div className="flex flex-col gap-[10px]">
                  {devices.map((dev) => (
                    <div
                      key={dev.id}
                      className="bg-white/[0.04] border border-white/10 rounded-[12px] py-[12px] px-[14px] flex flex-wrap items-center gap-[12px]"
                    >
                      <span className="text-[#fdd9a3] flex items-center justify-center shrink-0">
                        {dev.icon === 'laptop' && <Laptop className="w-[20px] h-[20px]" />}
                        {dev.icon === 'phone' && <Smartphone className="w-[20px] h-[20px]" />}
                        {dev.icon === 'monitor' && <Monitor className="w-[20px] h-[20px]" />}
                      </span>

                      <div className="flex-1 min-w-[180px]">
                        <p className="text-[15px] font-bold text-[#f3eefb] m-0 leading-[18.4px]">
                          {dev.name}
                        </p>
                        <p className="text-[13px] text-[#b9addb] mt-[2px] mb-0 leading-[15.2px]">
                          {dev.meta}
                        </p>
                      </div>

                      {dev.isCurrent ? (
                        <span className="bg-[#3fd07a]/[0.16] text-[#3fd07a] rounded-full py-[3px] px-[10px] text-[12.5px] leading-[14.4px] shrink-0">
                          This device
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setDevices((prev) => prev.filter((d) => d.id !== dev.id));
                            setToastMsg(`Signed out from ${dev.name}.`);
                          }}
                          className="h-[34px] px-[14px] rounded-full border border-[#ff8a8a]/60 bg-transparent hover:bg-[#ff8a8a]/10 text-[#ff8a8a] text-[13.5px] cursor-pointer transition-colors shrink-0"
                        >
                          Sign out
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
