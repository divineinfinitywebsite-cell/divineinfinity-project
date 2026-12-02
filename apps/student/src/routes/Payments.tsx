import React, { useEffect, useRef, useState } from 'react';
import { StudentSidebar } from '../components/StudentSidebar';
import { StudentHeader } from '../components/StudentHeader';
import { StudentFooter } from '../components/StudentFooter';
import { useAuth } from '../hooks/useAuth';

interface CourseAccessItem {
  id: string;
  title: string;
  accessUntil: string;
  progressPercent: number;
}

interface PaymentRecord {
  id: string;
  date: string;
  title: string;
  invoiceNo: string;
  method: string;
  amount: number;
  amountDisplay: string;
  status: 'Paid';
  sacCode: string;
}

interface BillingDetailsState {
  name: string;
  address: string;
  gstin: string;
}

const COURSE_ACCESS_LIST: CourseAccessItem[] = [
  {
    id: 'nf-101',
    title: 'Numerology Foundations',
    accessUntil: '19 Oct 2027',
    progressPercent: 3,
  },
  {
    id: 'acr-102',
    title: 'Advanced Chart Reading & Remedies',
    accessUntil: '22 Oct 2027',
    progressPercent: 2,
  },
];

const PAYMENT_RECORDS: PaymentRecord[] = [
  {
    id: 'pay-1',
    date: '22 Oct 2026',
    title: 'Advanced Chart Reading & Remedies',
    invoiceNo: 'INV-2041',
    method: 'UPI',
    amount: 24999,
    amountDisplay: '₹24,999',
    status: 'Paid',
    sacCode: '999293',
  },
  {
    id: 'pay-2',
    date: '19 Oct 2026',
    title: 'Numerology Foundations',
    invoiceNo: 'INV-2017',
    method: 'Visa ••8812',
    amount: 14999,
    amountDisplay: '₹14,999',
    status: 'Paid',
    sacCode: '999293',
  },
  {
    id: 'pay-3',
    date: '02 Oct 2026',
    title: 'Career Consultation',
    invoiceNo: 'INV-1988',
    method: 'UPI',
    amount: 2499,
    amountDisplay: '₹2,499',
    status: 'Paid',
    sacCode: '999799',
  },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const Payments: React.FC = () => {
  const { user } = useAuth();
  const billingStorageKey = `divine_student_billing_${(user?.email || 'guest').toLowerCase()}`;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [billing, setBilling] = useState<BillingDetailsState>(() => {
    try {
      const saved = localStorage.getItem(billingStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return {
      name: user?.fullName || 'Priya Sharma',
      address: '42, 5th Cross, Indiranagar, Bengaluru, Karnataka 560038',
      gstin: '',
    };
  });

  const [showBillingModal, setShowBillingModal] = useState(false);
  const [draftBilling, setDraftBilling] = useState<BillingDetailsState>(billing);
  const [taxRecord, setTaxRecord] = useState<PaymentRecord | null>(null);
  const [invoiceRecord, setInvoiceRecord] = useState<PaymentRecord | null>(null);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [supportNote, setSupportNote] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollCue, setScrollCue] = useState({ canScrollLeft: false, canScrollRight: false });

  const updateTableScrollCue = () => {
    const el = tableScrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const nextLeft = el.scrollLeft > 4;
    const nextRight = maxScroll > 4 && el.scrollLeft < maxScroll - 4;
    setScrollCue((prev) =>
      prev.canScrollLeft === nextLeft && prev.canScrollRight === nextRight
        ? prev
        : { canScrollLeft: nextLeft, canScrollRight: nextRight }
    );
  };

  useEffect(() => {
    updateTableScrollCue();
    const el = tableScrollRef.current;
    const ro = typeof ResizeObserver !== 'undefined' && el
      ? new ResizeObserver(() => updateTableScrollCue())
      : null;
    if (ro && el) ro.observe(el);
    window.addEventListener('resize', updateTableScrollCue);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateTableScrollCue);
    };
  }, [searchQuery]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleSaveBilling = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: BillingDetailsState = {
      name: draftBilling.name.trim() || user?.fullName || 'Priya Sharma',
      address:
        draftBilling.address.trim() ||
        '42, 5th Cross, Indiranagar, Bengaluru, Karnataka 560038',
      gstin: draftBilling.gstin.trim().toUpperCase(),
    };
    setBilling(cleaned);
    try {
      localStorage.setItem(billingStorageKey, JSON.stringify(cleaned));
    } catch {
      // ignore storage errors
    }
    setShowBillingModal(false);
    showToast('Billing details updated for future and downloaded invoices.');
  };

  const handleDownloadAll = () => {
    showToast('Preparing your 3 invoices (INV-2041, INV-2017, INV-1988)…');
    window.print();
  };

  const handleSendSupport = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSupportModal(false);
    setSupportNote('');
    showToast('Your payment inquiry has been sent. We’ll reply within 24 hours.');
  };

  const filteredPayments = PAYMENT_RECORDS.filter((row) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      row.title.toLowerCase().includes(q) ||
      row.invoiceNo.toLowerCase().includes(q) ||
      row.method.toLowerCase().includes(q) ||
      row.date.toLowerCase().includes(q)
    );
  });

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

        {/* 2. Main Payments Content Column */}
        <main className="flex-1 flex flex-col gap-[clamp(14px,11.5px_+_0.59vw,20px)] min-w-0 max-w-[1130px] w-full mx-auto pb-[clamp(20px,15px_+_1.18vw,32px)]">
          {/* Top Header Bar */}
          <StudentHeader
            title="Payments"
            onToggleMobileMenu={() => setMobileMenuOpen(true)}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
          />

          {toastMessage && (
            <div className="rounded-[14px] bg-[#e7f6ec] border border-[#1f7a45]/20 text-[#1f7a45] px-4 py-2.5 text-[14px] font-bold flex items-center justify-between gap-3">
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="bg-transparent border-0 text-[#1f7a45] font-bold cursor-pointer p-0 shrink-0"
              >
                ✕
              </button>
            </div>
          )}

          {/* Page Heading */}
          <div>
            <h2 className="font-lato font-black text-[clamp(23px,20.07px_+_0.69vw,30px)] leading-[1.2] text-[#3d2352] m-0">
              Payments
            </h2>
            <p className="text-[clamp(13.5px,12.87px_+_0.15vw,15px)] leading-[1.35] text-[#5d4d6e] mt-[6px] mb-0">
              What you’ve paid, what’s coming up, and all your invoices in one place.
            </p>
          </div>

          {/* Section 1: Your course access */}
          <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(14px,12.3px_+_0.4vw,18px)] px-[clamp(14px,11.5px_+_0.59vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[12px]">
            <div className="flex flex-wrap items-baseline justify-between gap-[10px]">
              <h2 className="font-lato font-black text-[clamp(17.5px,16.45px_+_0.25vw,20px)] leading-[1.2] text-[#3d2352] m-0">
                Your course access
              </h2>
              <span className="text-[13px] text-[#8a7e96] leading-[15.2px]">
                Each course is paid once and includes 1 year of access.
              </span>
            </div>

            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-[12px]">
              {COURSE_ACCESS_LIST.map((course) => (
                <div
                  key={course.id}
                  className="bg-[#faf5ec] rounded-[14px] py-[12px] px-[14px] flex items-center gap-[12px]"
                >
                  <span className="w-[40px] h-[40px] rounded-full bg-[#e7f6ec] text-[#1f7a45] flex items-center justify-center shrink-0">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                  </span>

                  <span className="flex-1 min-w-0 block">
                    <strong className="block font-bold text-[clamp(14px,13.37px_+_0.15vw,15.5px)] leading-[18.4px] text-[#3d2352]">
                      {course.title}
                    </strong>
                    <span className="block text-[13px] text-[#8a7e96] leading-[15.2px] mt-[2px]">
                      Paid in full · access until{' '}
                      <strong className="font-bold text-[#3d2352]">{course.accessUntil}</strong>
                    </span>
                    <span className="block w-full h-[5px] rounded-[3px] bg-[#efe4d2] mt-[6px] overflow-hidden">
                      <span
                        className="block h-[5px] rounded-[3px] bg-[#d9952f]"
                        style={{ width: `${course.progressPercent}%` }}
                      />
                    </span>
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-[8px] text-[13px] leading-[15.2px] text-[#5d4d6e]">
              <span className="text-[#7a5aa6] flex items-center shrink-0">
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
                  <path d="M12 11v5M12 8h.01" />
                </svg>
              </span>
              <span>We’ll email you 30 days before a course’s access ends.</span>
            </div>
          </section>

          {/* Section 2: 3 Summary Metric Cards */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-[clamp(12px,10.3px_+_0.4vw,16px)]">
            {/* TOTAL PAID */}
            <div className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(14px,13.1px_+_0.2vw,16px)] px-[clamp(14px,12.3px_+_0.4vw,18px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex items-center gap-[14px]">
              <span className="w-[44px] h-[44px] rounded-full bg-[#3fae6b]/[0.133] text-[#3fae6b] flex items-center justify-center shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold tracking-[1.2px] text-[#8a7e96] uppercase m-0 leading-[14.4px]">
                  TOTAL PAID
                </p>
                <p className="text-[clamp(20px,18.3px_+_0.4vw,24px)] font-black leading-[1.35] text-[#3d2352] mt-[2px] mb-0">
                  ₹42,497
                </p>
                <p className="text-[12.5px] text-[#8a7e96] mt-[1px] mb-0 leading-[14.4px]">
                  3 payments since October
                </p>
              </div>
            </div>

            {/* ACTIVE COURSES */}
            <div className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(14px,13.1px_+_0.2vw,16px)] px-[clamp(14px,12.3px_+_0.4vw,18px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex items-center gap-[14px]">
              <span className="w-[44px] h-[44px] rounded-full bg-[#7a5aa6]/[0.133] text-[#7a5aa6] flex items-center justify-center shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5" />
                  <path d="M12 6.5C14 5 17 4.5 20 5v13c-3-.5-6 0-8 1.5" />
                  <path d="M12 6.5v13" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold tracking-[1.2px] text-[#8a7e96] uppercase m-0 leading-[14.4px]">
                  ACTIVE COURSES
                </p>
                <p className="text-[clamp(20px,18.3px_+_0.4vw,24px)] font-black leading-[1.2] text-[#3d2352] mt-[2px] mb-0">
                  2
                </p>
                <p className="text-[12.5px] text-[#8a7e96] mt-[1px] mb-0 leading-[14.4px]">
                  Access until Oct 2027
                </p>
              </div>
            </div>

            {/* REFUNDS */}
            <div className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(14px,13.1px_+_0.2vw,16px)] px-[clamp(14px,12.3px_+_0.4vw,18px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex items-center gap-[14px]">
              <span className="w-[44px] h-[44px] rounded-full bg-[#7a5aa6]/[0.133] text-[#7a5aa6] flex items-center justify-center shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 10 12 4l9 6" />
                  <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold tracking-[1.2px] text-[#8a7e96] uppercase m-0 leading-[14.4px]">
                  REFUNDS
                </p>
                <p className="text-[clamp(20px,18.3px_+_0.4vw,24px)] font-black leading-[1.35] text-[#3d2352] mt-[2px] mb-0">
                  ₹0
                </p>
                <p className="text-[12.5px] text-[#8a7e96] mt-[1px] mb-0 leading-[14.4px]">
                  Nothing refunded
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: 2-Column Payment History & Billing/Refunds/Support Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_clamp(275px,220px_+_7.6vw,330px)] gap-[clamp(16px,14.3px_+_0.4vw,20px)] items-start">
            {/* Left Card: Payment history */}
            <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(14px,12.3px_+_0.4vw,18px)] px-[clamp(14px,11.5px_+_0.59vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[12px] min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-[10px]">
                <h2 className="font-lato font-black text-[clamp(17.5px,16.45px_+_0.25vw,20px)] leading-[1.2] text-[#3d2352] m-0">
                  Payment history
                </h2>
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  className="text-[14px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                >
                  Download all invoices
                </button>
              </div>

              {(scrollCue.canScrollLeft || scrollCue.canScrollRight) && (
                <div className="flex items-center gap-[6px] px-[12px] py-[6px] rounded-[10px] bg-[#faf5ec] border border-[#efe4d2] text-[12px] leading-[16px] text-[#5d4d6e] font-medium">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#7a5aa6"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                  >
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                  <span>
                    {scrollCue.canScrollRight && !scrollCue.canScrollLeft
                      ? 'Swipe or scroll left to view remaining columns'
                      : scrollCue.canScrollRight
                        ? 'Scroll horizontally for more details'
                        : 'Showing remaining columns'}
                  </span>
                </div>
              )}

              <div className="relative w-full">
                {scrollCue.canScrollLeft && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#fffdf8] via-[#fffdf8]/80 to-transparent z-10"
                  />
                )}
                {scrollCue.canScrollRight && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#fffdf8] via-[#fffdf8]/80 to-transparent z-10"
                  />
                )}

                <div
                  ref={tableScrollRef}
                  onScroll={updateTableScrollCue}
                  className="w-full overflow-x-auto"
                >
                  <table className="w-full border-collapse min-w-[580px]">
                  <thead>
                    <tr>
                      <th className="text-[12px] font-bold tracking-[1.4px] text-[#8a7e96] uppercase text-left px-[12px] pt-0 pb-[10px]">
                        DATE
                      </th>
                      <th className="text-[12px] font-bold tracking-[1.4px] text-[#8a7e96] uppercase text-left px-[12px] pt-0 pb-[10px]">
                        FOR
                      </th>
                      <th className="text-[12px] font-bold tracking-[1.4px] text-[#8a7e96] uppercase text-left px-[12px] pt-0 pb-[10px]">
                        METHOD
                      </th>
                      <th className="text-[12px] font-bold tracking-[1.4px] text-[#8a7e96] uppercase text-left px-[12px] pt-0 pb-[10px]">
                        AMOUNT
                      </th>
                      <th className="text-[12px] font-bold tracking-[1.4px] text-[#8a7e96] uppercase text-left px-[12px] pt-0 pb-[10px]">
                        STATUS
                      </th>
                      <th className="px-[12px] pt-0 pb-[10px]" aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((row) => (
                      <tr key={row.id}>
                        <td className="border-t border-[#efe4d2] py-[14px] px-[12px] text-[14.5px] text-[#5d4d6e] whitespace-nowrap align-middle">
                          {row.date}
                        </td>
                        <td className="border-t border-[#efe4d2] py-[14px] px-[12px] align-middle">
                          <strong className="block font-bold text-[14.5px] leading-[17.6px] text-[#3d2352]">
                            {row.title}
                          </strong>
                          <span className="block text-[12.5px] text-[#8a7e96] mt-[1px]">
                            {row.invoiceNo}
                          </span>
                        </td>
                        <td className="border-t border-[#efe4d2] py-[14px] px-[12px] text-[14.5px] text-[#3d2352] whitespace-nowrap align-middle">
                          {row.method}
                        </td>
                        <td className="border-t border-[#efe4d2] py-[14px] px-[12px] text-[14.5px] font-normal text-[#3d2352] whitespace-nowrap align-middle">
                          {row.amountDisplay}
                        </td>
                        <td className="border-t border-[#efe4d2] py-[14px] px-[12px] align-middle">
                          <span className="inline-block bg-[#e7f6ec] text-[#1f7a45] rounded-full px-[10px] py-[3px] text-[12.5px] font-bold leading-normal">
                            {row.status}
                          </span>
                        </td>
                        <td className="border-t border-[#efe4d2] py-[14px] px-[12px] text-right whitespace-nowrap align-middle">
                          <button
                            type="button"
                            onClick={() => setTaxRecord(row)}
                            className="text-[13.5px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 pr-[10px] cursor-pointer"
                          >
                            Tax details
                          </button>
                          <button
                            type="button"
                            onClick={() => setInvoiceRecord(row)}
                            className="h-[34px] px-[12px] rounded-full bg-transparent border border-[#7a5aa6] text-[#7a5aa6] hover:bg-[#faf5ff] text-[13px] font-bold inline-flex items-center justify-center gap-[8px] cursor-pointer transition-colors"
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
                              <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
                            </svg>
                            <span>Invoice</span>
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredPayments.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="border-t border-[#efe4d2] py-6 px-3 text-center text-[14px] text-[#8a7e96]"
                        >
                          No payments match “{searchQuery}”.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Right Column: Billing details, Refunds, Question CTA */}
            <div className="flex flex-col gap-[18px]">
              {/* Card 1: Billing details */}
              <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(14px,12.3px_+_0.4vw,18px)] px-[clamp(14px,11.5px_+_0.59vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[12px]">
                <div className="flex items-baseline justify-between gap-[10px]">
                  <h2 className="font-lato font-black text-[clamp(16.5px,15.87px_+_0.15vw,18px)] leading-[21.6px] text-[#3d2352] m-0">
                    Billing details
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftBilling(billing);
                      setShowBillingModal(true);
                    }}
                    className="inline-flex items-center gap-[6px] text-[14px] font-bold text-[#7a5aa6] hover:underline bg-transparent border-0 p-0 cursor-pointer"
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
                      <path d="M4 20h4L19 9l-4-4L4 16z" />
                      <path d="m13.5 6.5 4 4" />
                    </svg>
                    <span>Edit</span>
                  </button>
                </div>

                <p className="text-[13px] text-[#8a7e96] -mt-[6px] mb-0 leading-[15.2px]">
                  Printed on your invoices.
                </p>

                <div className="text-[14.5px] leading-[23.2px] text-[#4a3a5a]">
                  <strong className="font-bold text-[#3d2352]">{billing.name}</strong>
                  <br />
                  <span>{billing.address}</span>
                  <br />
                  <span className="text-[#8a7e96]">
                    {billing.gstin ? `GSTIN: ${billing.gstin}` : 'No GSTIN added'}
                  </span>
                </div>
              </section>

              {/* Card 2: Refunds */}
              <section className="bg-[#fffdf8] border border-[#efe4d2] rounded-[16px] py-[clamp(14px,12.3px_+_0.4vw,18px)] px-[clamp(14px,11.5px_+_0.59vw,20px)] shadow-[0_6px_24px_rgba(90,60,120,0.06)] flex flex-col gap-[8px]">
                <h2 className="font-lato font-black text-[clamp(16.5px,15.87px_+_0.15vw,18px)] leading-[21.6px] text-[#3d2352] m-0">
                  Refunds
                </h2>
                <p className="text-[14px] leading-[21.7px] text-[#5d4d6e] m-0">
                  No refunds so far. If a consultation is cancelled or a refund is approved, you’ll see
                  it here with its status until it reaches your account (5–7 working days).
                </p>
              </section>

              {/* Card 3: Cosmic Purple Support Card */}
              <section
                className="rounded-[16px] py-[clamp(14px,12.3px_+_0.4vw,18px)] px-[clamp(14px,11.5px_+_0.59vw,20px)] text-white flex flex-col gap-[8px]"
                style={{
                  backgroundImage: 'linear-gradient(140deg, rgb(44, 22, 80), rgb(74, 36, 112))',
                }}
              >
                <p className="text-[12px] font-bold tracking-[1.5px] text-[#f6c27a] uppercase m-0 leading-[14.4px]">
                  QUESTION ABOUT A PAYMENT?
                </p>
                <p className="text-[14.5px] leading-[22.475px] text-white m-0">
                  Charged twice, or need a different invoice? We’ll sort it out.
                </p>
                <button
                  type="button"
                  onClick={() => setShowSupportModal(true)}
                  className="inline-flex items-center gap-[6px] h-[38px] px-[16px] mt-[4px] rounded-full bg-[#f6c27a] hover:bg-[#ffd8a2] text-[#3a2010] font-bold text-[14px] self-start border-0 cursor-pointer transition-colors"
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
                    <path d="M4 5h16v11H9l-5 4z" />
                  </svg>
                  <span>Contact support</span>
                </button>
              </section>
            </div>
          </div>
        </main>
      </div>

      {/* Footer */}
      <StudentFooter />

      {/* Modal: Edit Billing Details */}
      {showBillingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <h3 className="font-lato font-black text-[20px] m-0">Edit billing details</h3>
              <button
                type="button"
                onClick={() => setShowBillingModal(false)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBilling} className="mt-4 flex flex-col gap-4">
              <div>
                <label className="block text-[13.5px] font-bold mb-1.5">Billing name</label>
                <input
                  type="text"
                  value={draftBilling.name}
                  onChange={(e) => setDraftBilling((b) => ({ ...b, name: e.target.value }))}
                  className="w-full h-[46px] rounded-[12px] bg-white border border-[#e6d9c6] px-3.5 text-[14.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6]"
                  required
                />
              </div>

              <div>
                <label className="block text-[13.5px] font-bold mb-1.5">Billing address</label>
                <textarea
                  rows={3}
                  value={draftBilling.address}
                  onChange={(e) => setDraftBilling((b) => ({ ...b, address: e.target.value }))}
                  className="w-full rounded-[12px] bg-white border border-[#e6d9c6] p-3 text-[14px] text-[#3d2352] outline-none focus:border-[#7a5aa6] resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[13.5px] font-bold mb-1.5">GSTIN (optional)</label>
                <input
                  type="text"
                  value={draftBilling.gstin}
                  onChange={(e) => setDraftBilling((b) => ({ ...b, gstin: e.target.value }))}
                  placeholder="e.g. 29ABCDE1234F1Z5"
                  className="w-full h-[46px] rounded-[12px] bg-white border border-[#e6d9c6] px-3.5 text-[14.5px] text-[#3d2352] outline-none focus:border-[#7a5aa6] uppercase"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBillingModal(false)}
                  className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#3d2352] font-bold text-[14px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
                >
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tax Details */}
      {taxRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <div>
                <p className="text-[11.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0">
                  GST TAX BREAKDOWN
                </p>
                <h3 className="font-lato font-black text-[20px] mt-1 mb-0">
                  {taxRecord.invoiceNo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTaxRecord(null)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            {(() => {
              const taxable = Math.round(taxRecord.amount / 1.18);
              const gst = taxRecord.amount - taxable;
              return (
                <div className="mt-4 flex flex-col gap-2.5 text-[14px]">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#8a7e96]">Item</span>
                    <span className="font-bold text-right">{taxRecord.title}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#8a7e96]">SAC Code</span>
                    <span>{taxRecord.sacCode}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#8a7e96]">Taxable value</span>
                    <span>{formatInr(taxable)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#8a7e96]">IGST / CGST+SGST (18%)</span>
                    <span>{formatInr(gst)}</span>
                  </div>
                  <div className="flex justify-between pt-2.5 mt-1 border-t border-[#efe4d2] text-[15.5px] font-black">
                    <span>Total inclusive of tax</span>
                    <span>{taxRecord.amountDisplay}</span>
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setTaxRecord(null)}
                className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Printable Invoice */}
      {invoiceRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <div>
                <p className="text-[11.5px] font-bold tracking-[1.5px] text-[#8a7e96] uppercase m-0">
                  TAX INVOICE
                </p>
                <h3 className="font-lato font-black text-[20px] mt-1 mb-0">
                  {invoiceRecord.invoiceNo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceRecord(null)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 text-[14px]">
              <div className="flex justify-between gap-4">
                <span className="text-[#8a7e96]">Billed to</span>
                <span className="font-bold text-right">{billing.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#8a7e96]">Item</span>
                <span className="font-bold text-right">{invoiceRecord.title}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#8a7e96]">Date</span>
                <span>{invoiceRecord.date}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#8a7e96]">Payment method</span>
                <span>{invoiceRecord.method}</span>
              </div>
              <div className="flex justify-between pt-2.5 mt-1 border-t border-[#efe4d2] text-[15.5px] font-black">
                <span>Total Paid</span>
                <span>{invoiceRecord.amountDisplay}</span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 h-[40px] rounded-full border border-[#7a5aa6] bg-white text-[#7a5aa6] font-bold text-[14px] cursor-pointer"
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setInvoiceRecord(null)}
                className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Contact Payment Support */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#fffdf8] border border-[#efe4d2] rounded-[22px] p-6 shadow-2xl text-[#3d2352]">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe4d2]">
              <h3 className="font-lato font-black text-[20px] m-0">Payment support</h3>
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendSupport} className="mt-4 flex flex-col gap-4">
              <p className="text-[14px] text-[#5d4d6e] m-0">
                Tell us which invoice or transaction you need help with and our billing team will get
                back to you.
              </p>

              <textarea
                rows={4}
                required
                value={supportNote}
                onChange={(e) => setSupportNote(e.target.value)}
                placeholder="e.g. Need GSTIN added to INV-2041 or double-charge check..."
                className="w-full rounded-[12px] bg-white border border-[#e6d9c6] p-3 text-[14px] text-[#3d2352] outline-none focus:border-[#7a5aa6] resize-none"
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSupportModal(false)}
                  className="px-4 h-[40px] rounded-full border border-[#efe4d2] bg-white text-[#3d2352] font-bold text-[14px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[14px] border-0 cursor-pointer"
                >
                  Send message
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
