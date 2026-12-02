import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AuthService } from '../services/auth.service';
import { HelpSupportModal } from './HelpSupportModal';

interface StudentSidebarProps {
  isMobileOpen?: boolean;
  onToggleMobile?: () => void;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({
  isMobileOpen = false,
  onToggleMobile,
}) => {
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);

  const handleLogout = () => {
    AuthService.logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-xs"
          onClick={onToggleMobile}
        />
      )}

      {/* Sticky / Collapsible Sidebar Navigation */}
      <nav
        className={`bg-white border border-[#efe4d2] rounded-[26px] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col shrink-0 transition-all duration-300 z-50 ${
          isCollapsed ? 'w-[72px] p-2.5' : 'w-[240px] p-3.5'
        } ${
          isMobileOpen
            ? 'fixed top-4 left-4 bottom-4 z-50 flex shadow-2xl overflow-y-auto'
            : 'hidden lg:flex sticky top-5 self-start max-h-[calc(100vh-40px)] overflow-y-auto overflow-x-hidden'
        }`}
        style={{ fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif' }}
      >
        {/* Brand Header (Logo 2 from top-left reference) */}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate('/dashboard');
          }}
          className="flex items-center gap-[10px] px-1 pt-0.5 pb-3 mb-1 border-b border-[#efe4d2] text-[#7a5aa6] no-underline"
        >
          <img
            src="/images/logo2.webp"
            alt="Diviine Infinity"
            className="w-[44px] h-[44px] rounded-full object-cover shrink-0"
          />

          {!isCollapsed && (
            <span className="font-gilda font-normal text-[17px] leading-[20px] text-[#3d2352]">
              Diviine Infinity
            </span>
          )}
        </a>

        {/* Navigation Sections */}
        <div className="flex-1 py-3.5 space-y-3.5">
          {/* GROUP: LEARN */}
          <div className="space-y-1">
            {!isCollapsed && (
              <p className="px-3 text-[10px] uppercase font-bold tracking-[1.5px] text-[#8a7e96] m-0 mb-1">
                LEARN
              </p>
            )}

            {/* Dashboard - Active Pill */}
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-full text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#7a5aa6] text-white shadow-xs'
                    : 'text-[#3d2352] hover:bg-[#faf5ec]'
                } ${isCollapsed ? 'justify-center px-1' : ''}`
              }
            >
              <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="4" y="4" width="6.5" height="6.5" rx="2" />
                  <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" />
                  <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" />
                  <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" />
                </svg>
              </span>
              {!isCollapsed && <span className="truncate">Dashboard</span>}
            </NavLink>

            {/* My Courses */}
            <NavLink
              to="/my-courses"
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-full text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#7a5aa6] text-white shadow-xs'
                    : 'text-[#3d2352] hover:bg-[#faf5ec]'
                } ${isCollapsed ? 'justify-center px-1' : ''}`
              }
            >
              <span className="w-6 h-6 rounded-full bg-[#f4eff7] text-[#6a4f8f] flex items-center justify-center shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5" />
                  <path d="M12 6.5C14 5 17 4.5 20 5v13c-3-.5-6 0-8 1.5" />
                  <path d="M12 6.5V20" />
                </svg>
              </span>
              {!isCollapsed && <span className="truncate">My courses</span>}
            </NavLink>

            {/* Live Sessions */}
            <NavLink
              to="/live-sessions"
              onClick={() => {
                if (isMobileOpen) onToggleMobile?.();
              }}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-full text-[14.5px] transition-colors ${
                  isActive
                    ? 'bg-[#7a5aa6] text-white font-bold shadow-xs'
                    : 'text-[#3d2352] font-normal hover:bg-[#faf5ec]'
                } ${isCollapsed ? 'justify-center px-1' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isActive ? 'bg-white/[0.18] text-white' : 'bg-[#f4eff7] text-[#6a4f8f]'
                      }`}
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
                      >
                        <rect x="3.5" y="6" width="12.5" height="12" rx="3" />
                        <path d="m16 10 4.5-2.5v9L16 14" />
                      </svg>
                    </span>
                    {!isCollapsed && <span className="truncate">Live sessions</span>}
                  </div>
                  {!isCollapsed && (
                    <span
                      className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11.5px] font-bold flex items-center justify-center shrink-0 ${
                        isActive ? 'bg-white text-[#7a5aa6]' : 'bg-[#e5484d] text-white'
                      }`}
                    >
                      1
                    </span>
                  )}
                </>
              )}
            </NavLink>

            {/* My Questions */}
            <NavLink
              to="/my-questions"
              className={({ isActive }) =>
                `flex items-center justify-between gap-2.5 px-3 py-2 rounded-full text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#7a5aa6] text-white shadow-xs'
                    : 'text-[#3d2352] hover:bg-[#faf5ec]'
                } ${isCollapsed ? 'justify-center px-1' : ''}`
              }
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-full bg-[#f4eff7] text-[#6a4f8f] flex items-center justify-center shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4.5 11a7 7 0 1 1 3 5.7L4.5 18l1-3" />
                    <path d="M9.5 10.5a2.5 2.5 0 0 1 4.5 1.5c0 1.5-2 2-2 3" />
                    <circle cx="12" cy="17" r="0.5" fill="currentColor" />
                  </svg>
                </span>
                {!isCollapsed && <span className="truncate">My questions</span>}
              </div>
              {!isCollapsed && (
                <span className="w-4 h-4 rounded-full bg-[#e5484d] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  1
                </span>
              )}
            </NavLink>
          </div>

          {/* GROUP: GUIDANCE */}
          <div className="space-y-1 pt-2 border-t border-[#efe4d2]/80">
            {!isCollapsed && (
              <p className="px-3 text-[10px] uppercase font-bold tracking-[1.5px] text-[#8a7e96] m-0 mb-1">
                GUIDANCE
              </p>
            )}

            {/* Consultations */}
            <NavLink
              to="/consultations"
              onClick={() => {
                if (isMobileOpen) onToggleMobile?.();
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 px-2.5 py-1.5 rounded-full text-[14.5px] transition-all ${
                  isActive
                    ? 'bg-[#7a5aa6] text-white font-bold shadow-xs'
                    : 'text-[#3d2352] font-normal hover:bg-[#faf5ec]'
                } ${isCollapsed ? 'justify-center px-1' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      isActive ? 'bg-white/[0.18] text-white' : 'bg-[#f4eff7] text-[#6a4f8f]'
                    }`}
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
                    >
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                    </svg>
                  </span>
                  {!isCollapsed && <span className="truncate">Consultations</span>}
                </>
              )}
            </NavLink>
          </div>

          {/* GROUP: ACCOUNT */}
          <div className="space-y-1 pt-2 border-t border-[#efe4d2]/80">
            {!isCollapsed && (
              <p className="px-3 text-[10px] uppercase font-bold tracking-[1.5px] text-[#8a7e96] m-0 mb-1">
                ACCOUNT
              </p>
            )}

            {/* Certificates */}
            <NavLink
              to="/certificates"
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-full text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#7a5aa6] text-white shadow-xs'
                    : 'text-[#3d2352] hover:bg-[#faf5ec]'
                } ${isCollapsed ? 'justify-center px-1' : ''}`
              }
            >
              <span className="w-6 h-6 rounded-full bg-[#f4eff7] text-[#6a4f8f] flex items-center justify-center shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
                  <circle cx="12" cy="10" r="2.5" />
                  <path d="m9.5 16 2.5-1.5 2.5 1.5" />
                </svg>
              </span>
              {!isCollapsed && <span className="truncate">Certificates</span>}
            </NavLink>

            {/* Payments */}
            <NavLink
              to="/payments"
              onClick={() => {
                if (isMobileOpen) onToggleMobile?.();
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 px-2.5 py-1.5 rounded-full text-[14.5px] transition-colors ${
                  isActive
                    ? 'bg-[#7a5aa6] text-white font-bold shadow-xs'
                    : 'text-[#3d2352] font-normal hover:bg-[#faf5ec]'
                } ${isCollapsed ? 'justify-center px-1' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      isActive ? 'bg-white/[0.18] text-white' : 'bg-[#f4eff7] text-[#6a4f8f]'
                    }`}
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
                    >
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="M9 8h6M9 10.5h6M11.5 8v8M9 16h5" />
                    </svg>
                  </span>
                  {!isCollapsed && <span className="truncate">Payments</span>}
                </>
              )}
            </NavLink>

            {/* Profile & settings */}
            <NavLink
              to="/profile"
              onClick={() => {
                if (isMobileOpen) onToggleMobile?.();
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 px-2.5 py-1.5 rounded-full text-[14.5px] transition-colors ${
                  isActive
                    ? 'bg-[#7a5aa6] text-white font-bold shadow-xs'
                    : 'text-[#3d2352] font-normal hover:bg-[#faf5ec]'
                } ${isCollapsed ? 'justify-center px-1' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      isActive ? 'bg-white/[0.18] text-white' : 'bg-[#f4eff7] text-[#6a4f8f]'
                    }`}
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
                    >
                      <circle cx="12" cy="8.5" r="3.5" />
                      <path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" />
                    </svg>
                  </span>
                  {!isCollapsed && <span className="truncate">Profile &amp; settings</span>}
                </>
              )}
            </NavLink>
          </div>
        </div>

        {/* BOTTOM UTILITY SECTION */}
        <div className="pt-2 border-t border-[#efe4d2] space-y-1">
          {/* Browse courses - Gold pill */}
          <a
            href="http://localhost:3000/courses"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 px-3 py-2 rounded-full text-xs font-bold bg-[#fbf0dc] text-[#8a5a1c] hover:bg-[#f6e4c4] transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <circle cx="12" cy="12" r="8.5" />
              <path d="m15.5 8.5-2 5-5 2 2-5 5-2z" />
            </svg>
            {!isCollapsed && <span className="truncate">Browse courses</span>}
          </a>

          {/* Help */}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setHelpModalOpen(true);
            }}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#8a7e96] hover:text-[#3d2352] hover:bg-[#faf5ec] transition-colors"
          >
            <span className="w-5 h-5 flex items-center justify-center shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="8.5" />
                <path d="M9.6 9.5a2.4 2.4 0 0 1 4.8 0c0 1.6-2.4 2.1-2.4 3.5" />
                <path d="M12 17h.01" />
              </svg>
            </span>
            {!isCollapsed && <span className="truncate">Help</span>}
          </a>

          {/* Log out */}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleLogout();
            }}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#8a7e96] hover:text-[#e5484d] hover:bg-red-50 transition-colors"
          >
            <span className="w-5 h-5 flex items-center justify-center shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 4h5v16h-5" />
                <path d="M10 8l-4 4 4 4M6 12h10" />
              </svg>
            </span>
            {!isCollapsed && <span className="truncate">Log out</span>}
          </a>

          {/* Collapse menu */}
          <div
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#8a7e96] hover:text-[#3d2352] hover:bg-[#faf5ec] transition-colors cursor-pointer"
          >
            <span className="w-5 h-5 flex items-center justify-center shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="5" width="16" height="14" rx="3" />
                <path d="M9 5v14" />
              </svg>
            </span>
            {!isCollapsed && <span className="truncate">Collapse menu</span>}
          </div>
        </div>
      </nav>

      <HelpSupportModal isOpen={helpModalOpen} onClose={() => setHelpModalOpen(false)} />
    </>
  );
};
