import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLeads } from '../../context/LeadContext';
import { useAttendance } from '../../context/AttendanceContext';
import { useNotifications } from '../../context/NotificationContext';
import { LEAD_STATUS } from '../../types/constants';
import { getCleanWhatsAppPhone } from '../leads/UnifiedLeadHistory';
import LiveShiftDuration from '../attendance/LiveShiftDuration';
import { Link, useNavigate } from 'react-router-dom';
import {
  PhoneCall,
  Phone,
  Clock,
  Award,
  Users,
  Copy,
  Check,
  CalendarCheck2,
  ArrowRight,
  Headphones,
  CheckCircle2,
  Sparkles,
  Zap,
  Building2,
  Tag,
  UserCheck,
  Target,
  MessageCircle,
  Kanban,
  FileText,
  StickyNote,
  IndianRupee,
} from 'lucide-react';

const getISTGreeting = () => {
  const hour = parseInt(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hourCycle: 'h23',
      hour: 'numeric',
    }).format(new Date()),
    10
  );
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

const formatTimeAgo = (ts) => {
  if (!ts) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString([], { day: '2-digit', month: 'short' });
};

const formatINR = (val) => `₹${(Number(val) || 0).toLocaleString('en-IN')}`;

export const CallerDashboardView = ({ onOpenPunchModal }) => {
  const { currentUser } = useAuth();
  const { accessibleLeads = [], setCurrentLeadIndex, logWhatsAppMessage } = useLeads();
  const { hasPunchedIn, hasPunchedOut, isOnLeave } = useAttendance();
  const { targetProgress } = useNotifications();
  const navigate = useNavigate();

  const [copiedPhone, setCopiedPhone] = useState(null);

  const safeLeads = Array.isArray(accessibleLeads) ? accessibleLeads : [];
  const greeting = useMemo(() => getISTGreeting(), []);

  const handleCopy = (phone) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setCopiedPhone(phone);
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  // Metrics for current caller (memoized)
  const { myTotalLeads, myNewLeads, myCallbacks, myInterested, myConverted, myWonRevenue } = useMemo(() => {
    const newList = [];
    const cbList = [];
    const intList = [];
    const convList = [];
    let won = 0;

    for (const l of safeLeads) {
      if (l.status === LEAD_STATUS.NEW) newList.push(l);
      else if (l.status === LEAD_STATUS.CALLBACK_REQUIRED) cbList.push(l);
      else if (l.status === LEAD_STATUS.INTERESTED) intList.push(l);
      else if (l.status === LEAD_STATUS.CONVERTED) {
        convList.push(l);
        won += Number(l.dealValue) || 0;
      }
    }
    cbList.sort((a, b) => new Date(a.callbackDate || 0) - new Date(b.callbackDate || 0));

    return {
      myTotalLeads: safeLeads.length,
      myNewLeads: newList,
      myCallbacks: cbList,
      myInterested: intList,
      myConverted: convList,
      myWonRevenue: won,
    };
  }, [safeLeads]);

  const callsToday = targetProgress?.callsToday || 0;
  const dailyCallTarget = targetProgress?.dailyCallTarget || 20;
  const targetPct = dailyCallTarget > 0 ? Math.min(100, Math.round((callsToday / dailyCallTarget) * 100)) : 0;

  const handleDialLead = (leadId) => {
    const idx = accessibleLeads.findIndex((l) => String(l._id) === String(leadId));
    if (idx !== -1) {
      setCurrentLeadIndex(idx);
    }
    navigate('/calling');
  };

  // My recent interactions
  const latestMyEvents = useMemo(() => {
    const events = [];
    safeLeads.forEach((lead) => {
      if (lead.history) {
        lead.history.forEach((h) => {
          if (
            (h.callerId && String(h.callerId) === String(currentUser?._id)) ||
            (h.callerName && currentUser?.name && h.callerName === currentUser.name)
          ) {
            events.push({
              ...h,
              leadName: lead.name,
              leadPhone: lead.phone,
              leadId: lead._id,
              leadService: lead.service || 'IT Solutions',
            });
          }
        });
      }
    });
    events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return events.slice(0, 6);
  }, [safeLeads, currentUser?._id, currentUser?.name]);

  const getEventStyle = (ev) => {
    if (ev.type === 'whatsapp' || ev.channel === 'WhatsApp') {
      return { Icon: MessageCircle, badge: 'bg-emerald-100 text-emerald-700' };
    }
    if (ev.type === 'proposal') {
      return { Icon: FileText, badge: 'bg-indigo-100 text-indigo-700' };
    }
    if (ev.type === 'note' || ev.channel === 'Note') {
      return { Icon: StickyNote, badge: 'bg-amber-100 text-amber-700' };
    }
    return { Icon: PhoneCall, badge: 'bg-blue-100 text-brand-accent' };
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* High-Impact Hero Calling Station */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#060E28] via-brand-navy to-[#183896] p-5 sm:p-7 text-white shadow-brand-lg border border-white/10">
        <div
          className="absolute -right-20 -top-20 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(41,119,253,0.32) 0%, transparent 70%)' }}
        />
        <div
          className="absolute left-1/4 -bottom-24 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.2) 0%, transparent 70%)' }}
        />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-blue-100">
                <Headphones className="w-3.5 h-3.5 text-brand-accent" />
                <span>Telecaller Outreach Deck</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[11px] font-bold text-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>{targetPct}% Daily Target</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {greeting}, {currentUser?.name}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/80 max-w-xl leading-relaxed">
              You have <strong className="text-white">{myNewLeads.length} fresh leads</strong> ready to dial and{' '}
              <strong className="text-amber-300">{myCallbacks.length} scheduled callbacks</strong> lined up today.
            </p>
          </div>

          {/* Quick Calling CTAs */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/calling"
              className="flex-1 sm:flex-initial justify-center px-5 py-3 rounded-xl font-bold text-xs sm:text-sm bg-brand-accent hover:bg-brand-accent-hover text-white shadow-accent-glow flex items-center gap-2 transition-colors active:scale-95"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Launch Calling Deck</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/followups"
              className="px-4 py-3 rounded-xl font-bold text-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-400/30 flex items-center gap-1.5 transition-all"
            >
              <UserCheck className="w-4 h-4 text-amber-300" />
              <span>Follow-ups ({myInterested.length + myCallbacks.length})</span>
            </Link>

            <Link
              to="/pipeline"
              className="px-4 py-3 rounded-xl font-bold text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center gap-1.5 transition-all"
            >
              <Kanban className="w-4 h-4 text-blue-300" />
              <span>Pipeline</span>
            </Link>

            <Link
              to="/leads"
              className="px-4 py-3 rounded-xl font-bold text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center gap-1.5 transition-all"
            >
              <Users className="w-4 h-4 text-blue-300" />
              <span>Queue ({myTotalLeads})</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Caller KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Daily Target Progress */}
        <div className="col-span-2 lg:col-span-1 group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm hover:shadow-brand transition-all relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-accent to-emerald-400" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Daily Target</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-brand-accent flex items-center justify-center border border-blue-100">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 space-y-2">
            <p className="text-2xl font-black text-brand-navy">
              {callsToday}
              <span className="text-sm font-bold text-slate-400"> / {dailyCallTarget}</span>
            </p>
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  targetPct >= 100 ? 'bg-emerald-500' : targetPct >= 50 ? 'bg-brand-accent' : 'bg-amber-500'
                }`}
                style={{ width: `${targetPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 font-semibold">
              {(targetProgress?.overdueFollowupsCount || 0) > 0 ? (
                <span className="text-rose-600 font-bold">
                  {targetProgress.overdueFollowupsCount} overdue follow-up(s)
                </span>
              ) : (
                'Calls & WhatsApp logged'
              )}
            </p>
          </div>
        </div>

        {/* Total Queue */}
        <div className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm hover:shadow-brand transition-all relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 to-blue-500" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">My Queue</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-black text-slate-900">{myTotalLeads}</p>
            <p className="text-[11px] text-brand-accent font-semibold mt-1">{myNewLeads.length} fresh untouched</p>
          </div>
        </div>

        {/* Callbacks Due */}
        <div className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm hover:shadow-brand transition-all relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-400" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Callbacks</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-black text-amber-700">{myCallbacks.length}</p>
            <p className="text-[11px] text-amber-600 font-semibold mt-1">{myInterested.length} hot interested</p>
          </div>
        </div>

        {/* Converted & Revenue */}
        <div className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm hover:shadow-brand transition-all relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-600 to-indigo-500" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Closed Won</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-black text-purple-700">{myConverted.length}</p>
            <p className="text-[11px] text-slate-600 font-semibold mt-1 flex items-center gap-0.5 font-mono">
              <IndianRupee className="w-3 h-3 text-emerald-600" />
              {formatINR(myWonRevenue)}
            </p>
          </div>
        </div>

        {/* Shift Clock */}
        <div
          onClick={onOpenPunchModal}
          className="col-span-2 lg:col-span-1 bg-gradient-to-br from-slate-900 to-brand-navy rounded-2xl p-4 sm:p-5 text-white shadow-brand flex flex-col justify-between cursor-pointer hover:ring-2 hover:ring-brand-accent/60 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-blue-200/80 uppercase tracking-wider">Shift Timer</span>
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                isOnLeave
                  ? 'bg-purple-500/20 text-purple-300'
                  : hasPunchedIn
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              <CalendarCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xl sm:text-2xl font-mono font-black text-white truncate">
              <LiveShiftDuration format={isOnLeave ? 'hms' : hasPunchedOut ? 'hms-short' : 'hms'} />
            </p>
            <div className="flex items-center justify-between mt-1">
              <span
                className={`text-[11px] font-semibold ${
                  isOnLeave ? 'text-purple-300' : hasPunchedIn ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {isOnLeave ? 'On Leave' : hasPunchedOut ? 'Completed' : hasPunchedIn ? 'Active Shift' : 'Punch In'}
              </span>
              <span className="text-[10px] text-blue-200 font-bold group-hover:underline">Manage &rarr;</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Priority Callbacks + Up Next + My Call History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Priority Callbacks */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Priority Callbacks &amp; Follow-ups ({myCallbacks.length})
                  </h3>
                  <p className="text-[11px] text-slate-400">Sorted by earliest scheduled time</p>
                </div>
              </div>
              <Link to="/followups" className="text-xs font-bold text-brand-accent hover:underline">
                Follow-up Space &rarr;
              </Link>
            </div>

            <div className="space-y-3">
              {myCallbacks.length > 0 ? (
                myCallbacks.slice(0, 5).map((lead) => {
                  const isOverdue = lead.callbackDate && new Date(lead.callbackDate) < new Date();
                  const waPhone = getCleanWhatsAppPhone(lead.phone);
                  const waMsg = `Hello ${lead.name}, following up from Qevnaro IT Solutions regarding your ${
                    lead.service || 'project'
                  } requirement.`;

                  return (
                    <div
                      key={lead._id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isOverdue
                          ? 'bg-rose-50/40 border-rose-200 hover:border-rose-300'
                          : 'bg-slate-50/80 border-slate-200 hover:border-amber-300 hover:bg-amber-50/30'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">{lead.name}</span>
                          {isOverdue && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                              Overdue
                            </span>
                          )}
                          {lead.company && (
                            <span className="text-[11px] text-slate-500 flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-slate-400" />
                              {lead.company}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span className="font-mono font-bold text-brand-navy">{lead.phone}</span>
                          <button
                            onClick={() => handleCopy(lead.phone)}
                            className="text-slate-400 hover:text-brand-accent p-0.5 rounded"
                            title="Copy phone"
                          >
                            {copiedPhone === lead.phone ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                          <span>&bull;</span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-brand-accent font-semibold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                            <Tag className="w-2.5 h-2.5" />
                            {lead.service || 'IT Service'}
                          </span>
                        </div>

                        {lead.callbackDate && (
                          <p className={`text-[11px] font-semibold ${isOverdue ? 'text-rose-600' : 'text-amber-700'}`}>
                            Scheduled:{' '}
                            {new Date(lead.callbackDate).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        )}

                        {lead.notes && (
                          <p className="text-xs text-slate-500 italic line-clamp-1">&ldquo;{lead.notes}&rdquo;</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={`tel:${lead.phone}`}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 shadow-xs"
                        >
                          <Phone className="w-3.5 h-3.5 text-brand-accent" />
                          <span>Dial</span>
                        </a>

                        {waPhone && (
                          <a
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => logWhatsAppMessage(lead._id, waMsg, 'Dashboard Callback WhatsApp')}
                            className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 transition-colors"
                            title="WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}

                        <button
                          onClick={() => handleDialLead(lead._id)}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-brand-accent hover:bg-brand-accent-hover text-white flex items-center gap-1.5 shadow-brand transition-all active:scale-95"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Open Lead</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-10 text-center text-xs text-slate-400">
                  <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto mb-2" />
                  <p className="font-bold text-slate-700">No pending callbacks right now!</p>
                  <p className="text-[11px] text-slate-400 mt-1">Start dialing your fresh leads in queue below.</p>
                </div>
              )}
            </div>
          </div>

          {/* Up Next in Calling Queue */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-brand-accent flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Up Next in Calling Queue</h3>
                  <p className="text-[11px] text-slate-400">{myNewLeads.length} fresh leads awaiting first call</p>
                </div>
              </div>
              <button
                onClick={() => navigate('/calling')}
                className="text-xs font-bold text-brand-accent hover:underline flex items-center gap-1"
              >
                <span>Dial Mode</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {myNewLeads.length > 0 ? (
                myNewLeads.slice(0, 4).map((lead) => (
                  <div
                    key={lead._id}
                    className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-blue-50/40 hover:border-blue-200 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-navy to-brand-accent text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                        {(lead.name || 'L').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{lead.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {lead.city || 'India'} &bull; {lead.service || 'IT Project'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`tel:${lead.phone}`}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center gap-1"
                      >
                        <Phone className="w-3 h-3 text-brand-accent" />
                        <span>{lead.phone}</span>
                      </a>
                      <button
                        onClick={() => handleDialLead(lead._id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-brand-navy hover:bg-brand-navy-light text-white transition-colors"
                      >
                        Call
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-6 text-center text-xs text-slate-400">
                  All assigned leads have been contacted!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Personal Dial History */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-brand-accent flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">My Activity Feed</h3>
                <p className="text-[11px] text-slate-400">Your recent dials &amp; follow-ups</p>
              </div>
            </div>
            <Link to="/history" className="text-[11px] font-bold text-brand-accent hover:underline">
              All Logs &rarr;
            </Link>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {latestMyEvents.length > 0 ? (
              latestMyEvents.map((event, idx) => {
                const { Icon, badge } = getEventStyle(event);
                return (
                  <div
                    key={event._id || idx}
                    onClick={() => handleDialLead(event.leadId)}
                    className="p-3 rounded-xl bg-slate-50/80 hover:bg-blue-50/40 border border-slate-200/70 space-y-1.5 text-xs cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${badge}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-bold text-brand-navy truncate">{event.leadName}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">{formatTimeAgo(event.timestamp)}</span>
                    </div>
                    <p className="text-slate-600 text-[11px] line-clamp-2">{event.note || 'Dialed lead'}</p>
                    <div className="pt-0.5 flex items-center justify-between">
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-brand-accent text-white">
                        {event.toStatus}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[120px]">{event.leadService}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-10 text-center text-xs text-slate-400">
                <p className="font-semibold text-slate-600">No calls logged yet today.</p>
                <p className="text-[10px] mt-1 text-slate-400">Calls you make in Telecaller Mode will appear here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CallerDashboardView;
