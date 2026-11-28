import React, { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLeads } from '../context/LeadContext';
import { useAuth } from '../context/AuthContext';
import { LEAD_STATUS, LEAD_STATUS_CONFIG } from '../types/constants';
import UnifiedLeadHistory, { classifyHistoryEvent } from '../components/leads/UnifiedLeadHistory';
import {
  History,
  Search,
  Phone,
  PhoneCall,
  MessageCircle,
  StickyNote,
  Building,
  MapPin,
  Copy,
  Check,
  ArrowUpRight,
  Sparkles,
  Users,
} from 'lucide-react';

export const LeadHistoryPage = () => {
  const { accessibleLeads = [], setCurrentLeadIndex } = useLeads();
  const { isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState('ALL'); // ALL | call | note | whatsapp
  const [selectedLeadId, setSelectedLeadId] = useState(
    location.state?.leadId || null
  );
  const [copied, setCopied] = useState(false);

  // Sync if navigated here with a specific leadId in router state
  useEffect(() => {
    if (location.state?.leadId) {
      setSelectedLeadId(location.state.leadId);
    }
  }, [location.state?.leadId]);

  // Global stats across accessible leads
  const aggregateStats = useMemo(() => {
    let calls = 0;
    let notes = 0;
    let whatsapp = 0;
    let total = 0;

    accessibleLeads.forEach((lead) => {
      (lead.history || []).forEach((ev) => {
        total += 1;
        const kind = classifyHistoryEvent(ev);
        if (kind === 'whatsapp') whatsapp += 1;
        else if (kind === 'note') notes += 1;
        else if (kind === 'call') calls += 1;
      });
    });

    return { total, calls, notes, whatsapp };
  }, [accessibleLeads]);

  // Filter & sort leads (most recently interacted first)
  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accessibleLeads
      .filter((lead) => {
        if (!q) return true;
        return (
          lead.name?.toLowerCase().includes(q) ||
          lead.phone?.toLowerCase().includes(q) ||
          lead.company?.toLowerCase().includes(q) ||
          lead.city?.toLowerCase().includes(q) ||
          lead.notes?.toLowerCase().includes(q)
        );
      })
      .filter((lead) => {
        if (channelFilter === 'ALL') return true;
        return (lead.history || []).some((ev) => classifyHistoryEvent(ev) === channelFilter);
      })
      .sort((a, b) => {
        const aTime = new Date(a.lastContactedAt || a.updatedAt || 0).getTime();
        const bTime = new Date(b.lastContactedAt || b.updatedAt || 0).getTime();
        return bTime - aTime;
      });
  }, [accessibleLeads, searchQuery, channelFilter]);

  // Resolve currently selected lead (fallback to first filtered lead)
  const selectedLead = useMemo(() => {
    if (selectedLeadId) {
      const found = accessibleLeads.find((l) => String(l._id) === String(selectedLeadId));
      if (found) return found;
    }
    return filteredLeads[0] || null;
  }, [accessibleLeads, filteredLeads, selectedLeadId]);

  const handleCopyPhone = (phone) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleOpenInDialer = (lead) => {
    if (!lead) return;
    const idx = accessibleLeads.findIndex((l) => String(l._id) === String(lead._id));
    if (idx !== -1) {
      setCurrentLeadIndex(idx);
    }
    navigate('/calling');
  };

  const selectedStatusCfg = selectedLead
    ? LEAD_STATUS_CONFIG[selectedLead.status] || LEAD_STATUS_CONFIG[LEAD_STATUS.NEW]
    : null;

  return (
    <div className="space-y-5">
      {/* Top Hero Banner */}
      <div className="bg-gradient-to-r from-brand-navy via-brand-navy-light to-brand-navy rounded-2xl p-4 sm:p-6 text-white shadow-brand relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-64 h-64 bg-brand-accent/25 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-blue-200">
              <History className="w-3.5 h-3.5 text-brand-accent" />
              <span>Unified Timeline Hub</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Lead History &amp; Communication Logs
            </h1>
            <p className="text-xs text-blue-200/80 max-w-2xl">
              Purani calls, internal notes, aur WhatsApp messages sab kuch ek hi dedicated screen par — kisi bhi lead ko select karein aur poori timeline dekhein.
            </p>
          </div>

          {/* Summary Pills */}
          <div className="grid grid-cols-4 gap-2 shrink-0">
            <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-center">
              <p className="text-[10px] text-blue-200 uppercase font-semibold">Total</p>
              <p className="text-base sm:text-lg font-black text-white">{aggregateStats.total}</p>
            </div>
            <div className="px-3 py-2 rounded-xl bg-blue-500/20 border border-blue-400/30 text-center">
              <p className="text-[10px] text-blue-200 uppercase font-semibold">Calls</p>
              <p className="text-base sm:text-lg font-black text-blue-300">{aggregateStats.calls}</p>
            </div>
            <div className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/30 text-center">
              <p className="text-[10px] text-amber-200 uppercase font-semibold">Notes</p>
              <p className="text-base sm:text-lg font-black text-amber-300">{aggregateStats.notes}</p>
            </div>
            <div className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-center">
              <p className="text-[10px] text-emerald-200 uppercase font-semibold">WhatsApp</p>
              <p className="text-base sm:text-lg font-black text-emerald-300">{aggregateStats.whatsapp}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Master-Detail Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Leads Directory List */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-3.5 border-b border-slate-100 space-y-2.5 bg-slate-50/70">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search lead by name, phone, city..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent/30 focus:border-brand-accent"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {[
                { id: 'ALL', label: 'All Leads' },
                { id: 'call', label: 'Calls' },
                { id: 'note', label: 'Notes' },
                { id: 'whatsapp', label: 'WhatsApp' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChannelFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all ${
                    channelFilter === tab.id
                      ? 'bg-brand-navy text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto">
            {filteredLeads.length > 0 ? (
              filteredLeads.map((lead) => {
                const isSelected = selectedLead && String(selectedLead._id) === String(lead._id);
                const statusCfg = LEAD_STATUS_CONFIG[lead.status] || LEAD_STATUS_CONFIG[LEAD_STATUS.NEW];
                const eventsCount = lead.history?.length || 0;
                const waCount = (lead.history || []).filter(
                  (e) => classifyHistoryEvent(e) === 'whatsapp'
                ).length;
                const callCount = (lead.history || []).filter(
                  (e) => classifyHistoryEvent(e) === 'call'
                ).length;

                return (
                  <button
                    key={lead._id}
                    type="button"
                    onClick={() => setSelectedLeadId(lead._id)}
                    className={`w-full p-3.5 text-left transition-all flex items-start justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-blue-50/80 border-l-4 border-l-brand-accent'
                        : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 truncate">{lead.name}</p>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold border shrink-0 ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                        >
                          {lead.status}
                        </span>
                      </div>

                      <p className="text-[11px] font-mono font-semibold text-brand-accent truncate">
                        {lead.phone}
                        {lead.company ? ` • ${lead.company}` : ''}
                      </p>

                      <div className="flex items-center gap-2 text-[10px] text-slate-500">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-blue-700">
                          <PhoneCall className="w-2.5 h-2.5" />
                          {callCount}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700">
                          <MessageCircle className="w-2.5 h-2.5" />
                          {waCount}
                        </span>
                        <span className="text-slate-300">&bull;</span>
                        <span>{eventsCount} total logs</span>
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                <Users className="w-7 h-7 text-slate-300 mx-auto" />
                <p>No leads matched your filter.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Selected Lead Header + Full Unified Lead History */}
        <div className="lg:col-span-8 space-y-4">
          {selectedLead ? (
            <>
              {/* Selected Lead Summary Bar */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 truncate">
                      {selectedLead.name}
                    </h2>
                    {selectedStatusCfg && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${selectedStatusCfg.bg} ${selectedStatusCfg.text} ${selectedStatusCfg.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${selectedStatusCfg.badge}`} />
                        {selectedLead.status}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="font-mono font-bold text-brand-navy flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-brand-accent" />
                      {selectedLead.phone}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyPhone(selectedLead.phone)}
                      className="text-slate-400 hover:text-brand-accent flex items-center gap-1 text-[11px] font-semibold"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    {selectedLead.company && (
                      <span className="flex items-center gap-1">
                        <Building className="w-3.5 h-3.5 text-slate-400" />
                        {selectedLead.company}
                      </span>
                    )}
                    {selectedLead.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {selectedLead.city}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`tel:${selectedLead.phone}`}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Now</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleOpenInDialer(selectedLead)}
                    className="px-3.5 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-brand-accent" />
                    <span>Open in Dialer</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Unified History Timeline */}
              <UnifiedLeadHistory
                lead={selectedLead}
                maxHeightClass="max-h-[480px]"
                allowQuickActions={true}
              />
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-brand-accent mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">Select a Lead to View History</h3>
              <p className="text-xs text-slate-500">
                Choose any lead from the left list to inspect calls, notes, and WhatsApp history on one screen.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadHistoryPage;
