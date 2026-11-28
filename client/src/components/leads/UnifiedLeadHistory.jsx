import React, { useMemo, useState } from 'react';
import {
  PhoneCall,
  MessageCircle,
  StickyNote,
  UserPlus,
  History,
  Send,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  ArrowRight,
  Clock,
  FileText,
} from 'lucide-react';
import { useLeads } from '../../context/LeadContext';
import { useAuth } from '../../context/AuthContext';

export const getCleanWhatsAppPhone = (phone) => {
  if (!phone) return '';
  let clean = String(phone).replace(/[^\d]/g, '');
  if (clean.length === 10) clean = '91' + clean;
  return clean;
};

// Infer event category reliably for both new and legacy history records
export const classifyHistoryEvent = (event) => {
  if (!event) return 'call';
  if (event.type === 'proposal') {
    return 'proposal';
  }
  if (event.type === 'whatsapp' || event.channel === 'WhatsApp' || event.whatsappMessage) {
    return 'whatsapp';
  }
  if (event.type === 'note' || event.channel === 'Note') {
    return 'note';
  }
  if (event.type === 'assignment' || event.channel === 'System') {
    return 'assignment';
  }
  if (event.type === 'call') {
    return 'call';
  }

  // Legacy inference
  const noteLower = (event.note || '').toLowerCase();
  if (noteLower.includes('whatsapp')) return 'whatsapp';
  if (
    noteLower.includes('auto-distributed') ||
    noteLower.includes('imported') ||
    noteLower.includes('assigned to') ||
    noteLower.includes('lead created')
  ) {
    return 'assignment';
  }
  if (event.fromStatus && event.toStatus && event.fromStatus === event.toStatus) {
    return 'note';
  }
  return 'call';
};

const formatEventTime = (ts) => {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const now = new Date();
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();

    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (isToday) return `Today, ${timeStr}`;
    const dateStr = d.toLocaleDateString([], { day: '2-digit', month: 'short' });
    return `${dateStr}, ${timeStr}`;
  } catch {
    return '';
  }
};

export const UnifiedLeadHistory = ({
  lead,
  maxHeightClass = 'max-h-[460px]',
  allowQuickActions = true,
  onOpenWhatsAppModal,
}) => {
  const { addLeadNote, logWhatsAppMessage } = useLeads();
  const { currentUser } = useAuth();

  const [activeFilter, setActiveFilter] = useState('ALL'); // ALL | call | note | whatsapp
  const [composerMode, setComposerMode] = useState('note'); // note | whatsapp
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const classifiedEvents = useMemo(() => {
    const raw = Array.isArray(lead?.history) ? lead.history : [];
    return raw.map((ev, idx) => ({
      ...ev,
      _kind: classifyHistoryEvent(ev),
      _key: ev._id || ev.id || `${ev.timestamp || idx}-${idx}`,
    }));
  }, [lead?.history]);

  const counts = useMemo(() => {
    const c = { ALL: classifiedEvents.length, call: 0, note: 0, whatsapp: 0, assignment: 0 };
    classifiedEvents.forEach((e) => {
      c[e._kind] = (c[e._kind] || 0) + 1;
    });
    return c;
  }, [classifiedEvents]);

  const filteredEvents = useMemo(() => {
    if (activeFilter === 'ALL') return classifiedEvents;
    return classifiedEvents.filter((e) => e._kind === activeFilter);
  }, [classifiedEvents, activeFilter]);

  const handleQuickSubmit = async (e) => {
    e.preventDefault();
    if (!lead?._id || !inputText.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setFeedback('');

    if (composerMode === 'whatsapp') {
      const clean = getCleanWhatsAppPhone(lead.phone);
      if (clean) {
        window.open(
          `https://wa.me/${clean}?text=${encodeURIComponent(inputText.trim())}`,
          '_blank',
          'noopener,noreferrer'
        );
      }
      const res = await logWhatsAppMessage(lead._id, inputText.trim(), 'Direct WhatsApp');
      if (res?.success) {
        setInputText('');
        setFeedback('WhatsApp sent & logged!');
        setTimeout(() => setFeedback(''), 2500);
      }
    } else {
      const res = await addLeadNote(lead._id, inputText.trim());
      if (res?.success) {
        setInputText('');
        setFeedback('Note added to history!');
        setTimeout(() => setFeedback(''), 2500);
      }
    }
    setIsSubmitting(false);
  };

  const tabs = [
    { id: 'ALL', label: 'All', count: counts.ALL },
    { id: 'call', label: 'Calls', count: counts.call },
    { id: 'note', label: 'Notes', count: counts.note },
    { id: 'whatsapp', label: 'WhatsApp', count: counts.whatsapp },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 text-brand-accent flex items-center justify-center">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-tight">Unified Lead History</h3>
            <p className="text-[10px] text-slate-400 font-medium">
              Calls, Notes &amp; WhatsApp on one screen
            </p>
          </div>
        </div>

        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-brand-navy/5 text-brand-navy border border-slate-200">
          {counts.ALL} {counts.ALL === 1 ? 'Event' : 'Events'}
        </span>
      </div>

      {/* Filter Pills */}
      <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        {tabs.map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                isActive
                  ? tab.id === 'whatsapp'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : tab.id === 'note'
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'bg-brand-navy text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Quick Inline Note / WhatsApp Composer */}
      {allowQuickActions && lead && (
        <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setComposerMode('note')}
                className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${
                  composerMode === 'note'
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <StickyNote className="w-3 h-3 text-amber-500" />
                <span>Add Note</span>
              </button>
              <button
                type="button"
                onClick={() => setComposerMode('whatsapp')}
                className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${
                  composerMode === 'whatsapp'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <MessageCircle className="w-3 h-3" />
                <span>WhatsApp</span>
              </button>
            </div>

            {onOpenWhatsAppModal && (
              <button
                type="button"
                onClick={onOpenWhatsAppModal}
                className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                <span>Use Templates</span>
              </button>
            )}
          </div>

          <form onSubmit={handleQuickSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                composerMode === 'whatsapp'
                  ? `Type WhatsApp message to ${lead.name || 'lead'}...`
                  : 'Add a quick internal note...'
              }
              className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent/30 focus:border-brand-accent"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isSubmitting}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-1 shrink-0 transition-all disabled:opacity-40 active:scale-95 ${
                composerMode === 'whatsapp'
                  ? 'bg-[#25D366] hover:bg-[#1fb858]'
                  : 'bg-brand-navy hover:bg-brand-navy-light'
              }`}
            >
              {composerMode === 'whatsapp' ? (
                <>
                  <ExternalLink className="w-3 h-3" />
                  <span>Send</span>
                </>
              ) : (
                <>
                  <Send className="w-3 h-3" />
                  <span>Save</span>
                </>
              )}
            </button>
          </form>

          {feedback && (
            <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{feedback}</span>
            </p>
          )}
        </div>
      )}

      {/* Timeline List */}
      <div className={`p-4 sm:p-5 space-y-3.5 overflow-y-auto ${maxHeightClass}`}>
        {filteredEvents.length > 0 ? (
          filteredEvents.map((event) => {
            const kind = event._kind;

            if (kind === 'whatsapp') {
              return (
                <div
                  key={event._key}
                  className="relative pl-6 pb-3.5 border-l-2 border-emerald-200 last:border-l-transparent"
                >
                  <div className="absolute -left-[10px] top-0 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-4 ring-emerald-50 shadow-sm">
                    <MessageCircle className="w-3 h-3" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-800">{event.callerName}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        WhatsApp
                      </span>
                      {event.templateTitle && event.templateTitle !== 'WhatsApp Message' && (
                        <span className="text-[10px] text-emerald-700 font-medium hidden sm:inline">
                          &bull; {event.templateTitle}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {formatEventTime(event.timestamp)}
                    </span>
                  </div>
                  <div className="mt-1.5 p-2.5 rounded-xl rounded-tl-xs bg-emerald-50/90 border border-emerald-200/80 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                    {event.whatsappMessage || event.note}
                  </div>
                </div>
              );
            }

            if (kind === 'note') {
              return (
                <div
                  key={event._key}
                  className="relative pl-6 pb-3.5 border-l-2 border-amber-200 last:border-l-transparent"
                >
                  <div className="absolute -left-[10px] top-0 w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center ring-4 ring-amber-50 shadow-sm">
                    <StickyNote className="w-3 h-3" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-800">{event.callerName}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        Note
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {formatEventTime(event.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1.5 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs text-slate-700 leading-relaxed">
                    {event.note}
                  </p>
                </div>
              );
            }

            if (kind === 'proposal') {
              return (
                <div
                  key={event._key}
                  className="relative pl-6 pb-3.5 border-l-2 border-indigo-200 last:border-l-transparent"
                >
                  <div className="absolute -left-[10px] top-0 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center ring-4 ring-indigo-50 shadow-sm">
                    <FileText className="w-3 h-3" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-slate-800">{event.callerName}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">
                        Proposal / Quote
                      </span>
                      {event.templateTitle && (
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                          {event.templateTitle}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {formatEventTime(event.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1.5 p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80 text-xs text-slate-700 leading-relaxed">
                    {event.note}
                  </p>
                </div>
              );
            }

            if (kind === 'assignment') {
              return (
                <div
                  key={event._key}
                  className="relative pl-6 pb-3.5 border-l-2 border-purple-200 last:border-l-transparent"
                >
                  <div className="absolute -left-[10px] top-0 w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center ring-4 ring-purple-50 shadow-sm">
                    <UserPlus className="w-3 h-3" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-800">{event.callerName}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">
                        Assignment
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {formatEventTime(event.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 bg-purple-50/50 p-2 rounded-lg border border-purple-100">
                    {event.note}
                  </p>
                </div>
              );
            }

            // Default: Call / Status interaction
            return (
              <div
                key={event._key}
                className="relative pl-6 pb-3.5 border-l-2 border-blue-200 last:border-l-transparent"
              >
                <div className="absolute -left-[10px] top-0 w-5 h-5 rounded-full bg-brand-accent text-white flex items-center justify-center ring-4 ring-blue-50 shadow-sm">
                  <PhoneCall className="w-3 h-3" />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-800">{event.callerName}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-brand-navy">
                      Call Log
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {formatEventTime(event.timestamp)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  {event.fromStatus && (
                    <>
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {event.fromStatus}
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-300" />
                    </>
                  )}
                  <span className="text-[10px] font-bold text-white bg-brand-navy px-2 py-0.5 rounded">
                    {event.toStatus}
                  </span>
                </div>

                {event.note && (
                  <p className="text-xs text-slate-700 mt-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 leading-relaxed">
                    {event.note}
                  </p>
                )}
              </div>
            );
          })
        ) : (
          <div className="py-10 text-center text-slate-400 text-xs space-y-1.5">
            <History className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="font-semibold text-slate-600">
              {activeFilter === 'ALL'
                ? 'No call, note, or WhatsApp history yet.'
                : `No ${activeFilter} logs recorded for this lead yet.`}
            </p>
            <p className="text-[11px] text-slate-400">
              Calls, notes, and WhatsApp messages will appear together here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default UnifiedLeadHistory;
