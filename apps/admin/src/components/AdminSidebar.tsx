import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSidebar } from '../context/SidebarContext';
import {
  IconNavOverview,
  IconNavCourses,
  IconNavStudents,
  IconNavConsultations,
  IconNavLiveClasses,
  IconNavPayments,
  IconNavCoupons,
  IconNavCarts,
  IconNavHoroscopes,
  IconNavQuestions,
  IconNavAnnouncements,
  IconNavBlogs,
  IconNavWebsite,
  IconNavSettings,
} from './AdminIcons';
import {
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

export const AdminSidebar: React.FC = () => {
  const {
    isMobileOpen,
    setIsMobileOpen,
    isCollapsed,
    toggleCollapse,
  } = useSidebar();

  interface NavLinkItem {
    name: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    isExternal?: boolean;
  }

  const manageLinks: NavLinkItem[] = [
    { name: 'Overview', to: '/dashboard', icon: IconNavOverview },
    { name: 'Courses', to: '/courses', icon: IconNavCourses },
    { name: 'Students', to: '/students', icon: IconNavStudents },
    { name: 'Consultations', to: '/consultations', icon: IconNavConsultations, badge: 2 },
    { name: 'Live classes', to: '/live-classes', icon: IconNavLiveClasses },
    { name: 'Payments', to: '/payments', icon: IconNavPayments, badge: 3 },
    { name: 'Coupons', to: '/coupons', icon: IconNavCoupons },
    { name: 'Carts & wishlists', to: '/carts-wishlists', icon: IconNavCarts },
  ];

  const engageLinks: NavLinkItem[] = [
    { name: 'Horoscopes', to: '/horoscopes', icon: IconNavHoroscopes },
    { name: 'Student questions', to: '/student-questions', icon: IconNavQuestions, badge: 7 },
    { name: 'Announcements', to: '/announcements', icon: IconNavAnnouncements },
    {
      name: 'Blogs',
      to: '/blogs',
      icon: IconNavBlogs,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay (<lg only) */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <nav
        className={`bg-[#1d163d]/95 lg:bg-white/[0.035] backdrop-blur-xl lg:backdrop-blur-md border border-white/[0.18] flex flex-col transition-all duration-300 shrink-0
          /* Mobile & Tablet: Fixed Off-Canvas Drawer (z-50) */
          fixed inset-y-0 left-0 z-50 h-full w-[280px] max-w-[85vw] p-4 shadow-2xl
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
          
          /* Desktop (lg+): In-flow Floating Glass Column (z-20) */
          lg:static lg:translate-x-0 lg:sticky lg:top-5 lg:h-[calc(100vh-40px)] lg:z-20 lg:rounded-[clamp(1.25rem,1rem_+_0.8vw,1.75rem)] lg:p-[clamp(0.75rem,0.6rem_+_0.4vw,1rem)] lg:shadow-none
          ${isCollapsed ? 'lg:w-[74px]' : 'lg:w-[clamp(14rem,12rem_+_2.5vw,15.5rem)]'}
        `}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between pb-3 mb-2 px-1 border-b border-white/[0.12]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-[44px] h-[44px] rounded-xl overflow-hidden shrink-0 border border-[#fdd9a3]/40 bg-[#1d1238] shadow-[0_0_12px_rgba(253,217,163,0.2)]">
              <img
                src="/admin-logo.jpg"
                alt="Diviine Infinity"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            {(!isCollapsed || isMobileOpen) && (
              <div className="min-w-0">
                <h2 className="font-serif text-[17px] text-[#f7d2a0] truncate leading-tight font-normal">
                  Diviine Infinity
                </h2>
                <span className="text-[11.5px] font-bold text-[#f3eefb] tracking-wider uppercase">
                  ADMIN
                </span>
              </div>
            )}
          </div>

          {/* Close button on mobile/tablet */}
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden p-1.5 text-[#b9addb] hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Link Sections */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin scrollbar-thumb-white/10">
          {/* MANAGE Section */}
          <div>
            {(!isCollapsed || isMobileOpen) && (
              <p className="text-[12px] font-bold text-[#b9addb] px-3 mb-1.5 uppercase tracking-wider">
                MANAGE
              </p>
            )}
            <div className="space-y-1">
              {manageLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.name}
                    to={link.to}
                    title={link.name}
                    onClick={() => setIsMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-full text-[clamp(0.813rem,0.76rem_+_0.18vw,0.875rem)] transition-all group ${
                        isActive
                          ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-[0_2px_12px_rgba(253,217,163,0.35)]'
                          : 'text-[#f3eefb]/85 hover:text-white hover:bg-white/[0.07]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-[18px] h-[18px] shrink-0 transition-transform group-hover:scale-110 ${
                              isActive ? 'text-[#3a2468]' : 'text-[#fdd9a3]'
                            }`}
                          />
                          {(!isCollapsed || isMobileOpen) && (
                            <span className="truncate">{link.name}</span>
                          )}
                        </div>
                        {(!isCollapsed || isMobileOpen) && link.badge && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-[#ff5a5a] text-white">
                            {link.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>

          {/* ENGAGE Section */}
          <div>
            {(!isCollapsed || isMobileOpen) && (
              <p className="text-[12px] font-bold text-[#b9addb] px-3 mb-1.5 uppercase tracking-wider">
                ENGAGE
              </p>
            )}
            <div className="space-y-1">
              {engageLinks.map((link) => {
                const Icon = link.icon;
                if (link.isExternal) {
                  return (
                    <a
                      key={link.name}
                      href={link.to}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={link.name}
                      onClick={() => setIsMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 rounded-full text-[clamp(0.813rem,0.76rem_+_0.18vw,0.875rem)] text-[#f3eefb]/85 hover:text-white hover:bg-white/[0.07] transition-all group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-[18px] h-[18px] shrink-0 text-[#fdd9a3] group-hover:scale-110 transition-transform" />
                        {(!isCollapsed || isMobileOpen) && (
                          <span className="truncate">{link.name}</span>
                        )}
                      </div>
                      {(!isCollapsed || isMobileOpen) && (
                        <ExternalLink className="w-3.5 h-3.5 text-[#b9addb]/60" />
                      )}
                    </a>
                  );
                }
                return (
                  <NavLink
                    key={link.name}
                    to={link.to}
                    title={link.name}
                    onClick={() => setIsMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-full text-[clamp(0.813rem,0.76rem_+_0.18vw,0.875rem)] transition-all group ${
                        isActive
                          ? 'bg-[#fdd9a3] text-[#3a2468] font-bold shadow-[0_2px_12px_rgba(253,217,163,0.35)]'
                          : 'text-[#f3eefb]/85 hover:text-white hover:bg-white/[0.07]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-[18px] h-[18px] shrink-0 transition-transform group-hover:scale-110 ${
                              isActive ? 'text-[#3a2468]' : 'text-[#fdd9a3]'
                            }`}
                          />
                          {(!isCollapsed || isMobileOpen) && (
                            <span className="truncate">{link.name}</span>
                          )}
                        </div>
                        {(!isCollapsed || isMobileOpen) && link.badge && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-[#ff5a5a] text-white">
                            {link.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Items inside Sidebar */}
        <div className="pt-3 border-t border-white/[0.12] space-y-1">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            title="View website"
            className="flex items-center gap-2.5 px-3 py-2 rounded-full text-[13px] text-[#b9addb] hover:text-[#fdd9a3] hover:bg-white/[0.05] transition-colors"
          >
            <IconNavWebsite className="w-4 h-4 shrink-0 text-[#fdd9a3]" />
            {(!isCollapsed || isMobileOpen) && <span>View website</span>}
          </a>

          <NavLink
            to="/settings"
            title="Settings"
            onClick={() => setIsMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-full text-[13px] transition-colors ${
                isActive
                  ? 'bg-[#fdd9a3] text-[#3a2468] font-bold'
                  : 'text-[#b9addb] hover:text-[#fdd9a3] hover:bg-white/[0.05]'
              }`
            }
          >
            <IconNavSettings className="w-4 h-4 shrink-0 text-[#fdd9a3]" />
            {(!isCollapsed || isMobileOpen) && <span>Settings</span>}
          </NavLink>

          {/* Desktop-only collapse toggle */}
          <button
            type="button"
            onClick={toggleCollapse}
            title={isCollapsed ? 'Expand menu' : 'Collapse menu'}
            className="hidden lg:flex w-full items-center gap-2.5 px-3 py-2 rounded-full text-[12.5px] text-[#b9addb]/70 hover:text-[#fdd9a3] hover:bg-white/[0.05] transition-colors cursor-pointer"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4 shrink-0 mx-auto" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>Collapse menu</span>
              </>
            )}
          </button>
        </div>
      </nav>
    </>
  );
};
