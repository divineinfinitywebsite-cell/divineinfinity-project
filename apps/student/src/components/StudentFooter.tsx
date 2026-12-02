import React from 'react';

export const StudentFooter: React.FC = () => {
  return (
    <footer
      className="w-full text-white px-[clamp(16px,5px_+_3vw,48px)] pt-[clamp(18px,15px_+_0.8vw,26px)] pb-[clamp(14px,13px_+_0.2vw,16px)] select-none shrink-0"
      style={{
        backgroundImage: 'linear-gradient(rgb(108, 81, 144), rgb(122, 93, 156))',
        fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif',
      }}
    >
      {/* Top Row: Brand Logo + Social Links */}
      <div className="flex flex-wrap items-center justify-between gap-[clamp(12px,10.3px_+_0.4vw,16px)] pb-[clamp(12px,10.3px_+_0.4vw,16px)] border-b border-white/35">
        {/* Brand Emblem (Logo 2) & Title */}
        <div className="flex items-center gap-[clamp(10px,8.3px_+_0.4vw,14px)] min-w-0">
          <span className="w-[clamp(40px,35px_+_1.18vw,52px)] h-[clamp(40px,35px_+_1.18vw,52px)] rounded-full overflow-hidden bg-white/15 flex items-center justify-center shrink-0">
            <img
              src="/images/logo2.webp"
              alt="Diviine Infinity Numerology"
              className="w-full h-full object-cover block"
            />
          </span>

          <span className="font-gilda text-[clamp(15px,12.9px_+_0.49vw,20px)] leading-[1.2] tracking-[clamp(0.5px,0.3px_+_0.05vw,1px)] text-white">
            DIVIINE INFINITY NUMEROLOGY
          </span>
        </div>

        {/* Social Links */}
        <div className="flex items-center gap-[clamp(10px,8.3px_+_0.4vw,14px)]">
          <span className="text-[clamp(14.5px,13.45px_+_0.25vw,17px)] leading-[20.8px] text-white">
            Follow Us
          </span>
          <span className="block w-[1px] h-[clamp(22px,18.6px_+_0.79vw,30px)] bg-white/60" aria-hidden="true" />
          <div className="flex items-center gap-[8px]">
            {/* Instagram */}
            <a
              href="#"
              aria-label="Instagram"
              onClick={(e) => e.preventDefault()}
              className="w-[32px] h-[32px] rounded-full border border-white flex items-center justify-center text-white hover:bg-white/15 transition-colors"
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
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
              </svg>
            </a>

            {/* YouTube */}
            <a
              href="#"
              aria-label="YouTube"
              onClick={(e) => e.preventDefault()}
              className="w-[32px] h-[32px] rounded-full border border-white flex items-center justify-center text-white hover:bg-white/15 transition-colors"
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
              >
                <rect x="2" y="5" width="20" height="14" rx="4" />
                <path d="M10 9l5 3-5 3z" />
              </svg>
            </a>

            {/* Facebook */}
            <a
              href="#"
              aria-label="Facebook"
              onClick={(e) => e.preventDefault()}
              className="w-[32px] h-[32px] rounded-full border border-white flex items-center justify-center text-white hover:bg-white/15 transition-colors"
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
              >
                <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8z" />
              </svg>
            </a>

            {/* WhatsApp */}
            <a
              href="#"
              aria-label="WhatsApp"
              onClick={(e) => e.preventDefault()}
              className="w-[32px] h-[32px] rounded-full border border-white flex items-center justify-center text-white hover:bg-white/15 transition-colors"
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
              >
                <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8 18.4z" />
                <path d="M9 9.5c.3 2 2.3 4.2 4.5 4.8l1.2-1.2 1.8.8-.4 1.6c-3.6.2-7.2-3.4-7-7l1.6-.4.8 1.8z" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Legal Row */}
      <div className="flex flex-wrap items-center justify-between gap-[10px] pt-[12px] text-[clamp(11.5px,11.1px_+_0.1vw,12.5px)] leading-[14.4px] text-white">
        <span>© Diviine Infinity Numerology 2026</span>
        <span>The planets planned it. Cojective made it</span>
        <span>
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className="text-white no-underline hover:underline"
          >
            Terms &amp; Conditions
          </a>
          {'   |   '}
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className="text-white no-underline hover:underline"
          >
            Privacy Policy
          </a>
        </span>
      </div>
    </footer>
  );
};
