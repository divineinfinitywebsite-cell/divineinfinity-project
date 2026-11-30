import React from 'react';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import { Sparkles, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface PlaceholderSectionProps {
  title: string;
  subtitle: string;
  badge?: string;
}

export const PlaceholderSection: React.FC<PlaceholderSectionProps> = ({
  title,
  subtitle,
  badge = 'Coming Soon',
}) => {
  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.875rem,0.5rem_+_1.2vw,1.75rem)] gap-[clamp(0.875rem,0.6rem_+_0.8vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
      }}
    >
      <AdminSidebar />
      <div className="flex-1 flex flex-col gap-[clamp(0.875rem,0.6rem_+_0.8vw,1.25rem)] min-w-0 max-w-[1281px] w-full">
        <AdminHeader title={title} />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-3xl p-8 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-[#fdd9a3]/10 border border-[#fdd9a3]/30 flex items-center justify-center mx-auto mb-4 text-[#fdd9a3]">
              <Sparkles className="w-8 h-8" />
            </div>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#fdd9a3]/20 border border-[#fdd9a3]/30 text-[#fdd9a3] mb-3">
              {badge}
            </span>
            <h2 className="font-serif text-2xl text-[#f7d2a0] mb-2">{title}</h2>
            <p className="text-sm text-[#b9addb] mb-6">{subtitle}</p>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#fdd9a3] hover:bg-[#ffd8a2] text-[#3a2468] font-bold text-sm shadow-md transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Overview</span>
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
};
