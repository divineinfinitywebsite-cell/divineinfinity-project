import React, { useEffect, useMemo, useState } from 'react';
import {
  printTaxInvoice,
  computeTaxBreakdown,
  numberToWordsInr,
  formatInrExact,
} from '../utils/invoice';
import { Link, useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { useSidebar } from '../context/SidebarContext';
import { AdminService } from '../services/admin.service';
import {
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Menu,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';

interface UnifiedTransaction {
  id: string;
  source: 'course' | 'consultation';
  dateIso: string;
  dateLabel: string;
  monthKey: string;
  monthLabel: string;
  paidBy: string;
  email: string;
  invoiceNo: string;
  forTitle: string;
  method: string;
  amount: number;
  status: 'Paid' | 'Pending' | 'Failed' | 'Refund Initiated' | 'Refunded';
  bookingId?: string;
  invoiceSnapshot?: any;
}

const PAGE_SIZE = 12;

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export const Payments: React.FC = () => {
  const { toggleMobile } = useSidebar();
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState<UnifiedTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const [categoryTab, setCategoryTab] = useState<'All' | 'Courses' | 'Consultations' | 'Refunds'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Any status' | 'Paid' | 'Pending' | 'Failed' | 'Refunded'>('Any status');
  const [periodFilter, setPeriodFilter] = useState<string>('All time');
  const [currentPage, setCurrentPage] = useState(1);

  const [activeInvoice, setActiveInvoice] = useState<UnifiedTransaction | null>(null);
  const [isCreateLinkOpen, setIsCreateLinkOpen] = useState(false);
  const [linkClientName, setLinkClientName] = useState('');
  const [linkClientEmail, setLinkClientEmail] = useState('');
  const [linkTitle, setLinkTitle] = useState('Career Consultation');
  const [linkAmount, setLinkAmount] = useState('2499');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    let active = true;
    const loadAllPayments = async () => {
      setLoading(true);
      try {
        const [ordersRes, consultationsRes] = await Promise.all([
          AdminService.getOrders().catch(() => []),
          AdminService.getConsultations().catch(() => []),
        ]);
        if (!active) return;

        const consultationReceiptIds = new Set(
          (Array.isArray(consultationsRes) ? consultationsRes : [])
            .map((c: any) => String(c.receiptId || '').trim())
            .filter(Boolean)
        );

        const mappedOrders: UnifiedTransaction[] = (Array.isArray(ordersRes) ? ordersRes : [])
          .filter((o: any) => {
            if (o.courseId) return true;
            const payId = String(o.razorpayPaymentId || o.gatewayPaymentId || '').trim();
            if (payId && consultationReceiptIds.has(payId)) return false;
            if (String(o.title || o.courseTitle || '').toLowerCase().includes('consultation')) return false;
            return true;
          })
          .map((o: any) => {
          const dt = new Date(o.createdAt || Date.now());
          const dateLabel = isNaN(dt.getTime())
            ? '—'
            : dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
          const monthKey = isNaN(dt.getTime())
            ? 'unknown'
            : `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
          const monthLabel = isNaN(dt.getTime())
            ? 'Unknown'
            : dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
          const rawStatus = String(o.status || '').toLowerCase();
          const status: UnifiedTransaction['status'] =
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
          const isConsultationOrder =
            !o.courseId &&
            String(snap?.forTitle || o.title || o.courseTitle || '')
              .toLowerCase()
              .includes('consultation');

          return {
            id: o.id,
            source: isConsultationOrder ? 'consultation' : 'course',
            dateIso: dt.toISOString(),
            dateLabel: status === 'Pending' ? '—' : snap?.dateFormatted || dateLabel,
            monthKey,
            monthLabel,
            paidBy: snap?.billedToName || o.studentName || o.user?.fullName || 'Student',
            email: snap?.billedToEmail || o.studentEmail || o.user?.email || '',
            invoiceNo:
              status === 'Paid'
                ? snap?.invoiceNo || o.invoiceNo || `INV-${String(o.id).slice(-4).toUpperCase()}`
                : 'No invoice yet',
            forTitle: snap?.forTitle || o.title || o.courseTitle || o.course?.title || 'Course Enrolment',
            method: snap?.paymentMethod || o.paymentMethod || (status === 'Pending' ? '—' : 'Razorpay'),
            amount: Number(snap?.amount ?? o.amount ?? 0),
            status,
            invoiceSnapshot: snap,
          };
        });

        const mappedConsultations: UnifiedTransaction[] = (
          Array.isArray(consultationsRes) ? consultationsRes : []
        ).map((c: any) => {
          const dt = new Date(c.createdAt || c.date || Date.now());
          const dateLabel = isNaN(dt.getTime())
            ? '—'
            : dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
          const monthKey = isNaN(dt.getTime())
            ? 'unknown'
            : `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
          const monthLabel = isNaN(dt.getTime())
            ? 'Unknown'
            : dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
          const rawPay = String(c.paymentStatus || 'paid').toLowerCase();
          const status: UnifiedTransaction['status'] =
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

          return {
            id: `cons-${c.id}`,
            source: 'consultation',
            dateIso: dt.toISOString(),
            dateLabel: status === 'Pending' ? '—' : dateLabel,
            monthKey,
            monthLabel,
            paidBy: c.studentName || c.user?.fullName || 'Client',
            email: c.user?.email || '',
            invoiceNo:
              status === 'Paid'
                ? c.receiptId || `INV-${String(c.id).slice(-4).toUpperCase()}`
                : 'No invoice yet',
            forTitle: c.type || 'Numerology Consultation',
            method: c.paymentMethod || (status === 'Pending' ? '—' : 'Razorpay'),
            amount: Number(c.amount || 0),
            status,
            bookingId: c.id,
          };
        });

        const combined = [...mappedOrders, ...mappedConsultations].sort(
          (a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
        );
        setTransactions(combined);
      } catch (err) {
        console.error('Failed to load payments:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAllPayments();
    return () => {
      active = false;
    };
  }, []);

  const periodOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of transactions) {
      if (t.monthKey !== 'unknown') map.set(t.monthKey, t.monthLabel);
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (categoryTab === 'Courses' && t.source !== 'course') return false;
      if (categoryTab === 'Consultations' && t.source !== 'consultation') return false;
      if (categoryTab === 'Refunds' && t.status !== 'Refunded' && t.status !== 'Refund Initiated') return false;

      if (statusFilter !== 'Any status' && t.status !== statusFilter) return false;
      if (periodFilter !== 'All time' && t.monthKey !== periodFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hit =
          t.paidBy.toLowerCase().includes(q) ||
          t.invoiceNo.toLowerCase().includes(q) ||
          t.forTitle.toLowerCase().includes(q) ||
          t.method.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [transactions, categoryTab, statusFilter, periodFilter, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [categoryTab, statusFilter, periodFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTransactions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredTransactions.slice(start, start + PAGE_SIZE);
  }, [filteredTransactions, safePage]);

  // Dynamic KPI Stats from PostgreSQL
  const stats = useMemo(() => {
    const collected = transactions
      .filter((t) => t.status === 'Paid')
      .reduce((sum, t) => sum + t.amount, 0);
    const paidCoursesCount = transactions.filter((t) => t.source === 'course' && t.status === 'Paid').length;
    const refundedAmount = transactions
      .filter((t) => t.status === 'Refunded')
      .reduce((sum, t) => sum + t.amount, 0);
    const refundedCount = transactions.filter((t) => t.status === 'Refunded').length;
    const pendingList = transactions.filter((t) => t.status === 'Pending');
    const pendingAmount = pendingList.reduce((sum, t) => sum + t.amount, 0);
    return {
      collected,
      paidCoursesCount,
      refundedAmount,
      refundedCount,
      pendingAmount,
      pendingCount: pendingList.length,
    };
  }, [transactions]);

  const totalShownCollected = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.status === 'Paid')
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions]
  );

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) {
      showToast('No transactions to export.');
      return;
    }
    const headers = ['Date', 'Paid By', 'Invoice', 'For', 'Method', 'Amount (INR)', 'Status'];
    const rows = filteredTransactions.map((t) => [
      t.dateLabel,
      t.paidBy,
      t.invoiceNo,
      t.forTitle,
      t.method,
      String(t.amount),
      t.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((x) => `"${x}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `divine-infinity-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredTransactions.length} transactions for accountant!`);
  };

  const handleCreatePaymentLink = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await AdminService.createConsultation({
        type: linkTitle,
        durationMins: 45,
        date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        timeSlot: '11:00 AM',
        format: 'Google Meet video call',
        studentName: linkClientName.trim() || 'Client',
        studentEmail: linkClientEmail.trim() || undefined,
        amount: Number(linkAmount) || 2499,
        paymentStatus: 'pending',
        status: 'confirmed',
      });
      const payUrl = `http://localhost:3001/consultations?pay=${created?.id || ''}`;
      setGeneratedLink(payUrl);
      navigator.clipboard?.writeText(payUrl).catch(() => {});
      showToast('Payment link created & copied to clipboard!');
    } catch (err) {
      console.error('Failed to create payment link:', err);
      showToast('Could not create payment link.');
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

      <div className="flex-1 flex flex-col gap-[clamp(1rem,0.8rem_+_0.6vw,1.25rem)] min-w-0 max-w-[1260px] w-full mx-auto">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-4 py-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleMobile}
              className="lg:hidden p-2 rounded-xl bg-white/[0.06] border border-white/10 text-[#fdd9a3] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-serif text-[clamp(20px,18px_+_0.5vw,24px)] font-normal text-[#f7d2a0] m-0">
              Payments
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-white/[0.06] border border-white/15 rounded-full px-3.5 h-9 w-64">
              <Search className="w-4 h-4 text-[#b9addb] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students, payments…"
                className="bg-transparent border-0 text-xs text-[#f3eefb] placeholder:text-[#b9addb]/60 focus:outline-none w-full"
              />
            </div>

            <button
              type="button"
              className="relative w-9 h-9 rounded-full bg-white/[0.06] border border-white/15 flex items-center justify-center text-[#b9addb] hover:text-white cursor-pointer"
              title="Pending payments"
            >
              <Bell className="w-4 h-4" />
              {stats.pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#ff6b6b] text-white text-[10px] font-bold flex items-center justify-center">
                  {stats.pendingCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Page Title & Action Buttons */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-[clamp(26px,22px_+_1vw,34px)] font-normal text-[#f7d2a0] m-0 leading-tight">
              Payments
            </h2>
            <p className="text-xs sm:text-sm text-[#b9addb] m-0 mt-1">
              Everything paid for courses and consultations, refunds and your payouts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-10 px-4 rounded-full border border-white/20 bg-white/[0.05] hover:bg-white/[0.1] text-[#f3eefb] text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#fdd9a3]" />
              <span>Export for accountant</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setGeneratedLink(null);
                setIsCreateLinkOpen(true);
              }}
              className="h-10 px-5 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Create payment link</span>
            </button>
          </div>
        </section>

        {/* 4 KPI Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* Card 1: Collected */}
          <div className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-4 flex items-center gap-3.5 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            <div className="w-11 h-11 rounded-2xl bg-[#fdd9a3]/15 border border-[#fdd9a3]/30 flex items-center justify-center text-[#fdd9a3] shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold tracking-[1.5px] text-[#b9addb] uppercase m-0">
                COLLECTED · TOTAL
              </p>
              <p className="font-serif text-[clamp(22px,20px_+_0.5vw,26px)] text-white font-normal m-0 mt-0.5 leading-tight">
                {formatInr(stats.collected)}
              </p>
              <p className="text-[11.5px] text-emerald-300 m-0 mt-0.5 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                <span>Synced from database</span>
              </p>
            </div>
          </div>

          {/* Card 2: New Enrolments */}
          <div className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-4 flex items-center gap-3.5 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            <div className="w-11 h-11 rounded-2xl bg-[#c49bff]/15 border border-[#c49bff]/30 flex items-center justify-center text-[#c49bff] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold tracking-[1.5px] text-[#b9addb] uppercase m-0">
                NEW ENROLMENTS
              </p>
              <p className="font-serif text-[clamp(22px,20px_+_0.5vw,26px)] text-white font-normal m-0 mt-0.5 leading-tight">
                {stats.paidCoursesCount}
              </p>
              <p className="text-[11.5px] text-[#b9addb] m-0 mt-0.5">courses paid in full</p>
            </div>
          </div>

          {/* Card 3: Refunds */}
          <div className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-4 flex items-center gap-3.5 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            <div className="w-11 h-11 rounded-2xl bg-red-500/15 border border-red-400/30 flex items-center justify-center text-red-300 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold tracking-[1.5px] text-[#b9addb] uppercase m-0">
                REFUNDS
              </p>
              <p className="font-serif text-[clamp(22px,20px_+_0.5vw,26px)] text-white font-normal m-0 mt-0.5 leading-tight">
                {formatInr(stats.refundedAmount)}
              </p>
              <p className="text-[11.5px] text-[#b9addb] m-0 mt-0.5">
                {stats.refundedCount === 0 ? 'none recorded' : `${stats.refundedCount} refunded`}
              </p>
            </div>
          </div>

          {/* Card 4: Pending Collection */}
          <div className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] p-4 flex items-center gap-3.5 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold tracking-[1.5px] text-[#b9addb] uppercase m-0">
                PENDING PAYMENTS
              </p>
              <p className="font-serif text-[clamp(22px,20px_+_0.5vw,26px)] text-white font-normal m-0 mt-0.5 leading-tight">
                {formatInr(stats.pendingAmount)}
              </p>
              <p className="text-[11.5px] text-[#b9addb] m-0 mt-0.5">
                {stats.pendingCount} awaiting client payment
              </p>
            </div>
          </div>
        </section>

        {/* Transactions Card */}
        <section className="rounded-[18px] border border-white/[0.12] bg-white/[0.035] shadow-[0_4px_24px_rgba(0,0,0,0.2)] overflow-hidden">
          {/* Filter Bar */}
          <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            {/* Category Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Courses', 'Consultations', 'Refunds'] as const).map((tab) => {
                const active = categoryTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCategoryTab(tab)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#fdd9a3] text-[#3a2468] font-bold'
                        : 'bg-white/[0.05] text-[#b9addb] hover:bg-white/[0.1] hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Search + Status + Period */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 bg-white/[0.06] border border-white/15 rounded-xl px-3 h-9">
                <Search className="w-3.5 h-3.5 text-[#b9addb]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Name, invoice or UPI ref"
                  className="bg-transparent border-0 text-xs text-[#f3eefb] placeholder:text-[#b9addb]/55 focus:outline-none w-40"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="h-9 px-3 rounded-xl bg-[#241748] border border-white/15 text-xs text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
              >
                <option value="Any status">Any status</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Failed">Failed</option>
                <option value="Refund Initiated">Refund Initiated</option>
                <option value="Refunded">Refunded</option>
              </select>

              <select
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
                className="h-9 px-3 rounded-xl bg-[#241748] border border-white/15 text-xs text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
              >
                <option value="All time">All time</option>
                {periodOptions.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-white/10 text-[10.5px] uppercase tracking-[1.5px] text-[#b9addb]/80 bg-white/[0.02]">
                  <th className="py-3 px-4 font-bold">Date</th>
                  <th className="py-3 px-4 font-bold">Paid by</th>
                  <th className="py-3 px-4 font-bold">For</th>
                  <th className="py-3 px-4 font-bold">Method</th>
                  <th className="py-3 px-4 font-bold">Amount</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#b9addb]">
                      Loading transactions from database...
                    </td>
                  </tr>
                ) : paginatedTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#b9addb]">
                      No transactions match the current filters.
                    </td>
                  </tr>
                ) : (
                  paginatedTransactions.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => navigate(`/payments/${t.id}`)}
                      className="hover:bg-white/[0.05] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 text-[#b9addb] whitespace-nowrap">{t.dateLabel}</td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-white m-0">{t.paidBy}</p>
                        <p className="text-[11px] text-[#b9addb]/70 m-0 mt-0.5">{t.invoiceNo}</p>
                      </td>
                      <td className="py-3.5 px-4 text-[#f3eefb]">{t.forTitle}</td>
                      <td className="py-3.5 px-4 text-[#b9addb]">{t.method}</td>
                      <td className="py-3.5 px-4 font-bold text-[#f7d2a0] whitespace-nowrap">
                        {formatInr(t.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            t.status === 'Paid'
                              ? 'bg-[#3fd07a]/20 text-[#3fd07a]'
                              : t.status === 'Pending'
                              ? 'bg-amber-500/20 text-amber-300'
                              : t.status === 'Refund Initiated'
                              ? 'bg-orange-500/20 text-orange-300'
                              : t.status === 'Refunded'
                              ? 'bg-purple-500/20 text-purple-200'
                              : 'bg-red-500/20 text-red-300'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          {t.status === 'Paid' ? (
                            <Link
                              to={`/payments/${t.id}`}
                              className="text-xs font-bold text-[#fdd9a3] hover:underline no-underline"
                            >
                              Invoice
                            </Link>
                          ) : t.bookingId && t.status === 'Pending' ? (
                            <button
                              type="button"
                              onClick={() => {
                                const url = `http://localhost:3001/consultations?pay=${t.bookingId}`;
                                navigator.clipboard?.writeText(url).catch(() => {});
                                showToast(`Copied payment link for ${t.paidBy}!`);
                              }}
                              className="text-xs font-bold text-[#fdd9a3] hover:underline bg-transparent border-0 cursor-pointer"
                            >
                              Copy link
                            </button>
                          ) : (
                            <span className="text-[#b9addb]/50">—</span>
                          )}

                          {t.bookingId && (
                            <Link
                              to={`/consultations/booking/${t.bookingId}`}
                              className="text-[#b9addb] hover:text-white p-1"
                              title="Open booking details"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Summary + Conditional Pagination */}
          <div className="p-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#b9addb]">
            <p className="m-0">
              Showing {filteredTransactions.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredTransactions.length)} of {filteredTransactions.length} transactions
            </p>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="w-8 h-8 rounded-lg border border-white/10 flex items-center justify-center disabled:opacity-40 hover:bg-white/10 text-[#fdd9a3] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs cursor-pointer ${
                      pageNum === safePage
                        ? 'bg-[#fdd9a3] text-[#3a2468] font-bold'
                        : 'hover:bg-white/10 text-[#f3eefb]'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="w-8 h-8 rounded-lg border border-white/10 flex items-center justify-center disabled:opacity-40 hover:bg-white/10 text-[#fdd9a3] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <p className="m-0">
              Total shown:{' '}
              <strong className="text-[#f7d2a0]">{formatInr(totalShownCollected)} collected</strong>
            </p>
          </div>
        </section>
      </div>

      {/* Modal: Invoice Preview (Only when payment is complete) */}
      {activeInvoice && activeInvoice.status === 'Paid' && (() => {
        const taxBreakdown = computeTaxBreakdown(activeInvoice.amount);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="w-full max-w-[680px] rounded-[18px] bg-white p-6 sm:p-8 shadow-2xl text-[#241a4a] max-h-[92vh] overflow-y-auto">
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
                    No. {activeInvoice.invoiceNo}
                  </p>
                  <p className="text-[12px] text-[#6d6285] m-0">Date {activeInvoice.dateLabel}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-5 text-[12.5px]">
                <div>
                  <p className="text-[10px] font-bold tracking-[1.2px] text-[#8a7ea3] uppercase m-0">
                    BILL TO
                  </p>
                  <p className="font-bold text-[#241a4a] m-0 mt-1">{activeInvoice.paidBy}</p>
                  <p className="text-[#6d6285] m-0">{activeInvoice.email || '—'}</p>
                  <p className="text-[#6d6285] m-0">India</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-[10px] font-bold tracking-[1.2px] text-[#8a7ea3] uppercase m-0">
                    PAYMENT
                  </p>
                  <p className="font-bold text-[#241a4a] m-0 mt-1">{activeInvoice.method}</p>
                  <p className="text-[#6d6285] m-0">Ref {activeInvoice.invoiceNo}</p>
                  <p className="text-[#6d6285] m-0">Place of supply: Karnataka</p>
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
                        <strong className="text-[#241a4a] block">{activeInvoice.forTitle}</strong>
                        <span className="text-[11.5px] text-[#6d6285]">
                          {activeInvoice.source === 'consultation' ? '1:1 Consultation' : 'Online course, 1 year access'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#4a3a5a]">999293</td>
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
                <strong className="text-[#241a4a]">{numberToWordsInr(activeInvoice.amount)}</strong>. This is a computer-generated invoice.
              </p>

              <div className="mt-5 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() =>
                    printTaxInvoice({
                      invoiceNo: activeInvoice.invoiceNo,
                      dateFormatted: activeInvoice.dateLabel,
                      studentName: activeInvoice.paidBy,
                      studentEmail: activeInvoice.email || '—',
                      studentAddress: 'India',
                      method: activeInvoice.method,
                      paymentId: activeInvoice.invoiceNo,
                      placeOfSupply: 'Karnataka',
                      forTitle: activeInvoice.forTitle,
                      forSubtitle: activeInvoice.source === 'consultation' ? '1:1 Consultation' : 'Online course, 1 year access',
                      sacCode: '999293',
                      amount: activeInvoice.amount,
                      statusLabel: 'Paid',
                    })
                  }
                  className="px-4 h-10 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-xs cursor-pointer border-0"
                >
                  Download / Print PDF
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInvoice(null)}
                  className="px-5 h-10 rounded-full border border-[#ece7f3] text-[#4a3a5a] font-bold text-xs cursor-pointer bg-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal: Create Payment Link */}
      {isCreateLinkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#1d143c] border border-[#fdd9a3]/35 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-serif text-xl text-[#f7d2a0] m-0">Create Payment Link</h3>
              <button
                type="button"
                onClick={() => setIsCreateLinkOpen(false)}
                className="text-[#b9addb] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePaymentLink} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#b9addb] mb-1">Client Name</label>
                <input
                  type="text"
                  required
                  value={linkClientName}
                  onChange={(e) => setLinkClientName(e.target.value)}
                  placeholder="e.g. Manjunath"
                  className="w-full h-9 px-3 rounded-xl bg-white/[0.06] border border-white/20 text-white focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>
              <div>
                <label className="block text-[#b9addb] mb-1">Client Email (optional)</label>
                <input
                  type="email"
                  value={linkClientEmail}
                  onChange={(e) => setLinkClientEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="w-full h-9 px-3 rounded-xl bg-white/[0.06] border border-white/20 text-white focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[#b9addb] mb-1">Service</label>
                  <input
                    type="text"
                    required
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-white/[0.06] border border-white/20 text-white focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
                <div>
                  <label className="block text-[#b9addb] mb-1">Amount (INR)</label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={linkAmount}
                    onChange={(e) => setLinkAmount(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-white/[0.06] border border-white/20 text-white focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
              </div>

              {generatedLink && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[11px]">{generatedLink}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(generatedLink).catch(() => {});
                      showToast('Copied link!');
                    }}
                    className="shrink-0 p-1 hover:text-white cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateLinkOpen(false)}
                  className="px-4 h-9 rounded-full border border-white/20 text-[#b9addb] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-5 h-9 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold cursor-pointer"
                >
                  Generate Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#221647] border border-[#fdd9a3]/40 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-[#3fd07a]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
