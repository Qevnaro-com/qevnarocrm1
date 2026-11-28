import React, { useState, useMemo } from 'react';
import { useLeads } from '../context/LeadContext';
import { useAuth } from '../context/AuthContext';
import { LEAD_STATUS } from '../types/constants';
import ClientFollowupCard from '../components/followups/ClientFollowupCard';
import LeadDetailModal from '../components/leads/LeadDetailModal';
import { Link } from 'react-router-dom';
import {
  UserCheck,
  Search,
  Filter,
  Calendar,
  Clock,
  Sparkles,
  Star,
  Users,
  Flame,
  PhoneCall,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Plus,
} from 'lucide-react';

export const FollowupsPage = () => {
  const { accessibleLeads = [], callers = [] } = useLeads();
  const { isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'DUE_TODAY' | 'INTERESTED' | 'CALLBACKS' | 'STARRED' | 'CONVERTED'
  const [searchQuery, setSearchQuery] = useState('');
  const [callerFilter, setCallerFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('CALLBACK_DATE'); // 'CALLBACK_DATE' | 'RECENT' | 'NAME'
  const [selectedLeadForDetails, setSelectedLeadForDetails] = useState(null);

  // All active follow-up clients (Interested, Callback, Connected with notes, Starred, Converted)
  const allFollowupClients = useMemo(() => {
    return accessibleLeads.filter((l) => {
      const isHotOrFollowup =
        l.isStarred ||
        l.status === LEAD_STATUS.INTERESTED ||
        l.status === LEAD_STATUS.PROPOSAL_SENT ||
        l.status === LEAD_STATUS.CALLBACK_REQUIRED ||
        l.status === LEAD_STATUS.CONVERTED ||
        (l.status === 'Connected' && (l.notes || l.history?.length > 0)) ||
        Boolean(l.callbackDate);
      return isHotOrFollowup;
    });
  }, [accessibleLeads]);

  // Specific counts
  const now = new Date();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  const dueTodayCount = useMemo(() => {
    return allFollowupClients.filter((l) => {
      if (!l.callbackDate) return false;
      const cb = new Date(l.callbackDate);
      return cb <= todayEnd;
    }).length;
  }, [allFollowupClients, todayEnd]);

  const interestedCount = useMemo(() => {
    return allFollowupClients.filter((l) => l.status === LEAD_STATUS.INTERESTED).length;
  }, [allFollowupClients]);

  const callbacksCount = useMemo(() => {
    return allFollowupClients.filter((l) => l.status === LEAD_STATUS.CALLBACK_REQUIRED).length;
  }, [allFollowupClients]);

  const starredCount = useMemo(() => {
    return allFollowupClients.filter((l) => l.isStarred).length;
  }, [allFollowupClients]);

  const convertedCount = useMemo(() => {
    return allFollowupClients.filter((l) => l.status === LEAD_STATUS.CONVERTED).length;
  }, [allFollowupClients]);

  // Filtered & Sorted Leads
  const filteredClients = useMemo(() => {
    return allFollowupClients
      .filter((lead) => {
        // Tab Filtering
        if (activeTab === 'DUE_TODAY') {
          if (!lead.callbackDate) return false;
          return new Date(lead.callbackDate) <= todayEnd;
        }
        if (activeTab === 'INTERESTED') {
          return lead.status === LEAD_STATUS.INTERESTED;
        }
        if (activeTab === 'CALLBACKS') {
          return lead.status === LEAD_STATUS.CALLBACK_REQUIRED;
        }
        if (activeTab === 'STARRED') {
          return lead.isStarred;
        }
        if (activeTab === 'CONVERTED') {
          return lead.status === LEAD_STATUS.CONVERTED;
        }
        return true;
      })
      .filter((lead) => {
        // Caller filter for Admin
        if (!isAdmin || callerFilter === 'ALL') return true;
        const leadCallerId = typeof lead.assignedTo === 'object' && lead.assignedTo?._id 
          ? String(lead.assignedTo._id) 
          : (lead.assignedTo ? String(lead.assignedTo) : null);
        return leadCallerId === String(callerFilter) || (lead.assignedToName && callers.find((c) => String(c._id) === String(callerFilter))?.name === lead.assignedToName);
      })
      .filter((lead) => {
        // Search query
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase().trim();
        return (
          lead.name?.toLowerCase().includes(q) ||
          lead.phone?.includes(q) ||
          lead.company?.toLowerCase().includes(q) ||
          lead.city?.toLowerCase().includes(q) ||
          lead.service?.toLowerCase().includes(q) ||
          lead.notes?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Starred leads always float higher
        if (a.isStarred && !b.isStarred) return -1;
        if (!a.isStarred && b.isStarred) return 1;

        if (sortBy === 'CALLBACK_DATE') {
          if (a.callbackDate && b.callbackDate) return new Date(a.callbackDate) - new Date(b.callbackDate);
          if (a.callbackDate) return -1;
          if (b.callbackDate) return 1;
        }
        if (sortBy === 'RECENT') {
          const aTime = a.updatedAt || a.lastContactedAt || 0;
          const bTime = b.updatedAt || b.lastContactedAt || 0;
          return new Date(bTime) - new Date(aTime);
        }
        if (sortBy === 'NAME') {
          return (a.name || '').localeCompare(b.name || '');
        }
        return 0;
      });
  }, [allFollowupClients, activeTab, callerFilter, searchQuery, sortBy, isAdmin, callers, todayEnd]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-brand-navy via-brand-navy-light to-brand-navy rounded-2xl p-4 sm:p-6 text-white shadow-brand relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-brand-accent/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-blue-200">
              <UserCheck className="w-3.5 h-3.5 text-brand-accent" />
              <span>Personal Client Workspace &bull; व्यक्तिगत स्पेस</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Client Follow-up Space
            </h1>
            <p className="text-xs text-blue-200/80 max-w-xl">
              All your high-intent clients, upcoming callbacks, and active follow-ups in one personal hub. Direct 1-click calls and WhatsApp — never search for phone numbers again!
            </p>
          </div>

          {/* Quick Metrics Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-center min-w-[70px]">
              <span className="block text-lg font-black text-white">{allFollowupClients.length}</span>
              <span className="text-[10px] text-blue-200 font-medium">In Pipeline</span>
            </div>

            <div className={`px-3 py-2 rounded-xl border text-center min-w-[70px] ${
              dueTodayCount > 0 ? 'bg-rose-500/30 border-rose-400 text-rose-200 animate-pulse' : 'bg-white/10 border-white/10 text-blue-200'
            }`}>
              <span className="block text-lg font-black text-white">{dueTodayCount}</span>
              <span className="text-[10px] font-bold">Due Today</span>
            </div>

            <div className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-center min-w-[70px]">
              <span className="block text-lg font-black text-emerald-300">{interestedCount}</span>
              <span className="text-[10px] text-emerald-200 font-bold">Interested</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs (Urgent / Categories) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
            activeTab === 'ALL'
              ? 'bg-brand-navy text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>All Clients ({allFollowupClients.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('DUE_TODAY')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
            activeTab === 'DUE_TODAY'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-white text-rose-700 hover:bg-rose-50 border border-rose-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Due Today / Overdue ({dueTodayCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('INTERESTED')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
            activeTab === 'INTERESTED'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-200'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          <span>Hot Interested ({interestedCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('CALLBACKS')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
            activeTab === 'CALLBACKS'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-amber-700 hover:bg-amber-50 border border-amber-200'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Scheduled Callbacks ({callbacksCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('STARRED')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
            activeTab === 'STARRED'
              ? 'bg-amber-500 text-white shadow-sm'
              : 'bg-white text-amber-700 hover:bg-amber-50 border border-amber-200'
          }`}
        >
          <Star className="w-3.5 h-3.5 fill-current" />
          <span>VIP Starred ({starredCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('CONVERTED')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
            activeTab === 'CONVERTED'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-blue-700 hover:bg-blue-50 border border-blue-200'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Won / Converted ({convertedCount})</span>
        </button>
      </div>

      {/* Search and Secondary Controls */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Quick search client by name, phone, company, city, or note..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent/30 focus:border-brand-accent transition-all"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Admin Caller Filter */}
          {isAdmin && (
            <select
              value={callerFilter}
              onChange={(e) => setCallerFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Callers</option>
              {callers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          {/* Sort Selector */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none"
          >
            <option value="CALLBACK_DATE">Sort: Next Callback Due</option>
            <option value="RECENT">Sort: Recently Contacted</option>
            <option value="NAME">Sort: Client Name</option>
          </select>
        </div>
      </div>

      {/* Grid of Client Follow-up Cards */}
      {filteredClients.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClients.map((client) => (
            <ClientFollowupCard
              key={client._id}
              lead={client}
              onViewDetails={(l) => setSelectedLeadForDetails(l)}
            />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center max-w-lg mx-auto shadow-xs space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-brand-accent flex items-center justify-center mx-auto shadow-xs">
            <UserCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-bold text-base text-slate-800">
              {searchQuery ? 'No matching clients found' : 'No follow-up clients in this tab'}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              {searchQuery
                ? `No clients matched "${searchQuery}". Try searching with another name or phone number.`
                : 'Clients marked as "Interested", "Callback Required", or Starred (VIP) appear here automatically for easy 1-click follow-ups.'}
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              to="/calling"
              className="px-4 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition-all"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Go to Telecalling</span>
            </Link>
            <Link
              to="/leads"
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-all"
            >
              <span>View All Leads</span>
            </Link>
          </div>
        </div>
      )}

      {/* Lead Details Modal for full timeline */}
      {selectedLeadForDetails && (
        <LeadDetailModal
          lead={selectedLeadForDetails}
          isOpen={!!selectedLeadForDetails}
          onClose={() => setSelectedLeadForDetails(null)}
        />
      )}
    </div>
  );
};

export default FollowupsPage;
