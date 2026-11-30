import React, { useState } from 'react';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { useSidebar } from '../context/SidebarContext';
import { AdminService } from '../services/admin.service';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Plus,
  Bell,
  LogOut,
  ChevronDown,
  BookOpen,
  Calendar,
  Sparkles,
  Tag,
} from 'lucide-react';

interface AdminHeaderProps {
  title?: string;
  breadcrumb?: React.ReactNode;
  breadcrumbLink?: string;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  title = 'Overview',
  breadcrumb,
  breadcrumbLink = '/students',
}) => {
  const { user } = useAdminAuth();
  const { toggleMobile } = useSidebar();
  const navigate = useNavigate();

  const [createOpen, setCreateOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = () => {
    AdminService.logout();
    navigate('/login');
  };

  const todayFormatted = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  return (
    <header className="bg-white/[0.035] backdrop-blur-md border border-white/[0.18] rounded-[clamp(1.25rem,1rem_+_0.8vw,1.9375rem)] px-[clamp(0.75rem,0.5rem_+_0.8vw,1.375rem)] py-[clamp(0.4rem,0.3rem_+_0.3vw,0.55rem)] flex items-center justify-between gap-2 sm:gap-3.5 sticky top-2 sm:top-2.5 lg:top-3 z-30 shadow-[0_4px_24px_rgba(0,0,0,0.2)] min-w-0 w-full">
      {/* Left: Mobile Hamburger Toggle + Title & Date */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
        {/* Hamburger Menu Toggle on Mobile/Tablet */}
        <button
          type="button"
          onClick={toggleMobile}
          className="lg:hidden p-1.5 sm:p-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#fdd9a3] transition-colors cursor-pointer shrink-0"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-baseline gap-2 sm:gap-2.5 min-w-0">
          {breadcrumb ? (
            <div className="flex items-center gap-1.5 font-serif text-[clamp(1.05rem,0.92rem_+_0.4vw,1.35rem)] min-w-0">
              <button
                type="button"
                onClick={() => navigate(breadcrumbLink)}
                className="text-[#b9addb] hover:text-[#fdd9a3] cursor-pointer transition-colors shrink-0"
              >
                {title}
              </button>
              <span className="text-white/30 text-xs shrink-0">/</span>
              <h1 className="text-[#f7d2a0] font-normal tracking-wide truncate max-w-[160px] xs:max-w-[220px] sm:max-w-[320px] md:max-w-none">
                {breadcrumb}
              </h1>
            </div>
          ) : (
            <>
              <h1 className="font-serif text-[clamp(1.15rem,1rem_+_0.5vw,1.5rem)] text-[#f3eefb] font-normal tracking-wide shrink-0">
                {title}
              </h1>
              <span className="text-[clamp(0.72rem,0.68rem_+_0.2vw,0.844rem)] text-[#b9addb] hidden sm:inline truncate max-w-[140px] md:max-w-none">
                {todayFormatted}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Center Search Bar (Flexible, never overflows) */}
      <div className="flex-1 min-w-0 max-w-[380px] lg:max-w-[420px] mx-1 sm:mx-2 hidden md:block">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-[#b9addb] absolute left-3.5 top-1/2 -translate-y-1/2 shrink-0 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search students, courses, payments…"
            className="w-full h-9 sm:h-10 pl-9 sm:pl-10 pr-12 lg:pr-18 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] sm:text-[13.5px] text-[#f3eefb] placeholder-[#b9addb]/60 focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/40 transition-all truncate"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none hidden lg:block">
            <kbd className="px-1.5 py-0.5 text-[10.5px] font-mono bg-white/10 rounded border border-white/15 text-[#b9addb]">
              Ctrl K
            </kbd>
          </div>
        </div>
      </div>

      {/* Right Actions (Consistently sized, zero overflow) */}
      <div className="flex items-center gap-[clamp(0.35rem,0.25rem_+_0.3vw,0.75rem)] shrink-0">
        {/* "+ Create" Dropdown Button */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setCreateOpen(!createOpen)}
            className="h-[clamp(2rem,1.85rem_+_0.4vw,2.375rem)] px-[clamp(0.65rem,0.5rem_+_0.4vw,1rem)] rounded-full bg-[#fdd9a3] hover:bg-[#ffd8a2] active:scale-[0.98] text-[#3a2468] font-bold text-[clamp(0.75rem,0.7rem_+_0.2vw,0.844rem)] flex items-center gap-1 sm:gap-1.5 shadow-[0_2px_12px_rgba(253,217,163,0.35)] transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 sm:w-4 h-3.5 sm:h-4 stroke-[2.5]" />
            <span className="hidden xs:inline sm:inline">Create</span>
            <ChevronDown className="w-3 sm:w-3.5 h-3 sm:h-3.5 opacity-70 ml-0.5" />
          </button>

          {createOpen && (
            <div
              className="absolute right-0 mt-2 w-52 bg-[#221448] border border-[#fdd9a3]/25 rounded-2xl shadow-2xl p-1.5 z-50 text-[13px] animate-in fade-in slide-in-from-top-2"
              onMouseLeave={() => setCreateOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setCreateOpen(false);
                  navigate('/courses');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#f3eefb] hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#fdd9a3]" />
                <span>New course</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreateOpen(false);
                  navigate('/consultations');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#f3eefb] hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#fdd9a3]" />
                <span>Consultation slot</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreateOpen(false);
                  navigate('/announcements');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#f3eefb] hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#fdd9a3]" />
                <span>Announcement</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreateOpen(false);
                  navigate('/coupons');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#f3eefb] hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                <Tag className="w-4 h-4 text-[#fdd9a3]" />
                <span>Discount coupon</span>
              </button>
            </div>
          )}
        </div>

        {/* Notifications Icon Button */}
        <button
          type="button"
          title="10 unread notifications"
          className="relative w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.15] flex items-center justify-center text-[#f3eefb] transition-colors cursor-pointer shrink-0"
        >
          <Bell className="w-4 h-4 text-[#fdd9a3]" />
          <span className="absolute -top-1 -right-1 min-w-[16px] sm:min-w-[17px] h-[16px] sm:h-[17px] px-1 rounded-full bg-[#ff5a5a] text-white text-[9px] sm:text-[9.5px] font-bold flex items-center justify-center border border-[#1a1338]">
            10
          </span>
        </button>

        {/* Profile Avatar & Dropdown */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-1.5 sm:gap-2 p-0.5 sm:p-1 rounded-full hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
          >
            <div className="relative w-7 h-7 sm:w-8 sm:h-8 lg:w-9 lg:h-9 rounded-full bg-gradient-to-tr from-[#fdd9a3] to-[#c99e64] flex items-center justify-center font-bold text-[11px] sm:text-xs text-[#3a2468] shadow-md border border-[#fdd9a3]/40 shrink-0">
              {user?.fullName ? user.fullName.split(' ').map((n) => n[0]).join('') : 'TS'}
              <span className="absolute bottom-0 right-0 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-[#3fd07a] rounded-full border-2 border-[#1a1338]" />
            </div>
            <div className="text-left hidden xl:block pr-1">
              <p className="text-[13px] font-semibold text-[#f3eefb] leading-tight truncate max-w-[110px]">
                {user?.fullName || 'Teejaswinni'}
              </p>
              <p className="text-[10px] text-[#fdd9a3]/70 font-mono leading-tight">Admin</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#b9addb] hidden xl:block shrink-0" />
          </button>

          {profileOpen && (
            <div
              className="absolute right-0 mt-2 w-52 bg-[#221448] border border-[#fdd9a3]/25 rounded-2xl shadow-2xl p-2 z-50 text-[13px] animate-in fade-in slide-in-from-top-2"
              onMouseLeave={() => setProfileOpen(false)}
            >
              <div className="px-3 py-2 border-b border-white/10 mb-1">
                <p className="font-semibold text-white truncate">{user?.fullName || 'Teejaswinni'}</p>
                <p className="text-[11px] text-[#b9addb] truncate">{user?.email || 'admin@divineinfinity.com'}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-300 hover:bg-red-500/15 text-left transition-colors cursor-pointer font-medium"
              >
                <LogOut className="w-4 h-4 text-red-400" />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
