import React, { useEffect, useRef, useState } from 'react';
import { StudentSidebar } from '../components/StudentSidebar';
import { StudentHeader } from '../components/StudentHeader';
import { StudentFooter } from '../components/StudentFooter';
import { useAuth } from '../hooks/useAuth';
import { apiFetch } from '../services/api';
import {
  printTaxInvoice,
  computeTaxBreakdown,
  numberToWordsInr,
  formatInrExact,
} from '../utils/invoice';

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
  status: 'Paid' | 'Pending' | 'Failed' | 'Refund Initiated' | 'Refunded';
  sacCode: string;
  invoiceSnapshot?: any;
}

interface BillingDetailsState {
  name: string;
  address: string;
  gstin: string;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const Payments: React.FC = () => {
  const { user } = useAuth();
  const billingStorageKey = `divine_student_billing_${(user?.email || 'guest').toLowerCase()}`;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>([]);
  const [courseAccessList, setCourseAccessList] = useState<CourseAccessItem[]>([]);

  useEffect(() => {
    let active = true;
    const fetchMyOrders = async () => {
      try {
        const [orders, consultations] = await Promise.all([
          apiFetch<any[]>('/payments/my-orders').catch(() => []),
          apiFetch<any[]>('/consultations/my').catch(() => []),
        ]);
        if (!active) return;

        const mapStatus = (raw: unknown): PaymentRecord['status'] => {
          const s = String(raw || '').toLowerCase();
          if (s === 'refund_initiated') return 'Refund Initiated';
          if (s === 'refunded') return 'Refunded';
          if (s === 'failed') return 'Failed';
          if (s === 'pending' || s === 'created') return 'Pending';
          return 'Paid';
        };

        const consultationReceiptIds = new Set(
          (Array.isArray(consultations) ? consultations : [])
            .map((c: any) => String(c.receiptId || '').trim())
            .filter(Boolean)
        );

        const mappedOrders: PaymentRecord[] = (Array.isArray(orders) ? orders : [])
          .filter((o) => {
            if (o.courseId) return true;
            const payId = String(o.razorpayPaymentId || o.gatewayPaymentId || '').trim();
            if (payId && consultationReceiptIds.has(payId)) return false;
            if (String(o.title || o.course?.title || '').toLowerCase().includes('consultation')) return false;
            return true;
          })
          .map((o) => {
          const dt = new Date(o.createdAt || Date.now());
          const dateStr = dt.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
          const status = mapStatus(o.status);
          const snap = o.invoiceSnapshot || null;
          const amt = Number(snap?.amount ?? o.amount ?? 0);
          return {
            id: o.id,
            date: snap?.dateFormatted || dateStr,
            title: snap?.forTitle || o.title || o.course?.title || 'Numerology Service',
            invoiceNo:
              status === 'Paid'
                ? snap?.invoiceNo || o.invoiceNo || `INV-${String(o.id).slice(-6).toUpperCase()}`
                : 'Unavailable',
            method: snap?.paymentMethod || o.paymentMethod || 'Razorpay',
            amount: amt,
            amountDisplay: formatInr(amt),
            status,
            sacCode: snap?.sacCode || '999293',
            invoiceSnapshot: snap,
          };
        });

        const mappedConsultations: PaymentRecord[] = (Array.isArray(consultations) ? consultations : [])
          .filter((c) => {
            if (String(c.paymentStatus || '').toLowerCase() !== 'pending') return true;
            // Show pending only if a Razorpay attempt/transaction exists; hide unattempted admin-booked pending slots
            return Boolean(c.receiptId) || String(c.paymentMethod || '').toLowerCase() === 'razorpay';
          })
          .map((c) => {
          const dt = new Date(c.createdAt || c.date || Date.now());
          const dateStr = dt.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
          const status = mapStatus(c.paymentStatus || 'paid');
          const snap = c.invoiceSnapshot || null;
          const amt = Number(snap?.amount ?? c.amount ?? 0);
          return {
            id: c.id,
            date: snap?.dateFormatted || dateStr,
            title: snap?.forTitle || c.type || c.topic || 'Numerology Consultation',
            invoiceNo:
              status === 'Paid'
                ? snap?.invoiceNo || c.receiptId || `INV-${String(c.id).slice(-6).toUpperCase()}`
                : 'Unavailable',
            method: snap?.paymentMethod || c.paymentMethod || (status === 'Pending' ? 'Awaiting payment' : 'Razorpay'),
            amount: amt,
            amountDisplay: formatInr(amt),
            status,
            sacCode: snap?.sacCode || '999293',
            invoiceSnapshot: snap,
          };
        });

        setPaymentRecords([...mappedOrders, ...mappedConsultations]);

        const paidCourseOrders = (Array.isArray(orders) ? orders : []).filter(
          (o) => (o.status === 'paid' || o.status === 'completed') && Boolean(o.courseId || o.course)
        );
        setCourseAccessList(
          paidCourseOrders.map((o) => {
            const expiry = new Date(o.createdAt || Date.now());
            expiry.setFullYear(expiry.getFullYear() + 1);
            return {
              id: o.courseId || o.id,
              title: o.course?.title || o.title || 'Enrolled Course',
              accessUntil: expiry.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              }),
              progressPercent: 0,
            };
          })
        );
      } catch (err) {
        console.error('Failed to load student orders:', err);
      }
    };
    fetchMyOrders();
    return () => {
      active = false;
    };
  }, [user?.email]);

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

  const showToast = (msg: string, duration = 1500) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, duration);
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
    const paidInvoices = paymentRecords.filter((r) => r.status === 'Paid');
    if (paidInvoices.length === 0) {
      showToast('No paid invoices available to download yet.');
      return;
    }
    showToast(`Preparing your ${paidInvoices.length} paid invoice(s)…`);
    window.print();
  };

  const handleSendSupport = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSupportModal(false);
    setSupportNote('');
    showToast('Your payment inquiry has been sent. We’ll reply within 24 hours.');
  };

  const totalPaidAmount = paymentRecords
    .filter((r) => r.status === 'Paid' || r.status === 'Refund Initiated')
    .reduce((sum, r) => sum + r.amount, 0);
  const refundedRecords = paymentRecords.filter((r) => r.status === 'Refunded');
  const refundInitiatedRecords = paymentRecords.filter((r) => r.status === 'Refund Initiated');
  const totalRefundedAmount = refundedRecords.reduce((sum, r) => sum + r.amount, 0);

  const filteredPayments = paymentRecords.filter((row) => {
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
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] px-5 py-2.5 rounded-full bg-[#22133d]/90 text-white text-[13.5px] font-bold shadow-lg backdrop-blur-xs pointer-events-none max-w-[calc(100vw-32px)] text-center"
            >
              {toastMessage}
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
              {courseAccessList.length === 0 ? (
                <p className="text-[13.5px] text-[#8a7e96] py-3 m-0">
                  No active course purchases yet.
                </p>
              ) : (
                courseAccessList.map((course) => (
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
              ))
              )}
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
                  {formatInr(totalPaidAmount)}
                </p>
                <p className="text-[12.5px] text-[#8a7e96] mt-[1px] mb-0 leading-[14.4px]">
                  {paymentRecords.length} {paymentRecords.length === 1 ? 'payment' : 'payments'} recorded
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
                  {courseAccessList.length}
                </p>
                <p className="text-[12.5px] text-[#8a7e96] mt-[1px] mb-0 leading-[14.4px]">
                  {courseAccessList.length > 0 ? `Access until ${courseAccessList[0].accessUntil}` : 'No active courses'}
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
                  {formatInr(totalRefundedAmount)}
                </p>
                <p className="text-[12.5px] text-[#8a7e96] mt-[1px] mb-0 leading-[14.4px]">
                  {refundedRecords.length > 0
                    ? `${refundedRecords.length} refund${refundedRecords.length === 1 ? '' : 's'} completed`
                    : refundInitiatedRecords.length > 0
                      ? `${refundInitiatedRecords.length} refund initiated`
                      : 'Nothing refunded'}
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
                          <span
                            className={`inline-block rounded-full px-[10px] py-[3px] text-[12.5px] font-bold leading-normal ${
                              row.status === 'Paid'
                                ? 'bg-[#e7f6ec] text-[#1f7a45]'
                                : row.status === 'Pending'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : row.status === 'Refund Initiated'
                                ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                : row.status === 'Refunded'
                                ? 'bg-purple-50 text-[#5b3d8c] border border-purple-200'
                                : 'bg-red-50 text-[#b42318] border border-red-200'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="border-t border-[#efe4d2] py-[14px] px-[12px] text-right whitespace-nowrap align-middle">
                          {row.status === 'Paid' ? (
                            <>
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
                            </>
                          ) : (
                            <span className="text-[12.5px] text-[#8a7e96]">No invoice</span>
                          )}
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
                {refundedRecords.length === 0 && refundInitiatedRecords.length === 0 ? (
                  <p className="text-[14px] leading-[21.7px] text-[#5d4d6e] m-0">
                    No refunds so far. If a consultation is cancelled or a refund is approved, you’ll see
                    it here with its status until it reaches your account (5–7 working days).
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {[...refundedRecords, ...refundInitiatedRecords].map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-2 text-[13px] py-1.5 border-b border-[#efe4d2] last:border-b-0"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#3d2352] m-0 truncate">{r.title}</p>
                          <p className="text-[11.5px] text-[#8a7e96] m-0">{r.date}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-[#3d2352] m-0">{r.amountDisplay}</p>
                          <span
                            className={`text-[11px] font-bold ${
                              r.status === 'Refunded' ? 'text-[#5b3d8c]' : 'text-orange-700'
                            }`}
                          >
                            {r.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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

      {/* Modal: Printable Invoice (Only when payment is complete — frozen snapshot) */}
      {invoiceRecord && invoiceRecord.status === 'Paid' && (() => {
        const snap = invoiceRecord.invoiceSnapshot || null;
        const numericAmount = Number(snap?.amount ?? invoiceRecord.amount ?? 0);
        const taxBreakdown = computeTaxBreakdown(numericAmount);
        const billedName = snap?.billedToName || billing.name;
        const billedEmail = snap?.billedToEmail || user?.email || '—';
        const billedAddress = snap?.billedToAddress || billing.address || user?.city || 'India';
        const invNo = snap?.invoiceNo || invoiceRecord.invoiceNo;
        const dateFormatted = snap?.dateFormatted || invoiceRecord.date;
        const payMethod = snap?.paymentMethod || invoiceRecord.method;
        const payId = snap?.paymentId || invNo;
        const placeOfSupply = snap?.placeOfSupply || 'Karnataka';
        const forTitle = snap?.forTitle || invoiceRecord.title;
        const forSubtitle = snap?.forSubtitle || 'Online course / consultation';
        const sacCode = snap?.sacCode || invoiceRecord.sacCode || '999293';
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
            <div className="w-full max-w-[680px] bg-white rounded-[18px] p-6 sm:p-8 shadow-2xl text-[#241a4a] max-h-[92vh] overflow-y-auto">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#ece7f3]">
                <div className="flex items-center gap-3">
                  <img
                    src="/admin-logo.jpg"
                    alt="Diviine Infinity Numerology"
                    className="w-11 h-11 rounded-[10px] object-cover shrink-0"
                  />
                  <div>
                    <h3 className="font-serif text-[19px] font-bold text-[#241a4a] m-0 leading-tight">
                      Diviine Infinity Numerology
                    </h3>
                    <p className="text-[12px] text-[#6d6285] m-0 mt-0.5">
                      123, Green Valley Road, Indiranagar, Bengaluru 560038
                    </p>
                    <p className="text-[12px] text-[#6d6285] m-0">
                      GSTIN 29ABCDE1234F1Z5 · support@diviineinfinity.com
                    </p>
                  </div>
                </div>
                <div className="text-right ml-auto">
                  <p className="text-[16px] font-bold tracking-[1.5px] text-[#241a4a] m-0">
                    TAX INVOICE
                  </p>
                  <p className="text-[12.5px] font-bold text-[#241a4a] m-0 mt-1">
                    No. {invNo}
                  </p>
                  <p className="text-[12px] text-[#6d6285] m-0">Date {dateFormatted}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-5 text-[12.5px]">
                <div>
                  <p className="text-[10px] font-bold tracking-[1.2px] text-[#8a7ea3] uppercase m-0">
                    BILL TO
                  </p>
                  <p className="font-bold text-[#241a4a] m-0 mt-1">{billedName}</p>
                  <p className="text-[#6d6285] m-0">{billedEmail}</p>
                  <p className="text-[#6d6285] m-0">{billedAddress}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-[10px] font-bold tracking-[1.2px] text-[#8a7ea3] uppercase m-0">
                    PAYMENT
                  </p>
                  <p className="font-bold text-[#241a4a] m-0 mt-1">{payMethod}</p>
                  <p className="text-[#6d6285] m-0">Ref {payId}</p>
                  <p className="text-[#6d6285] m-0">Place of supply: {placeOfSupply}</p>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#ece7f3] overflow-hidden mb-4">
                <table className="w-full border-collapse text-[12.5px]">
                  <thead>
                    <tr className="bg-[#faf7f2] text-[#8a7ea3] text-[10.5px] uppercase tracking-[1px]">
                      <th className="text-left py-2.5 px-3 font-bold">Description</th>
                      <th className="text-left py-2.5 px-3 font-bold">SAC</th>
                      <th className="text-left py-2.5 px-3 font-bold">Qty</th>
                      <th className="text-right py-2.5 px-3 font-bold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-[#ece7f3]">
                      <td className="py-3 px-3">
                        <strong className="text-[#241a4a] block">{forTitle}</strong>
                        <span className="text-[11.5px] text-[#6d6285]">{forSubtitle}</span>
                      </td>
                      <td className="py-3 px-3 text-[#4a3a5a]">{sacCode}</td>
                      <td className="py-3 px-3 text-[#4a3a5a]">1</td>
                      <td className="py-3 px-3 text-right font-bold text-[#241a4a]">
                        {formatInrExact(taxBreakdown.taxable)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="max-w-[260px] ml-auto text-[12.5px] space-y-1.5 text-[#6d6285]">
                <div className="flex justify-between">
                  <span>Taxable value</span>
                  <span>{formatInrExact(taxBreakdown.taxable)}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST 9%</span>
                  <span>{formatInrExact(taxBreakdown.cgst)}</span>
                </div>
                <div className="flex justify-between">
                  <span>SGST 9%</span>
                  <span>{formatInrExact(taxBreakdown.sgst)}</span>
                </div>
                <div className="flex justify-between pt-2 mt-2 border-t border-[#ece7f3] text-[14px] font-bold text-[#241a4a]">
                  <span>Total paid</span>
                  <span>{formatInrExact(taxBreakdown.total)}</span>
                </div>
              </div>

              <p className="text-[11.5px] text-[#8a7e96] border-t border-[#ece7f3] pt-3.5 mt-5 mb-0">
                Amount in words:{' '}
                <strong className="text-[#241a4a]">{numberToWordsInr(numericAmount)}</strong>. This is a computer-generated invoice.
              </p>

              <div className="mt-5 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() =>
                    printTaxInvoice({
                      invoiceNo: invNo,
                      dateFormatted,
                      studentName: billedName,
                      studentEmail: billedEmail,
                      studentAddress: billedAddress,
                      method: payMethod,
                      paymentId: payId,
                      placeOfSupply,
                      forTitle,
                      forSubtitle,
                      sacCode,
                      amount: numericAmount,
                    })
                  }
                  className="px-4 h-[40px] rounded-full border border-[#7a5aa6] bg-white text-[#7a5aa6] hover:bg-[#faf5ec] font-bold text-[13.5px] cursor-pointer"
                >
                  Download / Print PDF
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceRecord(null)}
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white font-bold text-[13.5px] border-0 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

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
