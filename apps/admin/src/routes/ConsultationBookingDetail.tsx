import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import { AdminService } from '../services/admin.service';
import { printTaxInvoice } from '../utils/invoice';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  HelpCircle,
  MessageSquare,
  MoreHorizontal,
  Phone,
  Sparkles,
  User,
  Video,
  X,
  CreditCard,
  List,
  Edit2,
  Plus,
} from 'lucide-react';

export const ConsultationBookingDetail: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  interface ReadingDetails {
    fullBirthName: string;
    dob: string;
    birthTime: string;
    birthPlace: string;
    partnerName: string;
    partnerDob: string;
    language: string;
    bookingFor: string;
    consultationType: string;
    receiptId: string;
  }

  const [session, setSession] = useState(() => ({
    id: id || '—',
    clientName: 'Loading...',
    clientInitials: 'ST',
    clientPhone: '',
    clientEmail: '',
    category: 'Career' as 'Career' | 'Love' | 'Marriage' | 'Business',
    day: 'MON' as 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN',
    date: '',
    fullDate: '',
    time: '',
    timeDisplay: '—',
    duration: '45 min',
    format: 'Video call',
    fee: '₹0',
    paymentStatus: 'paid' as 'paid' | 'pending' | 'refund_initiated' | 'refunded' | 'failed',
    paymentMethod: 'Razorpay',
    status: 'confirmed' as 'confirmed' | 'completed' | 'cancelled' | 'expired',
    question: 'Loading consultation details...',
    topPx: 0,
    heightPx: 41,
  }));
  const [clientUserId, setClientUserId] = useState<string | null>(null);
  const [clientStats, setClientStats] = useState<{
    clientSince: string;
    consultationsCount: number;
    totalSpent: string;
    history: Array<{ id: string; title: string; meta: string; tone: 'green' | 'gold' | 'muted' }>;
  }>({
    clientSince: '—',
    consultationsCount: 1,
    totalSpent: '₹0',
    history: [],
  });

  const [readingDetails, setReadingDetails] = useState<ReadingDetails>({
    fullBirthName: '—',
    dob: '—',
    birthTime: '—',
    birthPlace: '—',
    partnerName: 'Not applicable',
    partnerDob: 'Not applicable',
    language: 'English',
    bookingFor: 'Myself',
    consultationType: 'Numerology Consultation',
    receiptId: '—',
  });

  const bookingCode = useMemo(() => {
    if (session.id && session.id !== '—') {
      return session.id.length > 10 ? `BK-${session.id.slice(-6).toUpperCase()}` : session.id;
    }
    return '—';
  }, [session.id]);

  // Session details in state so reschedule updates it dynamically
  const [consultationDate, setConsultationDate] = useState('');
  const [consultationTime, setConsultationTime] = useState('');
  const [consultationTimeDisplay, setConsultationTimeDisplay] = useState('—');
  const [isRescheduled, setIsRescheduled] = useState(false);

  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const { countdownLabel, meetingPhase, isWithin10Mins } = useMemo<{
    countdownLabel: string;
    meetingPhase: 'upcoming' | 'in_progress' | 'ended';
    isWithin10Mins: boolean;
  }>(() => {
    if (session.status === 'cancelled') {
      return { countdownLabel: 'This consultation has been cancelled.', meetingPhase: 'ended', isWithin10Mins: true };
    }
    if (session.status === 'completed') {
      return { countdownLabel: 'This consultation has been completed.', meetingPhase: 'ended', isWithin10Mins: true };
    }
    if (!consultationDate || !consultationTime) {
      return { countdownLabel: 'Loading schedule...', meetingPhase: 'upcoming', isWithin10Mins: false };
    }

    const startPart = (String(consultationTime).split(/[–-]/)[0]?.trim() || consultationTime).replace(/\./g, '');
    const periodMatch = String(consultationTime).replace(/\./g, '').match(/\b(AM|PM)\b/i);
    const normalizedTime = /\b(AM|PM)\b/i.test(startPart)
      ? startPart
      : periodMatch
        ? `${startPart} ${periodMatch[1].toUpperCase()}`
        : startPart;

    const timeMatch = normalizedTime.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
    const dateParts = consultationDate.split('-').map(Number);
    if (!timeMatch || dateParts.length !== 3 || dateParts.some(isNaN)) {
      return {
        countdownLabel: `Scheduled for ${consultationDate} at ${consultationTime}.`,
        meetingPhase: 'upcoming',
        isWithin10Mins: false,
      };
    }

    let hour = parseInt(timeMatch[1], 10);
    const minute = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    const period = (timeMatch[3] || '').toUpperCase();
    if (period === 'PM' && hour !== 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;

    const sessionStart = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], hour, minute, 0, 0);
    const durMins = parseInt(String(session.duration).replace(/[^0-9]/g, ''), 10) || 45;
    const sessionEnd = new Date(sessionStart.getTime() + durMins * 60000);
    const diffMs = sessionStart.getTime() - nowTick;

    const endTimeStr = sessionEnd.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    if (diffMs > 0) {
      const totalMins = Math.ceil(diffMs / 60000);
      const days = Math.floor(totalMins / (60 * 24));
      const hrs = Math.floor((totalMins % (60 * 24)) / 60);
      const mins = totalMins % 60;
      const prefix = isRescheduled ? 'Rescheduled · Starts in ' : 'Starts in ';
      const text =
        days > 0
          ? `${prefix}${days}d ${hrs}h ${mins} min and gets over at ${endTimeStr}.`
          : hrs > 0
          ? `${prefix}${hrs} h ${mins} min and gets over at ${endTimeStr}.`
          : `${prefix}${mins} min and gets over at ${endTimeStr}.`;
      return { countdownLabel: text, meetingPhase: 'upcoming', isWithin10Mins: diffMs <= 10 * 60 * 1000 };
    }

    const remainingMs = sessionEnd.getTime() - nowTick;
    if (remainingMs > 0) {
      const remainingMins = Math.ceil(remainingMs / 60000);
      return {
        countdownLabel: `Session in progress (${remainingMins} min left) and gets over at ${endTimeStr}.`,
        meetingPhase: 'in_progress',
        isWithin10Mins: true,
      };
    }

    return { countdownLabel: `Session ended at ${endTimeStr}.`, meetingPhase: 'ended', isWithin10Mins: true };
  }, [consultationDate, consultationTime, session.status, session.duration, isRescheduled, nowTick]);

  const [isOptionsMenuOpen, setIsOptionsMenuOpen] = useState(false);

  const handleMarkComplete = async () => {
    setIsOptionsMenuOpen(false);
    if (session.paymentStatus !== 'paid') {
      showToast('Cannot mark as complete until payment is completed.', 'warning');
      return;
    }
    if (!notes.trim()) {
      showToast('Please fill and save the session notes before marking the meeting as complete.', 'warning');
      return;
    }
    if (!summaryNotesInput.trim()) {
      showToast('Please fill in the session summary before marking the meeting as complete.', 'warning');
      return;
    }
    if (meetingPhase !== 'ended') {
      if (!confirm('Are you sure you want to mark this meeting as complete?')) return;
    }
    const actionSteps = summaryGuidanceInput
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const payloadObj = {
      keyNumbers: summaryKeyNumbers.trim() || `${session.category} Consultation`,
      notes: summaryNotesInput.trim(),
      actionSteps:
        actionSteps.length > 0
          ? actionSteps
          : ['Follow the personalized numerology guidance discussed in your session.'],
      sentAt: new Date().toISOString(),
    };
    if (id) {
      try {
        await AdminService.updateConsultation(id, {
          status: 'completed',
          summaryWritten: JSON.stringify(payloadObj),
        });
        setSession((prev) => ({ ...prev, status: 'completed' }));
        setSummarySentAt(payloadObj.sentAt);
        const nowLabel = new Date().toLocaleString('en-GB', {
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });
        setActivities((prev) => [
          {
            id: 'act-completed',
            title: 'Meeting ended & marked as Completed',
            time: nowLabel,
            color: '#3fd07a',
          },
          ...prev.filter((a) => a.id !== 'act-completed' && a.id !== 'act-upcoming'),
        ]);
        showToast(`Consultation marked as Completed and summary sent to ${session.clientName}!`);
      } catch (err: any) {
        console.error('Failed to mark consultation completed:', err);
        showToast(err?.message || 'Could not mark consultation completed.');
      }
    } else {
      setSession((prev) => ({ ...prev, status: 'completed' }));
      setSummarySentAt(payloadObj.sentAt);
      showToast('Consultation marked as Completed!');
    }
  };

  const handleCancelBooking = async () => {
    setIsOptionsMenuOpen(false);
    if (!confirm(`Cancel consultation with ${session.clientName}?`)) return;
    setSession((prev) => ({ ...prev, status: 'cancelled' }));
    if (id) {
      try {
        await AdminService.updateConsultation(id, { status: 'cancelled' });
      } catch (err) {
        console.error('Failed to cancel consultation:', err);
      }
    }
    showToast('Consultation cancelled and slot reopened.');
  };

  // Google Meet link with DB + local persistence
  const meetStorageKey = `divine_meet_link_${id || 'default'}`;
  const [meetingUrl, setMeetingUrl] = useState('meet.google.com/new');

  useEffect(() => {
    if (!id) return;
    let active = true;
    const fetchDetail = () => {
      AdminService.getConsultationById(id)
        .then((row: any) => {
          if (!active || !row) return;
          if (row.userId) setClientUserId(String(row.userId));
          const name = row.studentName || row.user?.fullName || 'Student';
          const initials = name
            .split(' ')
            .filter(Boolean)
            .map((n: string) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase() || 'ST';
          const catRaw = String(row.type || '');
          const category: 'Career' | 'Love' | 'Marriage' | 'Business' =
            catRaw.toLowerCase().includes('love') ? 'Love'
              : catRaw.toLowerCase().includes('business') ? 'Business'
                : catRaw.toLowerCase().includes('marriage') ? 'Marriage'
                  : 'Career';

          const dt = new Date(row.date || row.createdAt || Date.now());
          const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const timeDisplay = isNaN(dt.getTime())
            ? row.timeSlot || '—'
            : `${DAY_NAMES[dt.getDay()]} ${dt.getDate()} ${MONTH_NAMES[dt.getMonth()]} · ${row.timeSlot || ''}`;

          setSession({
            id: row.id,
            clientName: name,
            clientInitials: initials,
            clientPhone: row.user?.phoneNumber || '',
            clientEmail: row.user?.email || '',
            category,
            day: 'MON',
            date: String(dt.getDate() || ''),
            fullDate: row.date || '',
            time: row.timeSlot || '',
            timeDisplay,
            duration: `${row.durationMins || 45} min`,
            format: row.format || 'Video call',
            fee: row.amount ? `₹${Number(row.amount).toLocaleString('en-IN')}` : '₹0',
            paymentStatus:
              row.paymentStatus === 'refund_initiated'
                ? 'refund_initiated'
                : row.paymentStatus === 'refunded'
                ? 'refunded'
                : row.paymentStatus === 'failed'
                ? 'failed'
                : row.paymentStatus === 'pending'
                ? 'pending'
                : 'paid',
            paymentMethod: row.paymentMethod || (row.paymentStatus === 'pending' ? 'Awaiting payment' : 'Razorpay'),
            status:
              row.status === 'completed'
                ? 'completed'
                : row.status === 'cancelled'
                ? 'cancelled'
                : row.status === 'expired'
                ? 'expired'
                : 'confirmed',
            question: row.notes && String(row.notes).trim() ? String(row.notes).trim() : 'Not provided',
            topPx: 0,
            heightPx: 41,
          });

          setConsultationDate(row.date || '');
          setConsultationTime(row.timeSlot || '');
          setConsultationTimeDisplay(timeDisplay);
          if (row.meetUrl) {
            setMeetingUrl(String(row.meetUrl).replace(/^https?:\/\//i, ''));
            setTempMeetInput(String(row.meetUrl).replace(/^https?:\/\//i, ''));
          }
          if (row.invoiceSnapshot?._meta?.adminNotes !== undefined) {
            setNotes((prev) => (prev ? prev : String(row.invoiceSnapshot._meta.adminNotes)));
          }
          if (row.summaryWritten !== undefined && row.summaryWritten !== null) {
            try {
              const parsed = JSON.parse(String(row.summaryWritten));
              if (parsed && typeof parsed === 'object') {
                if (parsed.keyNumbers) setSummaryKeyNumbers(String(parsed.keyNumbers));
                if (parsed.notes) setSummaryNotesInput(String(parsed.notes));
                if (Array.isArray(parsed.actionSteps)) {
                  setSummaryGuidanceInput(parsed.actionSteps.join('\n'));
                }
                if (parsed.sentAt) setSummarySentAt(String(parsed.sentAt));
              }
            } catch {
              // Ignore non-JSON legacy summary
            }
          }

          setReadingDetails({
            fullBirthName: row.studentName || row.user?.fullName || 'Not provided',
            dob: row.dob || row.user?.dateOfBirth || 'Not provided',
            birthTime: row.birthTime || row.user?.birthTime || 'Not provided',
            birthPlace: row.birthPlace || row.user?.city || 'Not provided',
            partnerName: row.partnerName || 'Not applicable',
            partnerDob: row.partnerDob || 'Not applicable',
            language: row.language || 'English',
            bookingFor: row.bookingFor || 'Myself',
            consultationType: row.type || 'Numerology Consultation',
            receiptId: row.receiptId || '—',
          });

          AdminService.getConsultationSettings()
            .then((settings) => {
              if (!active || !settings) return;
              const rules = (settings.bookingRules as Record<string, any>) || {};
              const enabledIds: string[] = Array.isArray(rules.enabledJoinIds) ? rules.enabledJoinIds : [];
              setJoinLinkEnabled(enabledIds.includes(row.id));
            })
            .catch(() => {});

          // Build real Activity Timeline from consultation record
          const fmtActTime = (iso?: string) => {
            if (!iso) return '—';
            const d = new Date(iso);
            if (isNaN(d.getTime())) return '—';
            return d.toLocaleString('en-GB', {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
            });
          };
          const realActivities: Array<{ id: string; title: string; time: string; color: string; isUpcoming?: boolean }> = [];
          const meta = row.invoiceSnapshot?._meta || null;
          const metaEvents: any[] = Array.isArray(meta?.events) ? meta.events : [];
          const bookedByLabel =
            meta?.bookedBy === 'admin'
              ? 'Consultation booked by Admin (Teejaswinni)'
              : 'Consultation booked by Client';

          if (row.status === 'confirmed' && row.paymentStatus === 'paid') {
            realActivities.push({
              id: 'act-upcoming',
              title: `Session scheduled for ${timeDisplay}`,
              time: 'Upcoming',
              color: '#c49bff',
              isUpcoming: true,
            });
          }

          if (meta?.rating?.stars) {
            const starsStr = '★'.repeat(meta.rating.stars) + '☆'.repeat(5 - meta.rating.stars);
            realActivities.push({
              id: 'act-rating',
              title: `Client rated ${starsStr} (${meta.rating.stars}/5)${meta.rating.comment ? ` — "${meta.rating.comment}"` : ''}`,
              time: fmtActTime(meta.rating.ratedAt),
              color: '#f2c94c',
            });
          }

          if (row.status === 'completed') {
            let summarySentIso: string | undefined;
            if (row.summaryWritten) {
              try {
                const parsedSum = JSON.parse(String(row.summaryWritten));
                if (parsedSum?.sentAt) summarySentIso = String(parsedSum.sentAt);
              } catch {
                // ignore
              }
            }
            realActivities.push({
              id: 'act-completed',
              title: 'Meeting ended & marked as Completed',
              time: fmtActTime(meta?.completedAt || summarySentIso || row.updatedAt || row.createdAt),
              color: '#3fd07a',
            });
          } else if (row.status === 'cancelled') {
            realActivities.push({
              id: 'act-cancelled',
              title: 'Consultation cancelled',
              time: fmtActTime(row.updatedAt),
              color: '#ff6b6b',
            });
          } else if (row.status === 'expired') {
            realActivities.push({
              id: 'act-expired',
              title: 'Slot expired (unpaid before start time)',
              time: fmtActTime(row.updatedAt),
              color: '#ff6b6b',
            });
          }

          // Reschedule events (newest first)
          const reschedEvents = metaEvents.filter((ev) => ev?.type === 'rescheduled').reverse();
          reschedEvents.forEach((ev, idx) => {
            realActivities.push({
              id: `act-resched-${idx}`,
              title: `Rescheduled by ${ev.by === 'admin' ? 'Admin' : 'Client'} to ${ev.date} · ${ev.timeSlot}`,
              time: fmtActTime(ev.at),
              color: '#7fb3ff',
            });
          });

          if (row.paymentStatus === 'refunded') {
            realActivities.push({
              id: 'act-refunded',
              title: `Refund of ₹${Number(row.amount || 0).toLocaleString('en-IN')} completed`,
              time: fmtActTime(row.updatedAt),
              color: '#c49bff',
            });
          } else if (row.paymentStatus === 'refund_initiated') {
            realActivities.push({
              id: 'act-refund-init',
              title: `Refund of ₹${Number(row.amount || 0).toLocaleString('en-IN')} initiated`,
              time: fmtActTime(row.updatedAt),
              color: '#f59e0b',
            });
          } else if (row.paymentStatus === 'paid') {
            realActivities.push({
              id: 'act-paid',
              title: `Payment of ₹${Number(row.amount || 0).toLocaleString('en-IN')} done (${row.paymentMethod || 'Razorpay'})`,
              time: fmtActTime(row.invoiceSnapshot?.paidAt || row.updatedAt || row.createdAt),
              color: '#3fd07a',
            });
          } else if (row.paymentStatus === 'pending') {
            realActivities.push({
              id: 'act-pending-pay',
              title: `Awaiting payment of ₹${Number(row.amount || 0).toLocaleString('en-IN')}`,
              time: 'Pending',
              color: '#fbbf24',
              isUpcoming: true,
            });
          }

          realActivities.push({
            id: 'act-booked',
            title: bookedByLabel,
            time: fmtActTime(meta?.bookedAt || row.createdAt),
            color: '#fdd9a3',
          });
          setActivities(realActivities);

          // Load real student stats & history for "About Client"
          if (row.userId) {
            Promise.all([
              AdminService.getStudentById(row.userId).catch(() => null),
              AdminService.getConsultations().catch(() => []),
            ]).then(([studentDoc, allConsults]) => {
              if (!active) return;
              if (Array.isArray(allConsults)) {
                setAllConsultationsForConflict(allConsults);
              }
              const enrollments: any[] = Array.isArray(studentDoc?.enrollments) ? studentDoc.enrollments : [];
              const orders: any[] = Array.isArray(studentDoc?.orders) ? studentDoc.orders : [];
              const studentConsults = (Array.isArray(allConsults) ? allConsults : []).filter(
                (c: any) => c.userId === row.userId && c.status !== 'expired'
              );
              const consultationReceiptIds = new Set(
                studentConsults.map((c: any) => String(c.receiptId || '').trim()).filter(Boolean)
              );
              const nonConsultPaidOrders = orders.filter((o: any) => {
                if (o.status !== 'paid' && o.status !== 'completed') return false;
                if (o.courseId) return true;
                const payId = String(o.razorpayPaymentId || o.gatewayPaymentId || '').trim();
                if (payId && consultationReceiptIds.has(payId)) return false;
                if (String(o.title || o.courseTitle || '').toLowerCase().includes('consultation')) return false;
                return true;
              });
              const paidOrdersTotal = nonConsultPaidOrders.reduce((sum: number, o: any) => sum + Number(o.amount || 0), 0);
              const paidConsultsTotal = studentConsults
                .filter((c: any) => c.paymentStatus === 'paid' || c.paymentStatus === 'refund_initiated')
                .reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0);
              const sinceDate = studentDoc?.createdAt ? new Date(studentDoc.createdAt) : null;
              const clientSince =
                sinceDate && !isNaN(sinceDate.getTime())
                  ? sinceDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
                  : '—';

              const hist: Array<{ id: string; title: string; meta: string; tone: 'green' | 'gold' | 'muted' }> = [];
              for (const c of studentConsults.slice(0, 3)) {
                const cDate = c.date
                  ? new Date(c.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
                  : '—';
                hist.push({
                  id: `hc-${c.id}`,
                  title: c.type || 'Consultation',
                  meta: `${cDate} · ${c.status}`,
                  tone: c.status === 'completed' || c.status === 'confirmed' ? 'green' : 'muted',
                });
              }
              for (const enr of enrollments.slice(0, 2)) {
                hist.push({
                  id: `he-${enr.id}`,
                  title: enr.course?.title || 'Course',
                  meta: `${Math.round(Number(enr.progressPct || 0))}% complete`,
                  tone: 'gold',
                });
              }

              setClientStats({
                clientSince,
                consultationsCount: Math.max(1, studentConsults.length),
                totalSpent: `₹${(paidOrdersTotal + paidConsultsTotal).toLocaleString('en-IN')}`,
                history: hist.slice(0, 4),
              });
            });
          }
        })
        .catch((err: unknown) => console.error('Failed to load consultation booking detail:', err));
    };

    fetchDetail();
    const poll = setInterval(fetchDetail, 10000);
    window.addEventListener('focus', fetchDetail);
    return () => {
      active = false;
      clearInterval(poll);
      window.removeEventListener('focus', fetchDetail);
    };
  }, [id]);

  const [isEditingMeetLink, setIsEditingMeetLink] = useState(false);
  const [tempMeetInput, setTempMeetInput] = useState(meetingUrl);

  const fullMeetUrl = meetingUrl.startsWith('http') ? meetingUrl : `https://${meetingUrl}`;

  // Save customized or live-generated Google Meet URL
  const handleSaveMeetLink = async (customUrl?: string) => {
    const raw = (customUrl !== undefined ? customUrl : tempMeetInput).trim();
    if (!raw) {
      showToast('Please enter a valid Google Meet link or code');
      return;
    }
    let clean = raw.replace(/^https?:\/\//i, '').replace(/\/$/, '');
    if (!clean.includes('meet.google.com') && !clean.includes('/')) {
      clean = `meet.google.com/${clean}`;
    }
    setMeetingUrl(clean);
    localStorage.setItem(meetStorageKey, clean);
    setIsEditingMeetLink(false);
    if (id) {
      try {
        await AdminService.updateConsultation(id, { meetUrl: `https://${clean}` });
      } catch (err) {
        console.error('Failed to save Meet link to DB:', err);
      }
    }
    showToast(`Google Meet link saved: ${clean}`);
  };

  // Launch official Google Meet live meeting creator
  const handleCreateOnGoogleMeet = () => {
    window.open('https://meet.google.com/new', '_blank', 'noopener,noreferrer');
    setIsEditingMeetLink(true);
    showToast('Google Meet opened in a new tab! Once created, paste your meeting link here.');
  };

  // Activity Timeline State (populated from real consultation record)
  const [activities, setActivities] = useState<
    Array<{ id: string; title: string; time: string; color: string; isUpcoming?: boolean }>
  >([]);

  // Session Notes state persisted to PostgreSQL
  const storageKey = `divine_booking_notes_${id || 'default'}`;
  const [notes, setNotes] = useState('');
  const [summaryKeyNumbers, setSummaryKeyNumbers] = useState('');
  const [summaryNotesInput, setSummaryNotesInput] = useState('');
  const [summaryGuidanceInput, setSummaryGuidanceInput] = useState('');
  const [sendingSummary, setSendingSummary] = useState(false);
  const [summarySentAt, setSummarySentAt] = useState<string | null>(null);
  const [joinLinkEnabled, setJoinLinkEnabled] = useState(false);
  const [hasJoinedMeet, setHasJoinedMeet] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem(`divine_meet_joined_${id || 'default'}`) === '1' : false
  );
  const [togglingJoinLink, setTogglingJoinLink] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'unsaved' | 'saving'>('saved');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'warning'>('success');
  const showToast = (msg: string, type: 'success' | 'warning' = 'success') => {
    setToastType(type);
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Handle private admin note change (saved explicitly via Save Notes button)
  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNotes(val);
    setSaveStatus('unsaved');
  };

  const handleSaveNotes = async () => {
    if (!notes.trim()) {
      showToast('Please write session notes before saving.', 'warning');
      return;
    }
    setSaveStatus('saving');
    localStorage.setItem(storageKey, notes);
    if (id) {
      try {
        await AdminService.updateConsultation(id, { adminNotes: notes.trim() } as any);
      } catch (err) {
        console.error('Failed to save session notes:', err);
      }
    }
    setSaveStatus('saved');
    showToast('Session notes saved!');
  };

  const [allConsultationsForConflict, setAllConsultationsForConflict] = useState<any[]>([]);
  const todayIso = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [newDate, setNewDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const [newTime, setNewTime] = useState('11:00 AM');

  // Copy Meeting Link
  const handleCopyMeetingLink = () => {
    navigator.clipboard?.writeText(fullMeetUrl);
    showToast('Meeting link copied to clipboard!');
  };

  // Helper to extract a usable WhatsApp phone number
  const getWhatsAppPhone = () => {
    let digits = (session.clientPhone || '').replace(/[^0-9]/g, '');
    if (digits.length < 10) {
      digits = '919820166000';
    } else if (!digits.startsWith('91') && digits.length === 10) {
      digits = '91' + digits;
    }
    return digits;
  };

  // Send WhatsApp Link Again
  const handleSendLinkAgain = () => {
    const phone = getWhatsAppPhone();
    const text = encodeURIComponent(
      `Namaste ${session.clientName},\n\nHere is the Google Meet link for our upcoming Divine Infinity numerology consultation (${consultationTimeDisplay}):\n\n🔗 ${fullMeetUrl}\n\nLooking forward to our session!`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
    showToast(`Opening WhatsApp to send link to ${session.clientName}...`);
  };

  // Confirm Reschedule and persist to DB + trigger WhatsApp message
  const handleConfirmReschedule = async () => {
    if (!newDate || newDate < todayIso) {
      showToast('Please select today or a future date.', 'warning');
      return;
    }
    if (!newTime) {
      showToast('Please select an available time slot.', 'warning');
      return;
    }
    if (id) {
      try {
        const wasExpiredPending = session.paymentStatus === 'pending' && (session.status === 'expired' || meetingPhase !== 'upcoming');
        await AdminService.updateConsultation(id, {
          date: newDate,
          timeSlot: newTime,
          ...(wasExpiredPending ? { status: 'confirmed' } : {}),
          ...(fullMeetUrl ? { meetUrl: fullMeetUrl } : {}),
        });
        if (wasExpiredPending) {
          setSession((prev) => ({ ...prev, status: 'confirmed' }));
          const payUrl = `http://localhost:3001/consultations?pay=${id}`;
          navigator.clipboard?.writeText(payUrl).catch(() => {});
        }
      } catch (err: any) {
        console.error('Failed to reschedule consultation:', err);
        showToast(err?.message || 'Could not reschedule consultation.', 'warning');
        return;
      }
    }
    setIsRescheduleOpen(false);

    // Format new date into readable display (e.g., Thursday, 29 Oct 2026)
    let formattedDate = newDate;
    try {
      const d = new Date(newDate + 'T00:00:00');
      formattedDate = d.toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      // fallback
    }

    const newTimeDisplay = `${formattedDate}, ${newTime}`;
    setConsultationDate(newDate);
    setConsultationTime(newTime);
    setConsultationTimeDisplay(newTimeDisplay);
    setIsRescheduled(true);

    // Prepend new activity
    const now = new Date();
    const timeStr = `Today, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    setActivities((prev) => [
      {
        id: `resched-${Date.now()}`,
        title: `Rescheduled to ${formattedDate} at ${newTime} (WhatsApp notification sent)`,
        time: timeStr,
        color: '#fdd9a3',
      },
      ...prev,
    ]);

    // Automatically trigger WhatsApp reschedule message
    const phone = getWhatsAppPhone();
    const message = `Namaste ${session.clientName},\n\nYour Divine Infinity numerology consultation has been rescheduled.\n\n📅 New Date & Time: ${formattedDate} at ${newTime}\n🔗 Google Meet Link: ${fullMeetUrl}\n📹 Format: Google Meet video call\n\nPlease let us know if this works well for you or if you need any adjustments. Looking forward to our session!`;

    const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    showToast(`Consultation rescheduled to ${formattedDate} at ${newTime}. WhatsApp notification opened!`);
  };

  // Download Invoice (only when payment is complete)
  const handleDownloadInvoice = (e: React.MouseEvent) => {
    e.preventDefault();
    if (session.paymentStatus !== 'paid') {
      showToast('Invoice is available only after payment is completed.');
      return;
    }
    const numericAmount = Number(String(session.fee || '').replace(/[^0-9.]/g, '')) || 2499;
    const snap = (session as any).invoiceSnapshot || null;
    const rawInvoice = snap?.invoiceNo || (session as any).receiptId || (session as any).invoiceNo;
    const invoiceNo =
      rawInvoice && rawInvoice !== '—' ? String(rawInvoice) : `INV-${String(session.id).slice(-6).toUpperCase()}`;
    const dateLabel =
      snap?.dateFormatted ||
      session.fullDate ||
      session.timeDisplay ||
      new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    printTaxInvoice({
      invoiceNo,
      dateFormatted: dateLabel,
      studentName: snap?.billedToName || session.clientName,
      studentEmail: snap?.billedToEmail || session.clientEmail || '—',
      studentAddress: snap?.billedToAddress || (session as any).birthPlace || 'India',
      method: snap?.paymentMethod || session.paymentMethod || 'Razorpay',
      paymentId: snap?.paymentId || invoiceNo,
      placeOfSupply: snap?.placeOfSupply || 'Karnataka',
      forTitle: snap?.forTitle || `${session.category} Consultation`,
      forSubtitle: snap?.forSubtitle || `${session.duration} · ${session.timeDisplay}`,
      sacCode: snap?.sacCode || '999293',
      amount: Number(snap?.amount ?? numericAmount),
      statusLabel: 'Paid',
    });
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
      {/* 1. Admin Sidebar Navigation */}
      <AdminSidebar />

      {/* 2. Main Page Column */}
      <div className="flex-1 flex flex-col gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.25rem)] min-w-0 max-w-[1320px] w-full mx-auto pb-16">
        {/* Top Header Bar */}
        <AdminHeader
          title="Consultations"
          breadcrumb={`Booking ${bookingCode}`}
          breadcrumbLink="/consultations"
        />

        {/* Back Link to Consultations */}
        <div>
          <Link
            to="/consultations"
            className="inline-flex items-center gap-2 text-[clamp(11px,10.5px_+_0.1vw,12.5px)] font-bold uppercase tracking-[1.5px] text-[#b9addb] hover:text-[#fdd9a3] transition-colors group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span>BACK TO CONSULTATIONS</span>
          </Link>
        </div>

        {/* Section 0: Hero Booking Card */}
        <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-[18px] shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
          {/* Left Info: Avatar + Title + Status + Countdown */}
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            {/* Initials Avatar */}
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#fdd9a3]/15 border border-[#fdd9a3]/40 text-[#fdd9a3] font-serif font-bold text-lg sm:text-xl flex items-center justify-center shrink-0 shadow-sm">
              {session.clientInitials || 'RM'}
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              {/* Name & Dynamic Status Badge */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-serif text-[clamp(20px,18px_+_0.5vw,26px)] font-normal text-[#f3eefb] m-0 leading-tight">
                  {session.clientName}
                </h1>
                {session.status === 'completed' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Consultation Completed
                  </span>
                ) : session.status === 'cancelled' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/15 text-red-300 border border-red-400/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    Cancelled
                  </span>
                ) : session.status === 'expired' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/15 text-red-300 border border-red-400/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    Slot Expired
                  </span>
                ) : session.paymentStatus === 'refunded' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-200 border border-purple-400/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-300" />
                    Refunded
                  </span>
                ) : session.paymentStatus === 'refund_initiated' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-500/20 text-orange-300 border border-orange-400/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                    Refund Initiated
                  </span>
                ) : session.paymentStatus === 'failed' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/15 text-red-300 border border-red-400/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    Payment Failed
                  </span>
                ) : session.paymentStatus === 'pending' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/35">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    Payment Pending
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#3fd07a]/15 text-[#3fd07a] border border-[#3fd07a]/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3fd07a] animate-pulse" />
                    Paid
                  </span>
                )}
              </div>

              {/* Subtitle */}
              <p className="text-[clamp(12px,11.5px_+_0.1vw,13.5px)] text-[#b9addb] m-0">
                {session.category} consultation ·{' '}
                <strong className="text-[#f7d2a0] font-bold">{consultationTimeDisplay}</strong> ·{' '}
                {session.duration} · Booking {bookingCode}
              </p>

              {/* Countdown Strip */}
              <p className="text-[clamp(11.5px,11px_+_0.1vw,12.5px)] text-[#b9addb]/80 m-0 flex items-center gap-1.5 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-[#fdd9a3] shrink-0" />
                <span>{countdownLabel}</span>
              </p>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap shrink-0 relative">
            {session.status === 'completed' ? (
              <span className="h-10 px-4 sm:px-5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold text-xs sm:text-sm flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>Completed</span>
              </span>
            ) : session.status === 'cancelled' ? (
              <span className="h-10 px-4 sm:px-5 rounded-full bg-red-500/20 border border-red-400/40 text-red-200 font-bold text-xs sm:text-sm flex items-center gap-2">
                <X className="w-4 h-4" />
                <span>Cancelled</span>
              </span>
            ) : (
              <>
                {/* Join Call (only enabled when paymentStatus === 'paid') */}
                {session.paymentStatus === 'paid' ? (
                  isWithin10Mins || joinLinkEnabled ? (
                    <a
                      href={fullMeetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        setHasJoinedMeet(true);
                        localStorage.setItem(`divine_meet_joined_${id || 'default'}`, '1');
                      }}
                      className="flex-1 sm:flex-initial h-10 px-4 sm:px-5 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-95"
                    >
                      <Video className="w-4 h-4" />
                      <span>Join</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={togglingJoinLink}
                      onClick={async () => {
                        if (!id) return;
                        if (
                          !confirm(
                            `Are you sure you want to enable the meeting call now? The meeting is scheduled on ${consultationTimeDisplay}.\n\nNote: If you enable the meet, the meeting will start in 10 minutes.`
                          )
                        ) {
                          return;
                        }
                        setTogglingJoinLink(true);
                        try {
                          const targetDate = new Date(Date.now() + 10 * 60 * 1000);
                          const istParts = new Intl.DateTimeFormat('en-CA', {
                            timeZone: 'Asia/Kolkata',
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true,
                          }).formatToParts(targetDate);
                          const getP = (t: string) => istParts.find((p) => p.type === t)?.value || '';
                          const newIsoDate = `${getP('year')}-${getP('month')}-${getP('day')}`;
                          const amPm = getP('dayPeriod').replace(/[^a-z]/gi, '').toUpperCase();
                          const newTimeSlot = `${getP('hour')}:${getP('minute')} ${amPm}`;

                          // Update consultation slot on server (enforces conflict check against other meetings)
                          await AdminService.updateConsultation(id, {
                            date: newIsoDate,
                            timeSlot: newTimeSlot,
                          });

                          // Enable student join link
                          const settings = await AdminService.getConsultationSettings().catch(() => null);
                          const rules = (settings?.bookingRules as Record<string, any>) || {};
                          const prevEnabled: string[] = Array.isArray(rules.enabledJoinIds) ? rules.enabledJoinIds : [];
                          const prevDisabled: string[] = Array.isArray(rules.disabledJoinIds) ? rules.disabledJoinIds : [];
                          await AdminService.saveConsultationSettings({
                            ...(settings || {}),
                            bookingRules: {
                              ...rules,
                              enabledJoinIds: Array.from(new Set([...prevEnabled, id])),
                              disabledJoinIds: prevDisabled.filter((x) => x !== id),
                            },
                          });

                          setConsultationDate(newIsoDate);
                          setConsultationTime(newTimeSlot);
                          const dObj = new Date(`${newIsoDate}T12:00:00`);
                          const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                          const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                          setConsultationTimeDisplay(
                            `${DAY_NAMES[dObj.getDay()]} ${dObj.getDate()} ${MONTH_NAMES[dObj.getMonth()]} · ${newTimeSlot}`
                          );
                          setJoinLinkEnabled(true);
                          showToast(`Meeting enabled for ${newTimeSlot}. Click Join when you are ready.`);
                        } catch (err: any) {
                          showToast(err?.message || 'Cannot enable early: another meeting overlaps with the new slot.', 'warning');
                        } finally {
                          setTogglingJoinLink(false);
                        }
                      }}
                      className="flex-1 sm:flex-initial h-10 px-4 sm:px-5 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-95 disabled:opacity-60"
                    >
                      <Video className="w-4 h-4" />
                      <span>{togglingJoinLink ? 'Enabling...' : 'Enable Meeting in 10 Min'}</span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Meeting can only start after payment is completed"
                    className="flex-1 sm:flex-initial h-10 px-4 sm:px-5 rounded-full bg-white/10 text-[#b9addb]/50 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 border border-white/10 cursor-not-allowed"
                  >
                    <Video className="w-4 h-4" />
                    <span>Join call</span>
                  </button>
                )}

                {/* Show Mark as Complete in hero bar only after Admin clicks Join once (always available in 3-dots menu) */}
                {hasJoinedMeet ? (
                  <button
                    type="button"
                    disabled={session.paymentStatus !== 'paid'}
                    onClick={handleMarkComplete}
                    title={session.paymentStatus !== 'paid' ? 'Complete payment before marking session complete' : 'Mark as Complete'}
                    className={`flex-1 sm:flex-initial h-10 px-4 sm:px-5 rounded-full border font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
                      session.paymentStatus !== 'paid'
                        ? 'bg-white/[0.03] border-white/10 text-[#b9addb]/40 cursor-not-allowed'
                        : 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-200 cursor-pointer active:scale-95'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>Mark as Complete</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={meetingPhase === 'in_progress'}
                    onClick={() => setIsRescheduleOpen(true)}
                    title={
                      meetingPhase === 'in_progress'
                        ? 'Cannot reschedule once the meeting has started'
                        : 'Reschedule consultation'
                    }
                    className={`flex-1 sm:flex-initial h-10 px-4 sm:px-5 rounded-full border font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
                      meetingPhase === 'in_progress'
                        ? 'border-white/10 bg-white/[0.02] text-[#b9addb]/40 cursor-not-allowed'
                        : 'border-white/20 hover:border-white/40 bg-white/[0.05] hover:bg-white/[0.1] text-[#f3eefb] cursor-pointer active:scale-95'
                    }`}
                  >
                    <Calendar className="w-4 h-4 text-[#fdd9a3]" />
                    <span>Reschedule</span>
                  </button>
                )}
              </>
            )}

            {/* Booking Options Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsOptionsMenuOpen((prev) => !prev)}
                className="w-10 h-10 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] flex items-center justify-center text-[#b9addb] hover:text-white transition-colors cursor-pointer shrink-0"
                title="Booking options"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {isOptionsMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl bg-[#221647] border border-white/15 shadow-2xl py-1.5 z-40 text-xs">
                  <button
                    type="button"
                    disabled={meetingPhase !== 'upcoming' || session.status !== 'confirmed'}
                    onClick={() => {
                      setIsOptionsMenuOpen(false);
                      setIsRescheduleOpen(true);
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-[#f3eefb] hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#fdd9a3]" />
                    <span>Reschedule booking</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsOptionsMenuOpen(false);
                      handleCopyMeetingLink();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-[#f3eefb] hover:bg-white/10 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#fdd9a3]" />
                    <span>Copy Meet link</span>
                  </button>

                  {session.status !== 'completed' && session.status !== 'cancelled' && session.status !== 'expired' && (
                    <button
                      type="button"
                      disabled={session.paymentStatus !== 'paid'}
                      onClick={handleMarkComplete}
                      title={session.paymentStatus !== 'paid' ? 'Available after payment is completed' : 'Mark as Complete'}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-emerald-300 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark as Complete</span>
                    </button>
                  )}

                  {session.status !== 'cancelled' && session.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={handleCancelBooking}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-red-300 hover:bg-red-500/15 cursor-pointer border-t border-white/10 mt-1 pt-2"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel booking</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2-Column Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4 sm:gap-5 items-start">
          {/* LEFT COLUMN: Question & Details + Session Notes */}
          <div className="flex flex-col gap-4 sm:gap-5 min-w-0">
            {/* Section 1: Their question & DETAILS FOR THE READING */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              {/* Header */}
              <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </span>
                <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                  Their question
                </h2>
              </div>

              {/* Quote Block */}
              <p className="text-[clamp(13px,12.5px_+_0.15vw,14.5px)] text-[#f3eefb] m-0 italic bg-white/[0.03] p-3.5 sm:p-4 rounded-xl border border-white/5 leading-relaxed">
                {session.question || 'Not provided'}
              </p>

              {/* Subheading: DETAILS FOR THE READING */}
              <p className="text-[11px] font-bold uppercase tracking-[2px] text-[#b9addb]/70 pt-2 border-t border-white/10 m-0">
                DETAILS FOR THE READING
              </p>

              {/* 6-Grid Detail Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {/* 1. Full birth name */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Full birth name</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0 truncate">{readingDetails.fullBirthName}</p>
                </div>

                {/* 2. Date of birth */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Date of birth</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0">{readingDetails.dob}</p>
                </div>

                {/* 3. Time of birth */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Time of birth</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0">{readingDetails.birthTime}</p>
                </div>

                {/* 4. Place of birth */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Place of birth</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0 truncate">{readingDetails.birthPlace}</p>
                </div>

                {/* 5. Partner's name */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Partner’s name</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0 truncate">{readingDetails.partnerName}</p>
                </div>

                {/* 6. Partner's date of birth */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-0.5">
                  <p className="text-[11.5px] text-[#b9addb] m-0">Partner’s date of birth</p>
                  <p className="text-[13.5px] font-semibold text-[#f3eefb] m-0">{readingDetails.partnerDob}</p>
                </div>
              </div>

              {/* Consultation Metadata Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#7fb3ff]/15 text-[#7fb3ff] border border-[#7fb3ff]/30">
                  {readingDetails.consultationType}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#c49bff]/15 text-[#c49bff] border border-[#c49bff]/30">
                  For: {readingDetails.bookingFor}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#fdd9a3]/15 text-[#fdd9a3] border border-[#fdd9a3]/30">
                  {readingDetails.language}
                </span>
              </div>
            </section>

            {/* Section 2: Session Notes */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              {/* Header */}
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                    <FileText className="w-4 h-4" />
                  </span>
                  <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                    Session notes
                  </h2>
                </div>
                {/* Save status (single checkmark, no duplicate) */}
                <span
                  className={`text-xs font-semibold flex items-center gap-1 transition-opacity ${
                    saveStatus === 'saved'
                      ? 'text-[#3fd07a]'
                      : saveStatus === 'unsaved'
                      ? 'text-amber-300'
                      : 'text-[#fdd9a3] opacity-80'
                  }`}
                >
                  {saveStatus === 'saved' && <Check className="w-3.5 h-3.5" />}
                  <span>
                    {saveStatus === 'saved'
                      ? 'Saved'
                      : saveStatus === 'unsaved'
                      ? 'Unsaved changes'
                      : 'Saving...'}
                  </span>
                </span>
              </div>

              <p className="text-xs text-[#b9addb]/75 m-0 -mt-1">
                Private. Only admins see these. Fill and save before marking the meeting as complete.
              </p>

              {/* Textarea Editor */}
              <div className="flex flex-col gap-2.5">
                <label className="text-xs text-[#b9addb] font-medium sr-only">Session notes</label>
                <textarea
                  value={notes}
                  onChange={handleNotesChange}
                  rows={4}
                  placeholder="Add private observations, chart interpretations, or remedy recommendations..."
                  className="w-full min-h-[110px] p-3 sm:p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.12] text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] transition-colors leading-relaxed resize-y placeholder-[#b9addb]/40"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={saveStatus === 'saving'}
                    onClick={handleSaveNotes}
                    className="h-8 px-4 rounded-full bg-[#fdd9a3] hover:bg-[#f5cb8d] text-[#1d143c] font-bold text-xs cursor-pointer border-0 transition-colors disabled:opacity-50"
                  >
                    {saveStatus === 'saving' ? 'Saving...' : 'Save Notes'}
                  </button>
                </div>
              </div>
            </section>

            {/* Section 2B: Session Summary & Recommended Guidance (fill before completing; send once completed) */}
            {session.paymentStatus === 'paid' && session.status !== 'cancelled' && session.status !== 'expired' && (
              <section className="bg-white/[0.035] border border-[#fdd9a3]/25 rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                      Send Summary to {session.clientName.split(' ')[0]}
                    </h2>
                  </div>
                  {summarySentAt && (
                    <span className="text-[11px] font-semibold text-[#3fd07a] flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Sent to student</span>
                    </span>
                  )}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!id) return;
                    if (session.status !== 'completed') {
                      showToast('Please mark the consultation as complete before sending the summary.');
                      return;
                    }
                    if (!summaryNotesInput.trim()) {
                      showToast('Session summary cannot be empty before sending.', 'warning');
                      return;
                    }
                    setSendingSummary(true);
                    const actionSteps = summaryGuidanceInput
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean);
                    const payloadObj = {
                      keyNumbers: summaryKeyNumbers.trim() || `${session.category} Consultation`,
                      notes: summaryNotesInput.trim(),
                      actionSteps:
                        actionSteps.length > 0
                          ? actionSteps
                          : ['Follow the personalized numerology guidance discussed in your session.'],
                      sentAt: new Date().toISOString(),
                    };
                    try {
                      await AdminService.updateConsultation(id, {
                        summaryWritten: JSON.stringify(payloadObj),
                      });
                      setSummarySentAt(payloadObj.sentAt);
                      showToast(`Session summary sent to ${session.clientName}!`);
                    } catch (err) {
                      console.error('Failed to send summary:', err);
                      showToast('Could not send summary. Please try again.');
                    } finally {
                      setSendingSummary(false);
                    }
                  }}
                  className="flex flex-col gap-3"
                >
                  <div>
                    <label className="text-xs text-[#b9addb] font-semibold block mb-1">
                      Key Numbers / Highlight Badge
                    </label>
                    <input
                      type="text"
                      value={summaryKeyNumbers}
                      onChange={(e) => setSummaryKeyNumbers(e.target.value)}
                      placeholder="e.g. Life Path 7 · Destiny 5 · Personal Year 9"
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.12] text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] placeholder-[#b9addb]/40"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-[#b9addb] font-semibold block mb-1">
                      Session Summary
                    </label>
                    <textarea
                      value={summaryNotesInput}
                      onChange={(e) => setSummaryNotesInput(e.target.value)}
                      rows={3}
                      placeholder="Write a warm summary of what you covered in the call..."
                      className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/[0.12] text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] placeholder-[#b9addb]/40 resize-y"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-[#b9addb] font-semibold block mb-1">
                      Recommended Guidance (one point per line)
                    </label>
                    <textarea
                      value={summaryGuidanceInput}
                      onChange={(e) => setSummaryGuidanceInput(e.target.value)}
                      rows={3}
                      placeholder={"Wear yellow on Thursdays\nPractice 10-minute morning meditation"}
                      className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/[0.12] text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] placeholder-[#b9addb]/40 resize-y"
                    />
                  </div>

                  <div className="flex items-center justify-end">
                    {session.status !== 'completed' ? (
                      <p className="text-xs text-[#b9addb] italic m-0">
                        Summary will be sent automatically to {session.clientName.split(' ')[0]} when you click <strong>Mark as Complete</strong>.
                      </p>
                    ) : (
                      <button
                        type="submit"
                        disabled={sendingSummary}
                        className="h-9 px-5 rounded-full bg-[#fdd9a3] hover:bg-[#f5cb8d] text-[#1d143c] font-bold text-xs cursor-pointer border-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {sendingSummary ? 'Sending...' : summarySentAt ? 'Update & Resend Summary' : 'Send Summary to Student'}
                      </button>
                    )}
                  </div>
                </form>
              </section>
            )}
          </div>

          {/* RIGHT COLUMN: Meeting + Payment + About Client + Activity */}
          <div className="flex flex-col gap-4 sm:gap-5 min-w-0">
            {/* Section 3: Meeting Card (hidden once completed, cancelled, or expired) */}
            {session.status !== 'completed' && session.status !== 'cancelled' && session.status !== 'expired' && (
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              {session.paymentStatus !== 'paid' && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-[11.5px] text-amber-200">
                  Payment is pending. Meeting link &amp; Join call controls unlock once payment is completed.
                </div>
              )}
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                    <Video className="w-4 h-4" />
                  </span>
                  <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                    Meeting
                  </h2>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Create Live Room on Google Meet */}
                  <button
                    type="button"
                    onClick={handleCreateOnGoogleMeet}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-[#fdd9a3] hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                    title="Open Google Meet to create an official live meeting room"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#fdd9a3]" />
                    <span>Create on Google</span>
                  </button>

                  {/* Edit link button */}
                  {!isEditingMeetLink && (
                    <button
                      type="button"
                      onClick={() => {
                        setTempMeetInput(meetingUrl);
                        setIsEditingMeetLink(true);
                      }}
                      className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-[#b9addb] hover:text-[#fdd9a3] transition-colors cursor-pointer"
                      title="Edit or paste your Google Meet link"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Meeting Link Box (Display or Edit mode) */}
              {isEditingMeetLink ? (
                <div className="bg-white/[0.06] border border-[#fdd9a3]/40 rounded-xl p-3 flex flex-col gap-2">
                  <label className="text-[11.5px] text-[#b9addb] font-medium">
                    Paste your working Google Meet link / code:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tempMeetInput}
                      onChange={(e) => setTempMeetInput(e.target.value)}
                      placeholder="meet.google.com/xxx-yyyy-zzz"
                      className="flex-1 h-9 px-3 rounded-lg bg-black/40 border border-white/20 text-xs font-mono text-[#fdd9a3] focus:outline-none focus:border-[#fdd9a3]"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveMeetLink()}
                      className="h-9 px-3.5 rounded-lg bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-xs shadow-sm transition-all cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTempMeetInput(meetingUrl);
                        setIsEditingMeetLink(false);
                      }}
                      className="h-9 px-2.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs text-[#b9addb] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#b9addb]/80 pt-1 border-t border-white/5">
                    <span>Need a new meeting on Google?</span>
                    <button
                      type="button"
                      onClick={handleCreateOnGoogleMeet}
                      className="text-[#fdd9a3] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <span>Open meet.google.com/new</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white/[0.05] border border-white/10 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <a
                    href={fullMeetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs sm:text-[12.5px] text-[#fdd9a3] hover:underline truncate"
                    title="Open working Google Meet call"
                  >
                    {meetingUrl}
                  </a>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyMeetingLink}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-[#b9addb] hover:text-white transition-colors cursor-pointer"
                      title="Copy meeting link"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTempMeetInput(meetingUrl);
                        setIsEditingMeetLink(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-[#b9addb] hover:text-[#fdd9a3] transition-colors cursor-pointer"
                      title="Edit meeting link"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={fullMeetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg hover:bg-white/10 text-[#b9addb] hover:text-white transition-colors cursor-pointer"
                      title="Open Google Meet in new tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}

              {/* Format & Reminder 2-column info */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Format</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5 truncate">Google Meet video call</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Reminder</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5 truncate">WhatsApp, 1 hour before</p>
                </div>
              </div>

              {/* Send link again button with authentic WhatsApp icon */}
              <button
                type="button"
                onClick={handleSendLinkAgain}
                className="w-full h-9 rounded-full border border-[#25D366]/30 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-xs font-semibold text-[#f3eefb] flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-95 shadow-sm"
              >
                <svg
                  className="w-4 h-4 text-[#25D366] fill-current shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.28-2.42 5.84a8.18 8.18 0 0 1-5.82 2.41h-.01c-1.42 0-2.82-.37-4.04-1.08l-.29-.17-3.03.8 0.81-2.96-.19-.3a8.19 8.19 0 0 1-1.28-4.54c0-4.54 3.7-8.24 8.24-8.24zm-3.57 4.14c-.2 0-.43.08-.66.33-.23.25-.87.85-.87 2.08 0 1.22.89 2.41 1.02 2.58.12.17 1.76 2.68 4.25 3.76.59.26 1.06.41 1.42.53.6.19 1.14.16 1.57.1.48-.07 1.48-.6 1.69-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.17-.48-.29-.26-.12-1.48-.73-1.71-.81-.23-.08-.39-.12-.56.12-.17.25-.66.81-.81.98-.15.17-.3.19-.55.07-.26-.12-1.08-.4-2.06-1.27-.76-.68-1.28-1.51-1.43-1.77-.15-.25-.02-.39.11-.51.11-.11.26-.3.39-.45.12-.15.17-.26.26-.43.08-.17.04-.32-.02-.45-.06-.12-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43-.14-.01-.31-.01-.48-.01z" />
                </svg>
                <span>Send link again</span>
              </button>

              <button
                type="button"
                disabled={togglingJoinLink || session.paymentStatus !== 'paid'}
                title={session.paymentStatus !== 'paid' ? 'Available once payment is completed' : undefined}
                onClick={async () => {
                  if (!id) return;
                  const nextEnabled = !joinLinkEnabled;
                  if (nextEnabled && !isWithin10Mins) {
                    if (
                      !confirm(
                        `Are you sure you want to enable the meeting call now? The meeting is scheduled on ${consultationTimeDisplay}.\n\nNote: If you enable the meet, the meeting will start in 10 minutes.`
                      )
                    ) {
                      return;
                    }
                  }
                  setTogglingJoinLink(true);
                  try {
                    let rescheduledSlotLabel: string | null = null;
                    if (nextEnabled && !isWithin10Mins) {
                      const targetDate = new Date(Date.now() + 10 * 60 * 1000);
                      const istParts = new Intl.DateTimeFormat('en-CA', {
                        timeZone: 'Asia/Kolkata',
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                      }).formatToParts(targetDate);
                      const getP = (t: string) => istParts.find((p) => p.type === t)?.value || '';
                      const newIsoDate = `${getP('year')}-${getP('month')}-${getP('day')}`;
                      const amPm = getP('dayPeriod').replace(/[^a-z]/gi, '').toUpperCase();
                      const newTimeSlot = `${getP('hour')}:${getP('minute')} ${amPm}`;

                      await AdminService.updateConsultation(id, {
                        date: newIsoDate,
                        timeSlot: newTimeSlot,
                      });

                      setConsultationDate(newIsoDate);
                      setConsultationTime(newTimeSlot);
                      const dObj = new Date(`${newIsoDate}T12:00:00`);
                      const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                      const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                      setConsultationTimeDisplay(
                        `${DAY_NAMES[dObj.getDay()]} ${dObj.getDate()} ${MONTH_NAMES[dObj.getMonth()]} · ${newTimeSlot}`
                      );
                      rescheduledSlotLabel = newTimeSlot;
                    }

                    const settings = await AdminService.getConsultationSettings().catch(() => null);
                    const rules = (settings?.bookingRules as Record<string, any>) || {};
                    const prevEnabled: string[] = Array.isArray(rules.enabledJoinIds) ? rules.enabledJoinIds : [];
                    const prevDisabled: string[] = Array.isArray(rules.disabledJoinIds) ? rules.disabledJoinIds : [];
                    const enabledJoinIds = nextEnabled
                      ? Array.from(new Set([...prevEnabled, id]))
                      : prevEnabled.filter((x) => x !== id);
                    const disabledJoinIds = nextEnabled
                      ? prevDisabled.filter((x) => x !== id)
                      : Array.from(new Set([...prevDisabled, id]));

                    await AdminService.saveConsultationSettings({
                      ...(settings || {}),
                      bookingRules: {
                        ...rules,
                        enabledJoinIds,
                        disabledJoinIds,
                      },
                    });
                    setJoinLinkEnabled(nextEnabled);
                    showToast(
                      nextEnabled
                        ? rescheduledSlotLabel
                          ? `Join call link enabled & meeting rescheduled to ${rescheduledSlotLabel}!`
                          : 'Join call link enabled for client!'
                        : 'Join call link disabled for client.'
                    );
                  } catch (err: any) {
                    console.error('Failed to toggle join call link:', err);
                    showToast(
                      err?.message || 'Cannot enable early: another meeting overlaps with the new slot.',
                      'warning'
                    );
                  } finally {
                    setTogglingJoinLink(false);
                  }
                }}
                className={`w-full h-9 rounded-full border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-95 shadow-sm ${
                  joinLinkEnabled
                    ? 'border-red-400/40 bg-red-500/15 hover:bg-red-500/25 text-red-200'
                    : 'border-[#fdd9a3]/45 bg-[#fdd9a3]/15 hover:bg-[#fdd9a3]/25 text-[#fdd9a3]'
                }`}
              >
                <Video className="w-3.5 h-3.5 shrink-0" />
                <span>{joinLinkEnabled ? 'Disable Join Call Link' : 'Enable Join Call Link'}</span>
              </button>
            </section>
            )}

            {/* Section 4: Payment Card (hidden once consultation is completed) */}
            {session.status !== 'completed' && (
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                  <CreditCard className="w-4 h-4" />
                </span>
                <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                  Payment
                </h2>
              </div>

              {/* 4-Grid Payment Info */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Amount</p>
                  <p className="text-sm font-bold text-[#f3eefb] m-0 mt-0.5">{session.fee || '₹2,499'}</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Method</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5 truncate">
                    {session.paymentMethod || 'Razorpay'}
                  </p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Invoice</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5 truncate">
                    {readingDetails.receiptId && readingDetails.receiptId !== '—'
                      ? readingDetails.receiptId
                      : session.paymentStatus === 'pending'
                      ? 'Pending'
                      : '—'}
                  </p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Status</p>
                  <p className="m-0 mt-0.5">
                    {session.paymentStatus === 'refund_initiated' ? (
                      <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-orange-500/20 text-orange-300">
                        Refund Initiated
                      </span>
                    ) : session.paymentStatus === 'refunded' ? (
                      <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-purple-500/20 text-purple-200">
                        Refunded
                      </span>
                    ) : session.paymentStatus === 'failed' ? (
                      <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-red-500/20 text-red-300">
                        Failed
                      </span>
                    ) : session.paymentStatus === 'pending' ? (
                      <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-amber-500/20 text-amber-300">
                        Pending
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-[#3fd07a]/20 text-[#3fd07a]">
                        Paid
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Payment Status Actions (Expired Unpaid -> Schedule New Time / Drop; Active Pending -> Mark as Paid; Paid -> Refund/Invoice) */}
              <div className="flex flex-col gap-2">
                {session.paymentStatus === 'pending' &&
                (session.status === 'expired' || meetingPhase !== 'upcoming') ? (
                  <>
                    <div className="rounded-xl bg-red-500/10 border border-red-400/30 px-3 py-2 text-[11.5px] text-red-200">
                      Slot expired before payment was completed by the client.
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRescheduleOpen(true)}
                      className="w-full h-9 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Schedule New Time &amp; Send Payment Request</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Drop this expired meeting with ${session.clientName}?`)) return;
                        if (id) {
                          try {
                            await AdminService.updateConsultation(id, { status: 'cancelled' });
                          } catch (err) {
                            console.error('Failed to drop expired meeting:', err);
                          }
                        }
                        showToast('Expired consultation dropped.');
                        navigate('/consultations');
                      }}
                      className="w-full h-9 rounded-full border border-red-400/35 bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Drop This Meet</span>
                    </button>
                  </>
                ) : session.paymentStatus === 'pending' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirm('Are you sure the payment is done?')) return;
                      const chosenMethod = 'Paid to Admin';
                      setSession((prev) => ({
                        ...prev,
                        paymentStatus: 'paid',
                        paymentMethod: chosenMethod,
                      }));
                      if (id) {
                        AdminService.updateConsultation(id, {
                          paymentStatus: 'paid',
                          paymentMethod: chosenMethod,
                        })
                          .then(() => showToast(`Marked as Paid (${chosenMethod})!`))
                          .catch((err) => console.error('Failed to mark paid:', err));
                      }
                    }}
                    className="w-full h-9 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-bold text-emerald-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark as Paid</span>
                  </button>
                )}

                {session.paymentStatus === 'paid' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirm(`Initiate refund of ${session.fee} for ${session.clientName}?`)) return;
                      setSession((prev) => ({ ...prev, paymentStatus: 'refund_initiated' }));
                      if (id) {
                        AdminService.updateConsultation(id, { paymentStatus: 'refund_initiated' })
                          .then(() => showToast(`Refund initiated for ${session.clientName}.`))
                          .catch((err) => console.error('Failed to initiate refund:', err));
                      }
                    }}
                    className="w-full h-9 rounded-full border border-red-400/35 bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Issue Refund</span>
                  </button>
                )}

                {session.paymentStatus === 'refund_initiated' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirm(`Confirm Razorpay has refunded ${session.fee} to ${session.clientName}?`)) return;
                      const refundedAmt = Number(String(session.fee || '').replace(/[^0-9.]/g, '')) || 0;
                      setSession((prev) => ({
                        ...prev,
                        paymentStatus: 'refunded',
                        status: prev.status === 'completed' ? 'completed' : 'cancelled',
                      }));
                      setClientStats((prev) => {
                        const currentTotal = Number(String(prev.totalSpent || '').replace(/[^0-9.]/g, '')) || 0;
                        const nextTotal = Math.max(0, currentTotal - refundedAmt);
                        return { ...prev, totalSpent: `₹${nextTotal.toLocaleString('en-IN')}` };
                      });
                      if (id) {
                        AdminService.updateConsultation(id, { paymentStatus: 'refunded' })
                          .then(() => showToast(`Marked as Refunded for ${session.clientName}.`))
                          .catch((err) => console.error('Failed to mark refunded:', err));
                      }
                    }}
                    className="w-full h-9 rounded-full border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-xs font-semibold text-emerald-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Refunded (Razorpay)</span>
                  </button>
                )}

                {session.paymentStatus === 'paid' && (
                  <button
                    type="button"
                    onClick={handleDownloadInvoice}
                    className="w-full h-9 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-semibold text-[#f3eefb] flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-95"
                  >
                    <Download className="w-3.5 h-3.5 text-[#fdd9a3]" />
                    <span>Download invoice</span>
                  </button>
                )}
              </div>
            </section>
            )}

            {/* Section 5: About Client Card */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                  <User className="w-4 h-4" />
                </span>
                <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                  About {session.clientName.split(' ')[0]}
                </h2>
              </div>

              {/* 4-Grid Client Summary */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Phone</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5 truncate">{session.clientPhone || 'Not provided'}</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Client since</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5">{clientStats.clientSince}</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Consultations</p>
                  <p className="text-[#f3eefb] font-semibold m-0 mt-0.5">{clientStats.consultationsCount}</p>
                </div>
                <div className="bg-white/[0.025] p-2.5 rounded-lg border border-white/5">
                  <p className="text-[#b9addb] m-0">Total spent</p>
                  <p className="text-[#f7d2a0] font-bold m-0 mt-0.5">{clientStats.totalSpent}</p>
                </div>
              </div>

              {/* Mini History */}
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
                <p className="text-xs font-semibold text-[#b9addb] m-0">History</p>
                {clientStats.history.length === 0 ? (
                  <p className="text-xs text-[#b9addb]/70 m-0 pt-1 border-t border-white/5">
                    No prior history yet.
                  </p>
                ) : (
                  clientStats.history.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs pt-1 border-t border-white/5 gap-2">
                      <span className="text-[#f3eefb] font-medium truncate">{item.title}</span>
                      <span
                        className={`text-[11px] shrink-0 capitalize ${
                          item.tone === 'green'
                            ? 'text-[#3fd07a]'
                            : item.tone === 'gold'
                            ? 'text-[#fdd9a3]'
                            : 'text-[#b9addb]'
                        }`}
                      >
                        {item.meta}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Link to full profile */}
              <div className="flex justify-end pt-0.5">
                <Link
                  to={clientUserId ? `/students/${clientUserId}` : '/students'}
                  className="text-xs font-semibold text-[#fdd9a3] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>View full profile</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </section>

            {/* Section 6: Activity Timeline Card (always visible to show booking, payment, reschedule, completion & rating) */}
            <section className="bg-white/[0.035] border border-white/[0.12] rounded-[14px] p-4 sm:p-5 flex flex-col gap-3.5 shadow-sm">
              <div className="flex items-center gap-2 pb-1 border-b border-white/10">
                <span className="w-7 h-7 rounded-lg bg-white/[0.08] flex items-center justify-center text-[#fdd9a3] shrink-0">
                  <List className="w-4 h-4" />
                </span>
                <h2 className="font-serif text-[clamp(16px,15px_+_0.3vw,19px)] font-normal text-[#f7d2a0] m-0">
                  Activity
                </h2>
              </div>

              {/* Ordered Timeline */}
              <ol className="relative border-l border-white/15 ml-3 space-y-4 py-1">
                {activities.map((act) => (
                  <li key={act.id} className="ml-4 relative">
                    <span
                      className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border border-[#241a4a] ${act.isUpcoming ? 'animate-pulse' : ''
                        }`}
                      style={{ backgroundColor: act.color }}
                    />
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <span className="text-xs font-semibold text-[#f3eefb]">{act.title}</span>
                      {act.isUpcoming && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#c49bff]/20 text-[#c49bff]">
                          Upcoming
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#b9addb]">{act.time}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </div>

      {/* Reschedule Modal */}
      {isRescheduleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl bg-[#1e153e] border border-[#fdd9a3]/30 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="font-serif text-lg text-[#f7d2a0] m-0">Reschedule Consultation</h3>
              <button
                type="button"
                onClick={() => setIsRescheduleOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-[#b9addb]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#b9addb] m-0">
              Select a new date and time slot for <strong>{session.clientName}</strong>. A WhatsApp notification will
              be automatically opened with the updated meeting details.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-[#b9addb] block mb-1">New Date</label>
                <input
                  type="date"
                  min={todayIso}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] [color-scheme:dark]"
                />
              </div>

              <div>
                <label className="text-xs text-[#b9addb] block mb-1">New Time Slot (Synced)</label>
                {(() => {
                  const candidateSlots = [
                    '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
                    '12:00 PM', '12:30 PM', '1:00 PM', '2:00 PM', '2:30 PM', '3:00 PM',
                    '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM', '6:00 PM',
                    '6:30 PM', '7:00 PM',
                  ];
                  const toMin = (t: string) => {
                    const part = String(t || '').split(/[–-]/)[0]?.trim() || '';
                    const m = part.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
                    if (!m) return null;
                    let h = Number(m[1]);
                    const mn = Number(m[2]);
                    const p = m[3].toUpperCase();
                    if (p === 'PM' && h !== 12) h += 12;
                    if (p === 'AM' && h === 12) h = 0;
                    return h * 60 + mn;
                  };
                  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
                  const durMins = parseInt(String(session.duration).replace(/[^0-9]/g, ''), 10) || 45;
                  const sameDayActive = allConsultationsForConflict.filter(
                    (c: any) =>
                      c.id !== id &&
                      c.date === newDate &&
                      c.status !== 'cancelled' &&
                      c.status !== 'completed' &&
                      c.status !== 'expired'
                  );
                  const availableSlots = candidateSlots.filter((slot) => {
                    const sm = toMin(slot);
                    if (sm === null) return false;
                    if (newDate === todayIso && sm <= nowMin) return false;
                    const em = sm + durMins;
                    return !sameDayActive.some((c: any) => {
                      const cs = toMin(c.timeSlot);
                      if (cs === null) return false;
                      const ce = cs + (Number(c.durationMins) || 45);
                      return sm < ce && em > cs;
                    });
                  });
                  const activeVal = availableSlots.includes(newTime) ? newTime : availableSlots[0] || '';
                  return (
                    <select
                      value={activeVal}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#241748] border border-white/15 text-sm text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                    >
                      {availableSlots.length === 0 ? (
                        <option value="">No available slots on this date</option>
                      ) : (
                        availableSlots.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))
                      )}
                    </select>
                  );
                })()}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-[#b9addb]">Google Meet Link</label>
                  <button
                    type="button"
                    onClick={handleCreateOnGoogleMeet}
                    className="text-[11px] text-[#fdd9a3] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <span>Create on Google</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                <input
                  type="text"
                  value={meetingUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMeetingUrl(val);
                    localStorage.setItem(meetStorageKey, val);
                  }}
                  placeholder="meet.google.com/xxx-yyyy-zzz"
                  className="w-full h-10 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-mono text-[#fdd9a3] focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setIsRescheduleOpen(false)}
                className="px-4 py-2 rounded-full border border-white/20 text-xs text-[#b9addb] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReschedule}
                className="px-5 py-2 rounded-full bg-[#fdd9a3] hover:bg-[#ffe3b8] text-[#3a2468] font-bold text-xs shadow-md transition-all cursor-pointer active:scale-95 flex items-center gap-1.5"
              >
                <svg
                  className="w-3.5 h-3.5 text-[#25D366] fill-current shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.28-2.42 5.84a8.18 8.18 0 0 1-5.82 2.41h-.01c-1.42 0-2.82-.37-4.04-1.08l-.29-.17-3.03.8 0.81-2.96-.19-.3a8.19 8.19 0 0 1-1.28-4.54c0-4.54 3.7-8.24 8.24-8.24zm-3.57 4.14c-.2 0-.43.08-.66.33-.23.25-.87.85-.87 2.08 0 1.22.89 2.41 1.02 2.58.12.17 1.76 2.68 4.25 3.76.59.26 1.06.41 1.42.53.6.19 1.14.16 1.57.1.48-.07 1.48-.6 1.69-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.17-.48-.29-.26-.12-1.48-.73-1.71-.81-.23-.08-.39-.12-.56.12-.17.25-.66.81-.81.98-.15.17-.3.19-.55.07-.26-.12-1.08-.4-2.06-1.27-.76-.68-1.28-1.51-1.43-1.77-.15-.25-.02-.39.11-.51.11-.11.26-.3.39-.45.12-.15.17-.26.26-.43.08-.17.04-.32-.02-.45-.06-.12-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43-.14-.01-.31-.01-.48-.01z" />
                </svg>
                <span>Confirm Reschedule</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 px-4 py-2.5 rounded-full font-bold text-xs sm:text-sm shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 max-w-[90vw] ${
            toastType === 'warning'
              ? 'bg-amber-400 text-[#1d143c] border border-amber-200'
              : 'bg-[#fdd9a3] text-[#3a2468]'
          }`}
        >
          {toastType === 'warning' ? (
            <span className="w-4 h-4 rounded-full bg-[#1d143c] text-amber-300 text-[11px] font-black flex items-center justify-center shrink-0">
              !
            </span>
          ) : (
            <Check className="w-4 h-4 stroke-[3] shrink-0" />
          )}
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
