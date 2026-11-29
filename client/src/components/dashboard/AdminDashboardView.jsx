import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLeads } from '../../context/LeadContext';
import { useAttendance } from '../../context/AttendanceContext';
import { LEAD_STATUS, LEAD_STATUS_CONFIG, ROLES } from '../../types/constants';
import { Link } from 'react-router-dom';
import ClearLeadsModal from '../leads/ClearLeadsModal';
import {
  Users,
  Award,
  CalendarCheck2,
  Upload,
  UserPlus,
  Clock,
  Sparkles,
  ShieldCheck,
  FileSpreadsheet,
  Headphones,
  Trash2,
  UserCheck,
  Kanban,
  ArrowUpRight,
  PhoneCall,
  MessageCircle,
  FileText,
  StickyNote,
  IndianRupee,
  TrendingUp,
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

export const AdminDashboardView = ({ onOpenCsvModal, onOpenPunchModal }) => {
  const { currentUser, users = [] } = useAuth();
  const { leads = [] } = useLeads();
  const { records = [], hasPunchedIn, hasPunchedOut } = useAttendance();
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);

  const safeLeads = Array.isArray(leads) ? leads : [];
  const safeUsers = Array.isArray(users) ? users : [];
  const safeRecords = Array.isArray(records) ? records : [];

  const metrics = useMemo(() => {
    const totalLeads = safeLeads.length;
    const statusCounts = {};
    let overdueCallbacks = 0;
    let wonRevenue = 0;
    let activePipelineRevenue = 0;
    const nowMs = Date.now();
    const activeSet = new Set([
      LEAD_STATUS.NEW,
      LEAD_STATUS.INTERESTED,
      LEAD_STATUS.CALLBACK_REQUIRED,
      LEAD_STATUS.PROPOSAL_SENT,
    ]);

    for (const l of safeLeads) {
      statusCounts[l.status] = (statusCounts[l.status] || 0) + 1;
      const val = Number(l.dealValue) || 0;
      if (l.status === LEAD_STATUS.CONVERTED) wonRevenue += val;
      if (activeSet.has(l.status)) activePipelineRevenue += val;
      if (l.status === LEAD_STATUS.CALLBACK_REQUIRED && l.callbackDate && new Date(l.callbackDate).getTime() < nowMs) {
        overdueCallbacks += 1;
      }
    }

    const newLeadsCount = statusCounts[LEAD_STATUS.NEW] || 0;
    const interestedCount = statusCounts[LEAD_STATUS.INTERESTED] || 0;
    const proposalSentCount = statusCounts[LEAD_STATUS.PROPOSAL_SENT] || 0;
    const callbacksDueCount = statusCounts[LEAD_STATUS.CALLBACK_REQUIRED] || 0;
    const convertedCount = statusCounts[LEAD_STATUS.CONVERTED] || 0;
    const conversionRate = totalLeads > 0 ? Number(((convertedCount / totalLeads) * 100).toFixed(1)) : 0;

    return {
      totalLeads,
      statusCounts,
      newLeadsCount,
      interestedCount,
      proposalSentCount,
      callbacksDueCount,
      overdueCallbacks,
      convertedCount,
      conversionRate,
      wonRevenue,
      activePipelineRevenue,
    };
  }, [safeLeads]);

  const callers = useMemo(
    () => safeUsers.filter((u) => u.role === ROLES.CALLER && u.status === 'Active'),
    [safeUsers]
  );
  const employees = useMemo(
    () => safeUsers.filter((u) => u.role === ROLES.EMPLOYEE && u.status === 'Active'),
    [safeUsers]
  );

  const callerRows = useMemo(() => {
    return callers.map((caller) => {
      const callerLeads = safeLeads.filter((l) => {
        const assignedId =
          typeof l.assignedTo === 'object' && l.assignedTo?._id
            ? String(l.assignedTo._id)
            : l.assignedTo
            ? String(l.assignedTo)
            : null;
        return (
          assignedId === String(caller._id) ||
          (!assignedId && l.assignedToName && l.assignedToName === caller.name)
        );
      });
      const interested = callerLeads.filter((l) => l.status === LEAD_STATUS.INTERESTED).length;
      const converted = callerLeads.filter((l) => l.status === LEAD_STATUS.CONVERTED).length;
      const callbacks = callerLeads.filter((l) => l.status === LEAD_STATUS.CALLBACK_REQUIRED).length;
      const callerWon = callerLeads
        .filter((l) => l.status === LEAD_STATUS.CONVERTED)
        .reduce((sum, l) => sum + (Number(l.dealValue) || 0), 0);
      const rate = callerLeads.length > 0 ? Math.round((converted / callerLeads.length) * 100) : 0;
      return { caller, assignedCount: callerLeads.length, interested, converted, callbacks, callerWon, rate };
    });
  }, [callers, safeLeads]);

  const greeting = useMemo(() => getISTGreeting(), []);
  const today = useMemo(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()), []);
  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  const todayLogs = safeRecords.filter((r) => r.date === today);
  const presentCount = todayLogs.filter((r) => r.status !== 'Leave' && r.status !== 'Absent').length;
  const activeUsersCount = safeUsers.filter((u) => u.status === 'Active' || !u.status).length;
  const attendancePct = activeUsersCount > 0 ? Math.min(100, Math.round((presentCount / activeUsersCount) * 100)) : 0;

  // Recent timeline events
  const latestEvents = useMemo(() => {
    const events = [];
    safeLeads.forEach((lead) => {
      if (lead.history) {
        lead.history.forEach((h) => {
          events.push({
            ...h,
            leadName: lead.name,
            leadPhone: lead.phone,
            leadId: lead._id,
            leadService: lead.service || 'IT Services',
          });
        });
      }
    });
    events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return events.slice(0, 7);
  }, [safeLeads]);

  const getEventBadge = (ev) => {
    if (ev.type === 'whatsapp' || ev.channel === 'WhatsApp') {
      return { Icon: MessageCircle, bg: 'bg-emerald-100 text-emerald-700', label: 'WhatsApp' };
    }
    if (ev.type === 'proposal') {
      return { Icon: FileText, bg: 'bg-indigo-100 text-indigo-700', label: 'Proposal' };
    }
    if (ev.type === 'assignment' || ev.channel === 'System') {
      return { Icon: UserPlus, bg: 'bg-purple-100 text-purple-700', label: 'Assigned' };
    }
    if (ev.type === 'note' || ev.channel === 'Note') {
      return { Icon: StickyNote, bg: 'bg-amber-100 text-amber-700', label: 'Note' };
    }
    return { Icon: PhoneCall, bg: 'bg-blue-100 text-brand-accent', label: 'Call' };
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Executive Super Admin Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#060E28] via-brand-navy to-[#16348C] p-5 sm:p-7 text-white shadow-brand-lg border border-white/10">
        {/* Lightweight Radial Glows (zero blur filter cost) */}
        <div
          className="absolute -right-20 -top-20 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(41,119,253,0.32) 0%, transparent 70%)' }}
        />
        <div
          className="absolute left-1/3 -bottom-24 w-80 h-80 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.22) 0%, transparent 70%)' }}
        />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-blue-100">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-accent" />
                <span>Super Admin Command</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[11px] font-semibold text-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>{todayFormatted}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {greeting}, {currentUser?.name}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/75 max-w-2xl leading-relaxed">
              Live overview of Qevnaro IT pipeline, revenue deals, telecaller performance, and team shift operations.
            </p>
          </div>

          {/* Quick Command Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              onClick={onOpenCsvModal}
              className="px-4 py-2.5 rounded-xl font-bold text-xs bg-brand-accent hover:bg-brand-accent-hover text-white shadow-accent-glow flex items-center gap-1.5 transition-all active:scale-95"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import CSV</span>
            </button>

            <Link
              to="/pipeline"
              className="px-3.5 py-2.5 rounded-xl font-bold text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center gap-1.5 transition-colors"
            >
              <Kanban className="w-3.5 h-3.5 text-blue-300" />
              <span>Pipeline</span>
            </Link>

            <Link
              to="/followups"
              className="px-3.5 py-2.5 rounded-xl font-bold text-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-400/30 flex items-center gap-1.5 transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5 text-amber-300" />
              <span>Follow-ups</span>
            </Link>

            <Link
              to="/team"
              className="px-3.5 py-2.5 rounded-xl font-bold text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center gap-1.5 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5 text-blue-300" />
              <span>IT Team</span>
            </Link>

            {onOpenPunchModal && (
              <button
                onClick={onOpenPunchModal}
                className="px-3.5 py-2.5 rounded-xl font-bold text-xs bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 border border-emerald-400/30 flex items-center gap-1.5 transition-all"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
                <span>{hasPunchedOut ? 'Shift Done' : hasPunchedIn ? 'Shift Active' : 'Punch Shift'}</span>
              </button>
            )}

            <button
              onClick={() => setIsClearModalOpen(true)}
              className="px-3.5 py-2.5 rounded-xl font-bold text-xs bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 border border-rose-400/30 flex items-center gap-1.5 transition-all active:scale-95"
              title="Clear all leads except Interested leads"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-300" />
              <span>Clear Leads</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* Card 1: Leads Pool */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:shadow-brand hover:-translate-y-0.5 transition-all relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-accent to-sky-400" />
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Leads Pool</span>
              <p className="text-3xl font-black text-slate-900 mt-1.5 tracking-tight">{metrics.totalLeads}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-brand-accent flex items-center justify-center border border-blue-100 group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">
              <strong className="text-brand-accent">{metrics.newLeadsCount}</strong> fresh &bull;{' '}
              <strong className="text-emerald-600">{metrics.interestedCount}</strong> hot
            </span>
            {metrics.totalLeads > 0 && (
              <button
                onClick={() => setIsClearModalOpen(true)}
                className="text-[11px] font-bold text-rose-500 hover:text-rose-700 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Card 2: Deals & Won Revenue */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:shadow-brand hover:-translate-y-0.5 transition-all relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-600 to-indigo-500" />
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Deals &amp; Revenue</span>
              <div className="flex items-baseline gap-2 mt-1.5">
                <p className="text-3xl font-black text-purple-700 tracking-tight">{metrics.convertedCount}</p>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  {metrics.conversionRate}%
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100 group-hover:scale-105 transition-transform">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-1">
              <IndianRupee className="w-3 h-3 text-emerald-600" />
              Won: <strong className="font-mono text-slate-800">{formatINR(metrics.wonRevenue)}</strong>
            </span>
            <Link to="/pipeline" className="text-[11px] font-bold text-purple-700 hover:underline flex items-center gap-0.5">
              <span>Pipeline</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Card 3: Scheduled Callbacks */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:shadow-brand hover:-translate-y-0.5 transition-all relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-400" />
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Callbacks &amp; Quotes</span>
              <p className="text-3xl font-black text-amber-700 mt-1.5 tracking-tight">{metrics.callbacksDueCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100 group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            {metrics.overdueCallbacks > 0 ? (
              <span className="text-rose-600 font-bold">
                {metrics.overdueCallbacks} overdue follow-up{metrics.overdueCallbacks > 1 ? 's' : ''}
              </span>
            ) : (
              <span className="text-slate-500 font-medium">
                <strong className="text-indigo-700">{metrics.proposalSentCount}</strong> proposals sent
              </span>
            )}
            <Link to="/followups" className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-0.5">
              <span>View</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Card 4: Staff Shift Attendance */}
        <div className="group bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:shadow-brand hover:-translate-y-0.5 transition-all relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Staff Attendance</span>
              <p className="text-3xl font-black text-emerald-700 mt-1.5 tracking-tight">
                {presentCount}
                <span className="text-base font-bold text-slate-400"> / {activeUsersCount}</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 group-hover:scale-105 transition-transform">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${attendancePct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 font-medium">{attendancePct}% punched in today</span>
              <Link to="/attendance" className="font-bold text-emerald-700 hover:underline">
                Sheet &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Pipeline Status Breakdown */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand-accent" />
              <span>IT Solutions Sales Pipeline Breakdown</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Active pipeline potential:{' '}
              <strong className="font-mono text-brand-navy">{formatINR(metrics.activePipelineRevenue)}</strong>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/pipeline" className="text-xs font-bold text-indigo-600 hover:underline">
              Kanban Board &rarr;
            </Link>
            <Link to="/leads" className="text-xs font-bold text-brand-accent hover:underline">
              Leads Directory &rarr;
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(LEAD_STATUS).map(([key, val]) => {
            const count = metrics.statusCounts[val] || 0;
            const pct = metrics.totalLeads > 0 ? Math.round((count / metrics.totalLeads) * 100) : 0;
            const cfg = LEAD_STATUS_CONFIG[val];
            return (
              <div
                key={key}
                className={`p-3.5 rounded-xl border ${cfg.border} ${cfg.bg} flex flex-col justify-between gap-2 hover:shadow-xs transition-all`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[10px] font-extrabold uppercase tracking-wider ${cfg.text} truncate`}>
                    {cfg.label}
                  </span>
                  <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.badge}`} />
                </div>
                <div className="flex items-baseline justify-between">
                  <p className={`text-2xl font-black ${cfg.text}`}>{count}</p>
                  <span className={`text-[10px] font-bold opacity-75 ${cfg.text}`}>{pct}%</span>
                </div>
                <div className="w-full h-1 rounded-full bg-white/70 overflow-hidden">
                  <div className={`h-full rounded-full ${cfg.badge}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Telecaller Performance Table + Live Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Caller Operations Leaderboard */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-brand-accent flex items-center justify-center">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Telecaller Performance &amp; Quotas</h3>
                <p className="text-[11px] text-slate-400">Live lead distribution &amp; conversion leaderboard</p>
              </div>
            </div>
            <Link to="/analytics" className="text-xs font-bold text-brand-accent hover:underline">
              Full Analytics &rarr;
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-2.5 px-3 rounded-tl-lg">Caller</th>
                  <th className="py-2.5 px-3 text-center">Assigned</th>
                  <th className="py-2.5 px-3 text-center">Interested</th>
                  <th className="py-2.5 px-3 text-center">Converted</th>
                  <th className="py-2.5 px-3 text-center">Callbacks</th>
                  <th className="py-2.5 px-3 text-right rounded-tr-lg">Won Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {callerRows.length > 0 ? (
                  callerRows.map(({ caller, assignedCount, interested, converted, callbacks, callerWon, rate }) => {
                    return (
                      <tr key={caller._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={caller.avatar}
                              alt={caller.name}
                              className="w-8 h-8 rounded-xl object-cover ring-2 ring-slate-100"
                            />
                            <div>
                              <p className="font-bold text-slate-900">{caller.name}</p>
                              <p className="text-[10px] text-slate-400">{caller.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-slate-700">
                          {assignedCount}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                            {interested}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold">
                            {converted} ({rate}%)
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold">
                            {callbacks}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-brand-navy">
                          {formatINR(callerWon)}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                      No active telecallers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              IT Specialists: <strong className="text-slate-800">{employees.length}</strong> Engineers &amp; Designers active
            </span>
            <Link to="/team" className="font-bold text-brand-accent hover:underline">
              Manage Team &rarr;
            </Link>
          </div>
        </div>

        {/* Right Col: Live Team Activity Feed */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-brand-accent flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Live Team Feed</h3>
                <p className="text-[11px] text-slate-400">Latest client interactions</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              LIVE
            </span>
          </div>

          <div className="space-y-2.5 max-h-[390px] overflow-y-auto pr-1">
            {latestEvents.length > 0 ? (
              latestEvents.map((event, idx) => {
                const { Icon, bg, label } = getEventBadge(event);
                return (
                  <div
                    key={event._id || idx}
                    className="p-3 rounded-xl bg-slate-50/80 hover:bg-slate-50 border border-slate-200/70 space-y-1.5 text-xs transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${bg}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-bold text-slate-800 truncate">{event.callerName}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium shrink-0">
                        {formatTimeAgo(event.timestamp)}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-snug line-clamp-2">
                      <strong className="text-brand-navy">{event.leadName}</strong> &bull; {event.note}
                    </p>
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-brand-navy text-white">
                        {event.toStatus}
                      </span>
                      <span className="text-[10px] text-slate-400">{label}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 text-center py-8">No recent interactions logged.</p>
            )}
          </div>
        </div>
      </div>

      {/* Clear Leads Modal */}
      <ClearLeadsModal
        isOpen={isClearModalOpen}
        onClose={() => setIsClearModalOpen(false)}
      />
    </div>
  );
};

export default AdminDashboardView;
