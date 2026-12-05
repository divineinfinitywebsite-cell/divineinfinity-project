import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { useSidebar } from '../context/SidebarContext';
import { AdminService } from '../services/admin.service';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Download,
  ExternalLink,
  Mail,
  Menu,
  RotateCcw,
  User,
} from 'lucide-react';

interface PaymentDetailRecord {
  id: string;
  source: 'course' | 'consultation';
  rawId: string;
  invoiceNo: string;
  dateFormatted: string;
  dateTimeFormatted: string;
  amount: number;
  status: 'Paid' | 'Pending' | 'Failed' | 'Refund Initiated' | 'Refunded';
  method: string;
  gateway: string;
  paymentId: string;
  orderId: string;
  forTitle: string;
  forSubtitle: string;
  sacCode: string;
  studentId: string;
  studentName: string;
  studentInitials: string;
  studentEmail: string;
  studentPhone: string;
  studentAddress: string;
  placeOfSupply: string;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function formatInrExact(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function numberToWordsInr(num: number): string {
  const n = Math.round(num);
  if (n <= 0) return 'Zero rupees only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    return `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`.trim();
  };
  const threeDigits = (x: number): string => {
    const h = Math.floor(x / 100);
    const rem = x % 100;
    return `${h ? ones[h] + ' hundred' + (rem ? ' ' : '') : ''}${rem ? twoDigits(rem) : ''}`.trim();
  };

  let words = '';
  const lakhs = Math.floor(n / 100000);
  const thousands = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  if (lakhs) words += `${twoDigits(lakhs)} lakh `;
  if (thousands) words += `${twoDigits(thousands)} thousand `;
  if (rest) words += threeDigits(rest);
  const clean = words.trim();
  return `${clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase()} rupees only`;
}

export const PaymentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toggleMobile } = useSidebar();

  const [record, setRecord] = useState<PaymentDetailRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((prev) => (prev === msg ? null : prev)), 3500);
  };

  useEffect(() => {
    if (!id) return;
    let active = true;
    const loadDetail = async () => {
      setLoading(true);
      try {
        if (id.startsWith('cons-')) {
          const consId = id.replace(/^cons-/, '');
          const c = await AdminService.getConsultationById(consId);
          if (!active || !c) return;
          const dt = new Date(c.createdAt || c.date || Date.now());
          const name = c.studentName || c.user?.fullName || 'Client';
          const initials = name
            .split(' ')
            .filter(Boolean)
            .map((p: string) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase() || 'CL';
          const rawPay = String(c.paymentStatus || 'paid').toLowerCase();
          const status: PaymentDetailRecord['status'] =
            rawPay === 'refund_initiated'
              ? 'Refund Initiated'
              : rawPay === 'refunded'
              ? 'Refunded'
              : rawPay === 'failed'
              ? 'Failed'
              : rawPay === 'pending'
              ? 'Pending'
              : 'Paid';
          const snap = c.invoiceSnapshot || null;
          setRecord({
            id,
            source: 'consultation',
            rawId: c.id,
            invoiceNo:
              status === 'Paid'
                ? snap?.invoiceNo || c.receiptId || `INV-${String(c.id).slice(-4).toUpperCase()}`
                : 'Unavailable',
            dateFormatted:
              snap?.dateFormatted ||
              dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            dateTimeFormatted: dt.toLocaleString('en-GB', {
              day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
            }),
            amount: Number(snap?.amount ?? c.amount ?? 0),
            status,
            method: snap?.paymentMethod || c.paymentMethod || (status === 'Pending' ? 'Awaiting payment' : 'Razorpay'),
            gateway: 'Razorpay',
            paymentId: snap?.paymentId || c.receiptId || '—',
            orderId: c.id,
            forTitle: snap?.forTitle || c.type || 'Numerology Consultation',
            forSubtitle: snap?.forSubtitle || `${c.durationMins || 45} min 1-on-1 consultation`,
            sacCode: snap?.sacCode || '999293',
            studentId: c.user?.id || '',
            studentName: snap?.billedToName || name,
            studentInitials: initials,
            studentEmail: snap?.billedToEmail || c.user?.email || '—',
            studentPhone: c.user?.phoneNumber || '—',
            studentAddress: snap?.billedToAddress || c.birthPlace || c.user?.city || 'India',
            placeOfSupply: snap?.placeOfSupply || c.user?.city || 'Karnataka',
          });
        } else {
          const orders = await AdminService.getOrders();
          const o: any = (Array.isArray(orders) ? orders : []).find((item: any) => item.id === id);
          if (!active || !o) return;
          const dt = new Date(o.createdAt || Date.now());
          const name = o.studentName || o.user?.fullName || 'Student';
          const initials = name
            .split(' ')
            .filter(Boolean)
            .map((p: string) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase() || 'ST';
          const rawStatus = String(o.status || 'paid').toLowerCase();
          const status: PaymentDetailRecord['status'] =
            rawStatus === 'refund_initiated'
              ? 'Refund Initiated'
              : rawStatus === 'refunded'
              ? 'Refunded'
              : rawStatus === 'failed'
              ? 'Failed'
              : rawStatus === 'pending' || rawStatus === 'created'
              ? 'Pending'
              : 'Paid';
          const snap = o.invoiceSnapshot || null;
          setRecord({
            id: o.id,
            source: 'course',
            rawId: o.id,
            invoiceNo:
              status === 'Paid'
                ? snap?.invoiceNo || o.invoiceNo || `INV-${String(o.id).slice(-4).toUpperCase()}`
                : 'Unavailable',
            dateFormatted:
              snap?.dateFormatted ||
              dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            dateTimeFormatted: dt.toLocaleString('en-GB', {
              day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
            }),
            amount: Number(snap?.amount ?? o.amount ?? 0),
            status,
            method: snap?.paymentMethod || o.paymentMethod || 'Razorpay',
            gateway: 'Razorpay',
            paymentId: snap?.paymentId || o.razorpayPaymentId || o.gatewayPaymentId || '—',
            orderId: o.razorpayOrderId || o.gatewayOrderId || o.id,
            forTitle: snap?.forTitle || o.title || o.courseTitle || 'Course Enrolment',
            forSubtitle: snap?.forSubtitle || 'Online course, 1 year access',
            sacCode: snap?.sacCode || '999293',
            studentId: o.userId || o.studentId || '',
            studentName: snap?.billedToName || name,
            studentInitials: initials,
            studentEmail: snap?.billedToEmail || o.studentEmail || o.user?.email || '—',
            studentPhone: o.user?.phoneNumber || '—',
            studentAddress: snap?.billedToAddress || o.user?.city || 'India',
            placeOfSupply: snap?.placeOfSupply || o.user?.city || 'Karnataka',
          });
        }
      } catch (err) {
        console.error('Failed to load payment detail:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDetail();
    return () => {
      active = false;
    };
  }, [id]);

  const taxBreakdown = useMemo(() => {
    const total = record?.amount || 0;
    const taxable = total / 1.18;
    const halfTax = (total - taxable) / 2;
    const gatewayFee = Math.round(total * 0.0236);
    const youReceived = Math.max(0, total - gatewayFee);
    return { taxable, cgst: halfTax, sgst: halfTax, total, gatewayFee, youReceived };
  }, [record?.amount]);

  const handleDownloadInvoice = () => {
    if (!record) return;
    const logoUrl = `${window.location.origin}/admin-logo.jpg`;
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Invoice ${record.invoiceNo} - Diviine Infinity Numerology</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { font-family: Arial, sans-serif; background: #fff; color: #241a4a; margin: 0; padding: 0; }
  .card { max-width: 720px; margin: 0 auto; background: #fff; padding: 8px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #ece7f3; padding-bottom: 20px; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand img { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; }
  .brand h1 { margin: 0; font-size: 20px; font-weight: 700; }
  .muted { color: #6d6285; font-size: 12px; margin: 3px 0 0; }
  .right { text-align: right; }
  .grid { display: flex; justify-content: space-between; gap: 24px; margin: 20px 0; font-size: 12.5px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 12.5px; }
  th { background: #faf7f2; text-align: left; padding: 10px 12px; color: #8a7ea3; font-size: 10.5px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #ece7f3; }
  td { padding: 12px; border-bottom: 1px solid #ece7f3; }
  .totals { max-width: 260px; margin-left: auto; font-size: 12.5px; }
  .totals div { display: flex; justify-content: space-between; margin-bottom: 6px; color: #6d6285; }
  .totals .grand { font-weight: 700; font-size: 14px; color: #241a4a; border-top: 1px solid #ece7f3; padding-top: 8px; margin-top: 8px; }
  .footer { font-size: 11px; color: #8a7ea3; border-top: 1px solid #ece7f3; padding-top: 14px; margin-top: 20px; }
</style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="brand">
        <img src="${logoUrl}" alt="Diviine Infinity" />
        <div>
          <h1>Diviine Infinity Numerology</h1>
          <p class="muted">123, Green Valley Road, Indiranagar, Bengaluru 560038</p>
          <p class="muted">GSTIN 29ABCDE1234F1Z5 · support@diviineinfinity.com</p>
        </div>
      </div>
      <div class="right">
        <div style="font-weight:700;font-size:16px;letter-spacing:1.5px;">TAX INVOICE</div>
        <div style="font-size:12px;font-weight:700;margin-top:4px;">No. ${record.invoiceNo}</div>
        <div class="muted">Date ${record.dateFormatted}</div>
      </div>
    </div>
    <div class="grid">
      <div>
        <div style="font-size:10px;font-weight:700;color:#8a7ea3;letter-spacing:1.2px;">BILL TO</div>
        <div style="font-weight:700;margin-top:4px;">${record.studentName}</div>
        <div class="muted">${record.studentEmail}</div>
        <div class="muted">${record.studentAddress}</div>
      </div>
      <div class="right">
        <div style="font-size:10px;font-weight:700;color:#8a7ea3;letter-spacing:1.2px;">PAYMENT</div>
        <div style="font-weight:700;margin-top:4px;">${record.method}</div>
        <div class="muted">Ref ${record.paymentId}</div>
        <div class="muted">Place of supply: ${record.placeOfSupply}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr><th>Description</th><th>SAC</th><th>Qty</th><th style="text-align:right;">Amount</th></tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>${record.forTitle}</strong><br/><span class="muted">${record.forSubtitle}</span></td>
          <td>${record.sacCode}</td>
          <td>1</td>
          <td style="text-align:right;font-weight:700;">${formatInrExact(taxBreakdown.taxable)}</td>
        </tr>
      </tbody>
    </table>
    <div class="totals">
      <div><span>Taxable value</span><span>${formatInrExact(taxBreakdown.taxable)}</span></div>
      <div><span>CGST 9%</span><span>${formatInrExact(taxBreakdown.cgst)}</span></div>
      <div><span>SGST 9%</span><span>${formatInrExact(taxBreakdown.sgst)}</span></div>
      <div class="grand"><span>Total ${record.status === 'Paid' ? 'paid' : 'amount'}</span><span>${formatInrExact(taxBreakdown.total)}</span></div>
    </div>
    <div class="footer">Amount in words: <strong>${numberToWordsInr(record.amount)}</strong>. This is a computer-generated invoice.</div>
  </div>
</body>
</html>`;
    const printWin = window.open('', '_blank', 'width=860,height=920');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(html);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => {
        printWin.print();
      }, 300);
    } else {
      window.print();
    }
  };

  const handleRefund = async () => {
    if (!record || record.status !== 'Paid') return;
    if (!confirm(`Initiate refund of ${formatInr(record.amount)} to ${record.studentName}?`)) return;
    try {
      if (record.source === 'consultation') {
        await AdminService.updateConsultation(record.rawId, { paymentStatus: 'refund_initiated' });
      } else {
        await AdminService.updateOrderStatus(record.rawId, 'refund_initiated');
      }
      setRecord((prev) => (prev ? { ...prev, status: 'Refund Initiated', invoiceNo: 'Unavailable' } : prev));
      showToast(`Refund initiated for ${record.studentName}. Waiting for Razorpay confirmation.`);
    } catch (err) {
      console.error('Failed to initiate refund:', err);
      showToast('Could not initiate refund.');
    }
  };

  const handleConfirmRefunded = async () => {
    if (!record || record.status !== 'Refund Initiated') return;
    if (!confirm(`Confirm that Razorpay has refunded ${formatInr(record.amount)} to ${record.studentName}?`)) return;
    try {
      if (record.source === 'consultation') {
        await AdminService.updateConsultation(record.rawId, { paymentStatus: 'refunded' });
      } else {
        await AdminService.updateOrderStatus(record.rawId, 'refunded');
      }
      setRecord((prev) => (prev ? { ...prev, status: 'Refunded', invoiceNo: 'Unavailable' } : prev));
      showToast(`Marked as Refunded for ${record.studentName}.`);
    } catch (err) {
      console.error('Failed to mark refunded:', err);
      showToast('Could not mark as refunded.');
    }
  };

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.5rem,0.35rem_+_0.8vw,1.75rem)] gap-[clamp(0.5rem,0.4rem_+_0.6vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
        fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif',
      }}
    >
      <AdminSidebar />

      <div className="flex-1 flex flex-col gap-5 min-w-0 max-w-[1220px] w-full mx-auto">
        {/* Top Breadcrumb Bar */}
        <header className="flex items-center justify-between gap-4 py-1">
          <div className="flex items-center gap-3 text-sm">
            <button
              type="button"
              onClick={toggleMobile}
              className="lg:hidden p-2 rounded-xl bg-white/[0.06] border border-white/10 text-[#fdd9a3] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/payments" className="text-[#b9addb] hover:text-white no-underline">
              Payments
            </Link>
            <span className="text-[#b9addb]/50">/</span>
            <span className="font-serif text-lg text-[#f7d2a0]">
              {record?.invoiceNo || 'Payment Detail'}
            </span>
          </div>
        </header>

        <Link
          to="/payments"
          className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[1.2px] text-[#b9addb] hover:text-[#fdd9a3] uppercase no-underline w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>BACK TO PAYMENTS</span>
        </Link>

        {loading ? (
          <div className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-12 text-center text-[#b9addb]">
            Loading payment details...
          </div>
        ) : !record ? (
          <div className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-12 text-center space-y-3">
            <p className="text-[#b9addb] m-0">Payment record not found.</p>
            <button
              type="button"
              onClick={() => navigate('/payments')}
              className="px-5 h-9 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-xs cursor-pointer"
            >
              Back to Payments
            </button>
          </div>
        ) : (
          <>
            {/* Hero Summary Header */}
            <section className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
              <div className="space-y-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="font-serif text-[clamp(26px,22px_+_0.8vw,32px)] font-normal text-[#f7d2a0] m-0">
                    {formatInr(record.amount)}
                  </h1>
                  <span
                    className={`px-3 py-0.5 rounded-full text-xs font-bold ${
                      record.status === 'Paid'
                        ? 'bg-[#3fd07a]/20 text-[#3fd07a]'
                        : record.status === 'Pending'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {record.status}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#b9addb] m-0">
                  {record.studentName} · {record.forTitle} · {record.dateTimeFormatted}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {record.status === 'Paid' && (
                  <button
                    type="button"
                    onClick={handleDownloadInvoice}
                    className="h-10 px-4 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download invoice</span>
                  </button>
                )}

                <a
                  href={`mailto:${record.studentEmail}?subject=${encodeURIComponent(`Invoice ${record.invoiceNo} - Diviine Infinity Numerology`)}`}
                  onClick={() => showToast(`Prepared invoice email for ${record.studentName}`)}
                  className="h-10 px-4 rounded-full border border-white/20 bg-white/[0.05] hover:bg-white/[0.1] text-[#f3eefb] text-xs font-semibold flex items-center gap-2 no-underline"
                >
                  <Mail className="w-4 h-4 text-[#fdd9a3]" />
                  <span>Email to student</span>
                </a>

                {record.status === 'Paid' && (
                  <button
                    type="button"
                    onClick={handleRefund}
                    className="h-10 px-4 rounded-full border border-red-400/35 bg-red-500/10 hover:bg-red-500/20 text-red-200 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Issue Refund</span>
                  </button>
                )}

                {record.status === 'Refund Initiated' && (
                  <button
                    type="button"
                    onClick={handleConfirmRefunded}
                    className="h-10 px-4 rounded-full border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Mark Refunded (Razorpay)</span>
                  </button>
                )}
              </div>
            </section>

            {/* 2-Column Content */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-5 items-start">
              {/* Left Column: Crisp White Paper Tax Invoice */}
              <section className="rounded-[18px] bg-white text-[#241a4a] p-6 sm:p-8 space-y-5 shadow-2xl">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#ece7f3]">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#241d54] flex items-center justify-center shrink-0 overflow-hidden border border-[#fdd9a3]/40">
                      <img
                        src="/admin-logo.jpg"
                        alt="Diviine Infinity"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                    <div>
                      <h2 className="font-serif text-[20px] text-[#241a4a] font-normal m-0 leading-tight">
                        Diviine Infinity Numerology
                      </h2>
                      <p className="text-[11.5px] text-[#6d6285] m-0 mt-1">
                        123, Green Valley Road, Indiranagar, Bengaluru 560038
                      </p>
                      <p className="text-[11.5px] text-[#6d6285] m-0 mt-0.5">
                        GSTIN 29ABCDE1234F1Z5 · support@diviineinfinity.com
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-[17px] font-bold tracking-[1.5px] text-[#241a4a] uppercase m-0">
                      TAX INVOICE
                    </p>
                    <p className="text-xs text-[#241a4a] font-bold m-0 mt-1">No. {record.invoiceNo}</p>
                    <p className="text-xs text-[#6d6285] m-0 mt-0.5">Date {record.dateFormatted}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs py-1">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold tracking-[1.5px] text-[#8a7ea3] uppercase m-0">
                      BILL TO
                    </p>
                    <p className="text-[13px] font-bold text-[#241a4a] m-0 pt-1">{record.studentName}</p>
                    <p className="text-[#5d5178] m-0">{record.studentEmail}</p>
                    <p className="text-[#5d5178] m-0">{record.studentAddress}</p>
                  </div>

                  <div className="space-y-1 sm:text-right">
                    <p className="text-[10px] font-bold tracking-[1.5px] text-[#8a7ea3] uppercase m-0">
                      PAYMENT
                    </p>
                    <p className="text-[13px] font-bold text-[#241a4a] m-0 pt-1">{record.method}</p>
                    <p className="text-[#5d5178] m-0 font-mono text-[11px]">Ref {record.paymentId}</p>
                    <p className="text-[#5d5178] m-0">Place of supply: {record.placeOfSupply}</p>
                  </div>
                </div>

                {/* Line Item Table */}
                <div className="overflow-x-auto rounded-lg border border-[#ece7f3]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#faf7f2] border-b border-[#ece7f3] text-[10px] uppercase tracking-[1.3px] text-[#8a7ea3]">
                        <th className="py-2.5 px-3.5 font-bold">Description</th>
                        <th className="py-2.5 px-3.5 font-bold">SAC</th>
                        <th className="py-2.5 px-3.5 font-bold">Qty</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="py-3.5 px-3.5">
                          <p className="font-bold text-[#241a4a] m-0">{record.forTitle}</p>
                          <p className="text-[#6d6285] text-[11px] m-0 mt-0.5">{record.forSubtitle}</p>
                        </td>
                        <td className="py-3.5 px-3.5 text-[#5d5178]">{record.sacCode}</td>
                        <td className="py-3.5 px-3.5 text-[#5d5178]">1</td>
                        <td className="py-3.5 px-3.5 text-right font-semibold text-[#241a4a]">
                          {formatInrExact(taxBreakdown.taxable)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="space-y-1.5 text-xs max-w-[260px] ml-auto pt-1">
                  <div className="flex justify-between text-[#6d6285]">
                    <span>Taxable value</span>
                    <span>{formatInrExact(taxBreakdown.taxable)}</span>
                  </div>
                  <div className="flex justify-between text-[#6d6285]">
                    <span>CGST 9%</span>
                    <span>{formatInrExact(taxBreakdown.cgst)}</span>
                  </div>
                  <div className="flex justify-between text-[#6d6285]">
                    <span>SGST 9%</span>
                    <span>{formatInrExact(taxBreakdown.sgst)}</span>
                  </div>
                  <div className="flex justify-between text-[14px] font-bold text-[#241a4a] pt-2 border-t border-[#ece7f3]">
                    <span>Total {record.status === 'Paid' ? 'paid' : 'amount'}</span>
                    <span>{formatInrExact(taxBreakdown.total)}</span>
                  </div>
                </div>

                <p className="text-[11px] text-[#8a7ea3] pt-3 border-t border-[#ece7f3] m-0">
                  Amount in words: <span className="text-[#5d5178] font-semibold">{numberToWordsInr(record.amount)}</span>. This is a computer-generated invoice.
                </p>
              </section>

              {/* Right Column: Payment + Student + Timeline */}
              <div className="flex flex-col gap-4">
                {/* Payment Breakdown Card */}
                <section className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-5 space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                    <CreditCard className="w-4 h-4 text-[#fdd9a3]" />
                    <h2 className="font-serif text-lg text-[#f7d2a0] m-0">Payment</h2>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5">
                      <p className="text-[#b9addb] text-[11px] m-0">Method</p>
                      <p className="text-white font-semibold m-0 mt-0.5 truncate">{record.method}</p>
                    </div>
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5">
                      <p className="text-[#b9addb] text-[11px] m-0">Gateway</p>
                      <p className="text-white font-semibold m-0 mt-0.5">{record.gateway}</p>
                    </div>
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5">
                      <p className="text-[#b9addb] text-[11px] m-0">Payment ID</p>
                      <p className="text-white font-mono text-[11px] m-0 mt-0.5 truncate">{record.paymentId}</p>
                    </div>
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5">
                      <p className="text-[#b9addb] text-[11px] m-0">Order ID</p>
                      <p className="text-white font-mono text-[11px] m-0 mt-0.5 truncate">{record.orderId}</p>
                    </div>
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5">
                      <p className="text-[#b9addb] text-[11px] m-0">Gateway fee</p>
                      <p className="text-white font-semibold m-0 mt-0.5">{formatInr(taxBreakdown.gatewayFee)} (2.36%)</p>
                    </div>
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5">
                      <p className="text-[#b9addb] text-[11px] m-0">You received</p>
                      <p className="text-[#fdd9a3] font-bold m-0 mt-0.5">{formatInr(taxBreakdown.youReceived)}</p>
                    </div>
                  </div>
                  <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2 text-[11px] text-[#b9addb]">
                    {record.status === 'Paid'
                      ? `Settled via ${record.gateway} (${record.dateFormatted})`
                      : record.status === 'Refunded'
                      ? 'Refund processed'
                      : 'Awaiting client payment'}
                  </div>
                </section>

                {/* Student Card */}
                <section className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-5 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-[#fdd9a3]" />
                      <h2 className="font-serif text-lg text-[#f7d2a0] m-0">Student</h2>
                    </div>
                    {record.studentId && (
                      <Link
                        to={`/students/${record.studentId}`}
                        className="text-xs font-bold text-[#fdd9a3] hover:underline flex items-center gap-1 no-underline"
                      >
                        <span>Profile</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#9a7bd6] to-[#fdd9a3] text-[#241a4a] font-bold text-sm flex items-center justify-center shrink-0">
                      {record.studentInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white m-0 truncate">{record.studentName}</p>
                      <p className="text-xs text-[#b9addb] m-0 truncate">
                        {record.studentPhone} · {record.studentEmail}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5">
                      <p className="text-[#b9addb] text-[11px] m-0">
                        {record.source === 'course' ? 'Course access' : 'Session'}
                      </p>
                      <p className="text-white font-semibold m-0 mt-0.5 truncate">
                        {record.source === 'course' ? '1 year access' : record.forTitle}
                      </p>
                    </div>
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-2.5">
                      <p className="text-[#b9addb] text-[11px] m-0">Status</p>
                      <p className="text-white font-semibold m-0 mt-0.5">{record.status}</p>
                    </div>
                  </div>
                </section>

                {/* Timeline Card */}
                <section className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-5 space-y-3">
                  <h2 className="font-serif text-lg text-[#f7d2a0] m-0 pb-2 border-b border-white/10">
                    Timeline
                  </h2>
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-[#fdd9a3] shrink-0" />
                        <p className="text-white font-medium m-0 truncate">Order created on the website</p>
                      </div>
                      <span className="text-[#b9addb] text-[11px] shrink-0">{record.dateFormatted}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            record.status === 'Paid'
                              ? 'bg-[#3fd07a]'
                              : record.status === 'Refunded'
                              ? 'bg-red-400'
                              : 'bg-amber-400'
                          }`}
                        />
                        <p className="text-white font-medium m-0 truncate">
                          {record.status === 'Paid'
                            ? `Payment authorised (${record.method})`
                            : record.status === 'Refunded'
                            ? 'Payment refunded'
                            : 'Awaiting payment'}
                        </p>
                      </div>
                      <span className="text-[#b9addb] text-[11px] shrink-0">{record.dateFormatted}</span>
                    </div>
                    {record.status === 'Paid' && (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-[#3fd07a] shrink-0" />
                          <p className="text-white font-medium m-0 truncate">
                            Invoice {record.invoiceNo} generated
                          </p>
                        </div>
                        <span className="text-[#b9addb] text-[11px] shrink-0">{record.dateFormatted}</span>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </div>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#221647] border border-[#fdd9a3]/40 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-[#3fd07a]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
