import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { authStore } from '../store/authStore';

interface HelpSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HELP_CATEGORIES = [
  'Live session / Google Meet issue',
  'Course access & lessons',
  'Certificate / Payment',
  'Technical bug',
  'Other',
];

const QUICK_FAQS = [
  {
    q: 'When does the Join button turn on for live classes?',
    a: 'The Join class button activates 10 minutes before the session start time, and we also email you the meeting link 1 hour prior.',
  },
  {
    q: 'Where can I find recordings if I miss a live session?',
    a: 'All recorded classes appear under Live sessions → Past & recordings and are also added inside your enrolled course.',
  },
  {
    q: 'How do I update my date or time of birth?',
    a: 'Go to Profile & settings from the left menu, update your Birth Details, and click Save Changes.',
  },
];

export const HelpSupportModal: React.FC<HelpSupportModalProps> = ({ isOpen, onClose }) => {
  const user = authStore.getState().user;
  const studentName = user?.fullName || 'Student';
  const studentEmail = user?.email || '';

  const [adminEmail, setAdminEmail] = useState('contact@divineinfinity.com');
  const [category, setCategory] = useState(HELP_CATEGORIES[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<{
    ticketId: string;
    adminEmail: string;
    studentEmail: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    apiFetch<{ adminEmail: string }>('/notifications/support-config')
      .then((res) => {
        if (!cancelled && res?.adminEmail) {
          setAdminEmail(res.adminEmail);
        }
      })
      .catch(() => {
        // keep default contact@divineinfinity.com
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    setErrorMsg(null);
    setSubmittedTicket(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setErrorMsg('Please enter both a subject and a message.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{
        ticketId: string;
        adminEmail: string;
        simulated: boolean;
        studentEmail: string;
      }>('/notifications/support-help', {
        method: 'POST',
        body: JSON.stringify({
          category,
          subject: subject.trim(),
          message: message.trim(),
          pageUrl: window.location.pathname,
        }),
      });
      setSubmittedTicket({
        ticketId: res.ticketId,
        adminEmail: res.adminEmail,
        studentEmail: res.studentEmail || studentEmail,
      });
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not send your help request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs"
      style={{ fontFamily: 'Lato, "Segoe UI", system-ui, sans-serif' }}
    >
      <div className="w-full max-w-[540px] max-h-[90vh] overflow-y-auto bg-[#fffdf8] border border-[#efe4d2] rounded-[clamp(16px,13.5px_+_0.59vw,22px)] p-[clamp(16px,12.6px_+_0.79vw,24px)] shadow-2xl text-[#3d2352]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#efe4d2]">
          <div>
            <p className="text-[11.5px] font-bold tracking-[1.5px] text-[#7a5aa6] uppercase m-0">
              Academy Support
            </p>
            <h2 className="font-lato font-black text-[clamp(18px,16.7px_+_0.3vw,21px)] text-[#3d2352] mt-1 mb-0">
              How can we help?
            </h2>
            <p className="text-[13px] text-[#8a7e96] mt-1 mb-0">
              Direct support email:{' '}
              <a
                href={`mailto:${adminEmail}`}
                className="text-[#7a5aa6] font-bold hover:underline"
              >
                {adminEmail}
              </a>
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close help modal"
            className="text-[#8a7e96] hover:text-[#3d2352] bg-transparent border-0 text-lg cursor-pointer p-1 leading-none"
          >
            ✕
          </button>
        </div>

        {submittedTicket ? (
          <div className="py-5 flex flex-col gap-3">
            <div className="rounded-[14px] bg-[#e7f6ec] border border-[#1f7a45]/20 p-4 text-[#1f7a45]">
              <p className="text-[12px] font-bold tracking-[1.2px] uppercase m-0">
                Request Sent · {submittedTicket.ticketId}
              </p>
              <h3 className="font-lato font-black text-[18px] mt-1 mb-1 text-[#175e35]">
                We’ve received your message!
              </h3>
              <p className="text-[13.5px] leading-[1.5] m-0 text-[#1f5c39]">
                Your request has been emailed to{' '}
                <strong>{submittedTicket.adminEmail}</strong>, and an automated confirmation with
                ticket <strong>{submittedTicket.ticketId}</strong> has been sent to{' '}
                <strong>{submittedTicket.studentEmail}</strong>.
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2 mt-1">
              <button
                type="button"
                onClick={() => setSubmittedTicket(null)}
                className="px-4 h-[38px] rounded-full bg-white border border-[#e2d3c0] text-[#3d2352] text-[13.5px] font-bold cursor-pointer hover:bg-[#faf5ec]"
              >
                Send another request
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 h-[38px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] text-white text-[13.5px] font-bold border-0 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            {/* Quick Self-Help FAQs */}
            <div className="rounded-[14px] bg-[#faf5ec] border border-[#efe4d2] p-3">
              <p className="text-[11.5px] font-bold tracking-[1.2px] text-[#8a7e96] uppercase m-0 mb-2">
                Quick Answers
              </p>
              <div className="flex flex-col gap-1.5">
                {QUICK_FAQS.map((item, idx) => {
                  const isFaqOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={item.q}
                      className="rounded-[10px] bg-white border border-[#efe4d2]/80 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isFaqOpen ? null : idx)}
                        className="w-full text-left px-3 py-2 text-[13px] font-bold text-[#3d2352] bg-transparent border-0 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <span className="text-[#7a5aa6] shrink-0">{isFaqOpen ? '−' : '+'}</span>
                      </button>
                      {isFaqOpen && (
                        <p className="px-3 pb-2.5 pt-0 m-0 text-[12.5px] leading-[1.45] text-[#5d4d6e]">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Support Email Form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[#f7f1e7] px-3 py-2 text-[12.5px] text-[#5d4d6e]">
                <span>
                  Sending as <strong className="text-[#3d2352]">{studentName}</strong>
                </span>
                {studentEmail && <span className="truncate">{studentEmail}</span>}
              </div>

              <div>
                <label className="block text-[12.5px] font-bold text-[#3d2352] mb-1">
                  Topic
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-[40px] rounded-[12px] border border-[#e2d3c0] bg-white px-3 text-[13.5px] text-[#3d2352] focus:outline-none focus:border-[#7a5aa6]"
                >
                  {HELP_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12.5px] font-bold text-[#3d2352] mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of what you need help with"
                  className="w-full h-[40px] rounded-[12px] border border-[#e2d3c0] bg-white px-3 text-[13.5px] text-[#3d2352] focus:outline-none focus:border-[#7a5aa6]"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-bold text-[#3d2352] mb-1">
                  Message
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or issue..."
                  className="w-full rounded-[12px] border border-[#e2d3c0] bg-white p-3 text-[13.5px] text-[#3d2352] focus:outline-none focus:border-[#7a5aa6] resize-y"
                />
              </div>

              {errorMsg && (
                <p className="text-[13px] text-[#e5484d] font-bold m-0">{errorMsg}</p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 h-[40px] rounded-full bg-white border border-[#e2d3c0] text-[#3d2352] text-[13.5px] font-bold cursor-pointer hover:bg-[#faf5ec]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 h-[40px] rounded-full bg-[#7a5aa6] hover:bg-[#6a4b94] disabled:opacity-60 text-white text-[13.5px] font-bold border-0 cursor-pointer transition-colors"
                >
                  {submitting ? 'Sending...' : 'Send help request'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
