import React from 'react';

const PUBLIC_SITE_URL =
  (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined) || 'http://localhost:3000';

interface StudentAuthShellProps {
  children: React.ReactNode;
  wideCard?: boolean;
  mediumCard?: boolean;
  headline?: string;
}

export const StudentAuthShell: React.FC<StudentAuthShellProps> = ({
  children,
  wideCard = false,
  mediumCard = false,
  headline = 'Your journey of numbers and stars continues here.',
}) => {
  return (
    <div
      className="min-h-screen w-full bg-[#120a26] flex items-center justify-center px-4 pt-16 pb-10 sm:px-8 lg:px-[56px] lg:pt-[64px] lg:pb-[40px] relative overflow-x-hidden font-lato select-none"
      style={{
        backgroundImage:
          "url('/images/stars-bg.svg'), radial-gradient(circle at 20% 25%, rgba(122, 90, 166, 0.28) 0%, transparent 50%), radial-gradient(circle at 80% 75%, rgba(242, 178, 92, 0.14) 0%, transparent 45%)",
        backgroundSize: '600px 600px, 100% 100%, 100% 100%',
        backgroundRepeat: 'repeat, no-repeat, no-repeat',
      }}
    >
      {/* Top-Left "Back to website" Link */}
      <a
        href={PUBLIC_SITE_URL}
        className="absolute top-[22px] left-5 sm:left-[56px] inline-flex items-center gap-[6px] text-[#eadff5] hover:text-white font-lato font-bold text-[14px] no-underline transition-colors z-20"
      >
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
          <path d="M15 6l-6 6 6 6" />
        </svg>
        <span>Back to website</span>
      </a>

      {/* 2-Column Cosmic Layout */}
      <div
        className={`w-full max-w-[1220px] grid grid-cols-1 items-center gap-10 lg:gap-[72px] relative z-10 ${
          wideCard
            ? 'lg:grid-cols-[1fr_600px] xl:grid-cols-[548px_600px]'
            : mediumCard
              ? 'lg:grid-cols-[1fr_470px] xl:grid-cols-[678px_470px]'
              : 'lg:grid-cols-[1fr_424.45px] xl:grid-cols-[723.55px_424.45px]'
        }`}
      >
        {/* LEFT COLUMN: Homepage Logo 1 + Om Mantra + Headline + Trust Pills */}
        <section className="max-w-[500px] w-full flex flex-col gap-[22px] text-white mx-auto lg:mx-0">
          <div className="shrink-0">
            <img
              src="/images/logo1.png"
              alt="Diviine Infinity"
              className="w-[150px] sm:w-[190px] lg:w-[210px] h-auto object-contain"
            />
          </div>

          <div className="flex items-center gap-[10px] text-[#f6c27a]">
            <img
              src="/images/om.svg"
              alt=""
              aria-hidden="true"
              className="w-[24px] sm:w-[28px] h-auto shrink-0"
            />
            <span className="font-mirza font-bold uppercase text-[16px] sm:text-[18px] tracking-[3px] leading-none pt-1">
              SARVE JANA SUKHINO BHAVANTU
            </span>
          </div>

          <h2 className="font-gilda font-normal text-[30px] sm:text-[38px] leading-[1.2] text-[#f6d9a8] m-0">
            {headline}
          </h2>

          <ul className="flex flex-wrap gap-[10px] list-none p-0 m-0">
            <li className="bg-white/[0.08] border border-[#f6c27a]/35 rounded-full px-[14px] py-[8px] text-[14px] text-[#f3ecfa] inline-flex items-center gap-[8px]">
              <strong className="text-[#f6c27a] font-bold">300+</strong>
              <span>students guided</span>
            </li>
            <li className="bg-white/[0.08] border border-[#f6c27a]/35 rounded-full px-[14px] py-[8px] text-[14px] text-[#f3ecfa] inline-flex items-center gap-[8px]">
              <strong className="text-[#f6c27a] font-bold">500+</strong>
              <span>consultations</span>
            </li>
            <li className="bg-white/[0.08] border border-[#f6c27a]/35 rounded-full px-[14px] py-[8px] text-[14px] text-[#f3ecfa] inline-flex items-center gap-[8px]">
              <strong className="text-[#f6c27a] font-bold">Top 30</strong>
              <span>Numerologist 2025</span>
            </li>
          </ul>
        </section>

        {/* RIGHT COLUMN: Warm Cream Card (#FFFAF1) */}
        <main
          className={`w-full bg-[#fffaf1] text-[#3d2352] rounded-[26px] px-6 py-7 sm:px-[38px] sm:pt-[34px] sm:pb-[30px] shadow-[0_30px_80px_rgba(10,4,30,0.55)] mx-auto ${
            wideCard
              ? 'max-w-[600px] lg:w-[600px]'
              : mediumCard
                ? 'max-w-[470px] lg:w-[470px]'
                : 'max-w-[470px] lg:w-[424.45px]'
          }`}
        >
          {/* Mobile Sacred Emblem */}
          <span className="lg:hidden w-[56px] h-[56px] rounded-full bg-[#5a3c7c] flex items-center justify-center mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 200 200" role="img">
              <polygon points="100,8 192,170 8,170" fill="none" stroke="#f6c27a" strokeWidth="6" strokeLinejoin="round" />
              <circle cx="78" cy="112" r="24" fill="none" stroke="#f6c27a" strokeWidth="3" />
              <circle cx="122" cy="112" r="24" fill="none" stroke="#f6c27a" strokeWidth="3" />
              <circle cx="100" cy="92" r="24" fill="none" stroke="#f6c27a" strokeWidth="3" />
              <circle cx="100" cy="132" r="24" fill="none" stroke="#f6c27a" strokeWidth="3" />
              <path
                d="M58 112c0-14 18-22 30-12l24 24c12 10 30 2 30-12s-18-22-30-12l-24 24c-12 10-30 2-30-12z"
                fill="none"
                stroke="#f6c27a"
                strokeWidth="4.5"
              />
              <circle cx="100" cy="64" r="4" fill="#f6c27a" />
            </svg>
          </span>

          {children}
        </main>
      </div>
    </div>
  );
};
