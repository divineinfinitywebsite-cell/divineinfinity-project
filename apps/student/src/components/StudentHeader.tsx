import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface StudentHeaderProps {
  title?: string;
  onToggleMobileMenu?: () => void;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
}

export const StudentHeader: React.FC<StudentHeaderProps> = ({
  title = 'Dashboard',
  onToggleMobileMenu,
  searchValue = '',
  onSearchChange,
}) => {
  const { user } = useAuth();
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatarUrl]);

  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'PS';

  return (
    <header
      className="bg-white border border-[#efe4d2] rounded-[clamp(18px,13px_+_1.18vw,30px)] shadow-[0_6px_24px_rgba(90,60,120,0.05)] pl-[clamp(12px,7.8px_+_0.98vw,22px)] pr-[clamp(8px,7.5px_+_0.1vw,10px)] py-[clamp(6px,5.1px_+_0.2vw,8px)] flex flex-wrap items-center justify-between gap-x-[clamp(8px,5.5px_+_0.59vw,14px)] gap-y-[8px] w-full"
      style={{ fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif' }}
    >
      {/* Left: Mobile menu toggle + Heading */}
      <div className="order-1 flex items-center gap-[clamp(6px,4.5px_+_0.4vw,10px)] min-w-0">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="p-1.5 rounded-lg border border-[#efe4d2] text-[#3a2468] hover:bg-[#faf5ec] lg:hidden cursor-pointer shrink-0"
          aria-label="Toggle navigation"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <h1 className="font-lato font-normal text-[clamp(15px,14.2px_+_0.2vw,17px)] leading-[20.8px] text-[#3d2352] m-0 truncate">
          {title}
        </h1>
      </div>

      {/* Search Bar (wraps to row 2 on <640px, inline before icons on >=640px) */}
      <label className="order-3 sm:order-2 w-full sm:w-[clamp(175px,110px_+_10vw,256px)] sm:ml-auto flex items-center gap-2 h-[clamp(34px,33.1px_+_0.2vw,36px)] px-3 rounded-full bg-[#faf5ec] border border-[#efe4d2]/60 focus-within:border-[#f2b25c] focus-within:ring-2 focus-within:ring-[#f2b25c]/20 transition-colors cursor-text">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#8a7e96"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0"
        >
          <circle cx="11" cy="11" r="6" />
          <path d="m20 20-4.5-4.5" />
        </svg>
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder="Search lessons, courses…"
          className="w-full bg-transparent text-xs text-[#3d2352] placeholder-[#8a7e96] outline-none"
        />
      </label>

      {/* Right Icons: Favorites + Cart + Bell + Avatar */}
      <div className="order-2 sm:order-3 flex items-center gap-[clamp(4px,1.5px_+_0.59vw,10px)] shrink-0">
        {/* Favorites Heart Icon */}
        <button
          type="button"
          onClick={() => alert('No favorites saved yet')}
          className="w-[clamp(32px,30.3px_+_0.4vw,36px)] h-[clamp(32px,30.3px_+_0.4vw,36px)] rounded-full bg-white border border-[#efe4d2] text-[#3d2352] hover:bg-[#faf5ec] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title="Favorites"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 19s-7-4.4-7-9.5A4 4 0 0 1 12 7a4 4 0 0 1 7 2.5C19 14.6 12 19 12 19z" />
          </svg>
        </button>

        {/* Cart / Shopping Bag Icon */}
        <button
          type="button"
          onClick={() => alert('Your cart is empty')}
          className="w-[clamp(32px,30.3px_+_0.4vw,36px)] h-[clamp(32px,30.3px_+_0.4vw,36px)] rounded-full bg-white border border-[#efe4d2] text-[#3d2352] hover:bg-[#faf5ec] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title="Cart"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 5h2l2 10h10l2-7H7" />
            <circle cx="9.5" cy="19" r="1" />
            <circle cx="17.5" cy="19" r="1" />
          </svg>
        </button>

        {/* Notification Bell with Badge "2" */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => alert('Announcement: Welcome to the academy!')}
            className="w-[clamp(32px,30.3px_+_0.4vw,36px)] h-[clamp(32px,30.3px_+_0.4vw,36px)] rounded-full bg-white border border-[#efe4d2] text-[#3d2352] hover:bg-[#faf5ec] flex items-center justify-center transition-colors cursor-pointer"
            title="Notifications"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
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
          </button>
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#e5484d] text-white text-[10px] font-bold flex items-center justify-center leading-none shadow-xs">
            2
          </span>
        </div>

        {/* Profile Avatar Pill: Gold-ringed circle with uploaded/Google photo or student initials */}
        <div className="shrink-0 pl-0.5">
          <Link
            to="/profile"
            title="Profile & settings"
            aria-label="Go to Profile & settings"
            className="w-[clamp(36px,31.8px_+_0.98vw,46px)] h-[clamp(36px,31.8px_+_0.98vw,46px)] rounded-full border border-[#d9952f] hover:ring-2 hover:ring-[#d9952f]/35 p-[2px] inline-flex items-center justify-center select-none overflow-hidden cursor-pointer transition-shadow"
          >
            {user?.avatarUrl && !avatarError ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName || 'Student'}
                onError={() => setAvatarError(true)}
                className="w-full h-full rounded-full object-cover block"
              />
            ) : (
              <span className="w-full h-full rounded-full bg-[#c9b4f0] text-[#3a2468] font-black text-[clamp(12px,10.7px_+_0.3vw,15px)] flex items-center justify-center">
                {initials}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
};
