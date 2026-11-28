import React, { useState, useMemo } from 'react';
import { useLeads } from '../context/LeadContext';
import { useAuth } from '../context/AuthContext';
import { LEAD_STATUS } from '../types/constants';
import ProposalGeneratorModal from '../components/leads/ProposalGeneratorModal';
import LeadDetailModal from '../components/leads/LeadDetailModal';
import { getCleanWhatsAppPhone } from '../components/leads/UnifiedLeadHistory';
import {
  Kanban,
  IndianRupee,
  Search,
  Phone,
  MessageCircle,
  FileText,
  Eye,
  Building,
  Sparkles,
  Check,
  Pencil,
  Clock,
  Award,
  TrendingUp,
  GripVertical,
  X,
} from 'lucide-react';

const PIPELINE_COLUMNS = [
  {
    status: LEAD_STATUS.NEW,
    title: 'New Leads',
    accent: 'border-t-blue-500',
    badge: 'bg-blue-100 text-blue-800',
    dot: 'bg-blue-500',
  },
  {
    status: LEAD_STATUS.INTERESTED,
    title: 'Interested',
    accent: 'border-t-emerald-500',
    badge: 'bg-emerald-100 text-emerald-800',
    dot: 'bg-emerald-500',
  },
  {
    status: LEAD_STATUS.CALLBACK_REQUIRED,
    title: 'Callback Due',
    accent: 'border-t-amber-500',
    badge: 'bg-amber-100 text-amber-800',
    dot: 'bg-amber-500',
  },
  {
    status: LEAD_STATUS.PROPOSAL_SENT,
    title: 'Proposal Sent',
    accent: 'border-t-indigo-600',
    badge: 'bg-indigo-100 text-indigo-800',
    dot: 'bg-indigo-600',
  },
  {
    status: LEAD_STATUS.CONVERTED,
    title: 'Converted / Won',
    accent: 'border-t-purple-600',
    badge: 'bg-purple-100 text-purple-800',
    dot: 'bg-purple-600',
  },
];

const formatINR = (val) => `₹${(Number(val) || 0).toLocaleString('en-IN')}`;

export const PipelinePage = () => {
  const {
    accessibleLeads = [],
    callers = [],
    updateLeadStatus,
    updateDealValue,
    logWhatsAppMessage,
  } = useLeads();
  const { isAdmin, currentUser } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [callerFilter, setCallerFilter] = useState('ALL');
  const [draggingLeadId, setDraggingLeadId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  // Modals
  const [proposalLead, setProposalLead] = useState(null);
  const [detailLead, setDetailLead] = useState(null);

  // Inline Deal Value Edit
  const [editingDealId, setEditingDealId] = useState(null);
  const [editingDealVal, setEditingDealVal] = useState('');

  // Callback prompt when dragging to Callback Required without callbackDate
  const [callbackPromptLead, setCallbackPromptLead] = useState(null);
  const [promptCallbackDate, setPromptCallbackDate] = useState('');

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accessibleLeads
      .filter((l) => {
        if (!q) return true;
        return (
          l.name?.toLowerCase().includes(q) ||
          l.phone?.toLowerCase().includes(q) ||
          l.company?.toLowerCase().includes(q) ||
          l.service?.toLowerCase().includes(q)
        );
      })
      .filter((l) => {
        if (!isAdmin || callerFilter === 'ALL') return true;
        const leadCallerId =
          typeof l.assignedTo === 'object' && l.assignedTo?._id
            ? String(l.assignedTo._id)
            : l.assignedTo
            ? String(l.assignedTo)
            : null;
        return leadCallerId === String(callerFilter);
      });
  }, [accessibleLeads, searchQuery, callerFilter, isAdmin]);

  // Revenue KPIs
  const revenueStats = useMemo(() => {
    const activeStatuses = [
      LEAD_STATUS.NEW,
      LEAD_STATUS.INTERESTED,
      LEAD_STATUS.CALLBACK_REQUIRED,
      LEAD_STATUS.PROPOSAL_SENT,
    ];
    let pipelineValue = 0;
    let proposalValue = 0;
    let wonValue = 0;
    let wonCount = 0;

    filteredLeads.forEach((l) => {
      const val = Number(l.dealValue) || 0;
      if (activeStatuses.includes(l.status)) pipelineValue += val;
      if (l.status === LEAD_STATUS.PROPOSAL_SENT) proposalValue += val;
      if (l.status === LEAD_STATUS.CONVERTED) {
        wonValue += val;
        wonCount += 1;
      }
    });

    return {
      pipelineValue,
      proposalValue,
      wonValue,
      wonCount,
      totalActiveCount: filteredLeads.filter((l) => activeStatuses.includes(l.status)).length,
    };
  }, [filteredLeads]);

  const handleMoveLeadToStage = async (lead, targetStatus) => {
    if (!lead || lead.status === targetStatus) return;

    if (targetStatus === LEAD_STATUS.CALLBACK_REQUIRED && !lead.callbackDate) {
      // Default tomorrow 11:00 AM
      const d = new Date(Date.now() + 24 * 3600 * 1000);
      d.setHours(11, 0, 0, 0);
      const offsetMs = d.getTimezoneOffset() * 60000;
      setPromptCallbackDate(new Date(d.getTime() - offsetMs).toISOString().slice(0, 16));
      setCallbackPromptLead(lead);
      return;
    }

    await updateLeadStatus(
      lead._id,
      targetStatus,
      `Moved to "${targetStatus}" on Revenue Pipeline`,
      targetStatus === LEAD_STATUS.CALLBACK_REQUIRED ? lead.callbackDate : null,
      { type: 'status', channel: 'Pipeline' }
    );
  };

  const handleConfirmCallbackMove = async (e) => {
    e.preventDefault();
    if (!callbackPromptLead || !promptCallbackDate) return;
    await updateLeadStatus(
      callbackPromptLead._id,
      LEAD_STATUS.CALLBACK_REQUIRED,
      `Moved to Callback Required on Revenue Pipeline`,
      promptCallbackDate,
      { type: 'status', channel: 'Pipeline' }
    );
    setCallbackPromptLead(null);
    setPromptCallbackDate('');
  };

  const handleSaveInlineDeal = async (leadId) => {
    await updateDealValue(leadId, editingDealVal);
    setEditingDealId(null);
    setEditingDealVal('');
  };

  return (
    <div className="space-y-5">
      {/* Top Revenue Pipeline Hero */}
      <div className="bg-gradient-to-r from-brand-navy via-brand-navy-light to-indigo-950 rounded-2xl p-4 sm:p-6 text-white shadow-brand relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-72 h-72 bg-brand-accent/25 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-blue-200">
              <Kanban className="w-3.5 h-3.5 text-brand-accent" />
              <span>Deal &amp; Quotation Tracking</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Revenue Pipeline (Kanban Board)
            </h1>
            <p className="text-xs text-blue-200/80 max-w-2xl">
              Drag &amp; drop leads across stages, update expected deal values (₹), and send 1-click PDF or WhatsApp quotations.
            </p>
          </div>

          {/* Revenue KPI Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15">
              <p className="text-[10px] text-blue-200 uppercase font-bold flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-blue-300" />
                Active Pipeline
              </p>
              <p className="text-base sm:text-lg font-black font-mono text-white mt-0.5">
                {formatINR(revenueStats.pipelineValue)}
              </p>
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-indigo-500/25 border border-indigo-400/30">
              <p className="text-[10px] text-indigo-200 uppercase font-bold flex items-center gap-1">
                <FileText className="w-3 h-3 text-indigo-300" />
                Proposal Sent
              </p>
              <p className="text-base sm:text-lg font-black font-mono text-indigo-200 mt-0.5">
                {formatINR(revenueStats.proposalValue)}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 px-3.5 py-2.5 rounded-xl bg-emerald-500/25 border border-emerald-400/30">
              <p className="text-[10px] text-emerald-200 uppercase font-bold flex items-center gap-1">
                <Award className="w-3 h-3 text-emerald-300" />
                Won ({revenueStats.wonCount})
              </p>
              <p className="text-base sm:text-lg font-black font-mono text-emerald-300 mt-0.5">
                {formatINR(revenueStats.wonValue)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search deal by client, company, phone, service..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent/30 focus:border-brand-accent"
          />
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <select
              value={callerFilter}
              onChange={(e) => setCallerFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-semibold focus:outline-none"
            >
              <option value="ALL">All Callers</option>
              {callers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-3 py-2 rounded-xl">
            Tip: Drag cards between columns
          </span>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex gap-4 overflow-x-auto pb-4 items-start">
        {PIPELINE_COLUMNS.map((col) => {
          const columnLeads = filteredLeads.filter((l) => l.status === col.status);
          const columnRevenue = columnLeads.reduce((sum, l) => sum + (Number(l.dealValue) || 0), 0);
          const isOver = dragOverStatus === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStatus(col.status);
              }}
              onDragLeave={() => setDragOverStatus(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverStatus(null);
                const leadId = e.dataTransfer.getData('text/plain') || draggingLeadId;
                const draggedLead = accessibleLeads.find((l) => String(l._id) === String(leadId));
                if (draggedLead) {
                  handleMoveLeadToStage(draggedLead, col.status);
                }
                setDraggingLeadId(null);
              }}
              className={`min-w-[290px] w-[290px] sm:w-[310px] shrink-0 rounded-2xl border-t-4 border transition-all flex flex-col ${
                col.accent
              } ${
                isOver
                  ? 'bg-blue-50/80 border-brand-accent ring-2 ring-brand-accent/30 shadow-brand'
                  : 'bg-slate-100/80 border-slate-200'
              }`}
            >
              {/* Column Header */}
              <div className="p-3.5 bg-white rounded-t-xl border-b border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      {col.title}
                    </h3>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${col.badge}`}>
                    {columnLeads.length}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                  <span className="text-slate-500 font-medium">Expected Value</span>
                  <span className="font-mono font-extrabold text-brand-navy">
                    {formatINR(columnRevenue)}
                  </span>
                </div>
              </div>

              {/* Cards Stack */}
              <div className="p-2.5 space-y-2.5 max-h-[600px] overflow-y-auto">
                {columnLeads.length > 0 ? (
                  columnLeads.map((lead) => {
                    const isEditingDeal = editingDealId === lead._id;
                    const proposalsCount = lead.proposals?.length || 0;

                    return (
                      <div
                        key={lead._id}
                        draggable
                        onDragStart={(e) => {
                          setDraggingLeadId(lead._id);
                          e.dataTransfer.setData('text/plain', lead._id);
                        }}
                        onDragEnd={() => {
                          setDraggingLeadId(null);
                          setDragOverStatus(null);
                        }}
                        className={`bg-white rounded-xl p-3.5 border border-slate-200 shadow-sm hover:shadow-md hover:border-brand-accent/50 transition-all cursor-grab active:cursor-grabbing space-y-2.5 ${
                          draggingLeadId === lead._id ? 'opacity-50 scale-[0.98]' : ''
                        }`}
                      >
                        {/* Top row */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <GripVertical className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                              <h4 className="text-xs font-bold text-slate-900 truncate">
                                {lead.name}
                              </h4>
                            </div>
                            {lead.company && (
                              <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 pl-5 truncate">
                                <Building className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{lead.company}</span>
                              </p>
                            )}
                          </div>

                          {/* Stage quick-switch dropdown (mobile/accessibility) */}
                          <select
                            value={lead.status}
                            onChange={(e) => handleMoveLeadToStage(lead, e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 cursor-pointer"
                            title="Move to stage"
                          >
                            {PIPELINE_COLUMNS.map((c) => (
                              <option key={c.status} value={c.status}>
                                {c.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Service & Proposal Badge */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-brand-navy text-[10px] font-semibold border border-blue-100 truncate max-w-[190px]">
                            <Sparkles className="w-2.5 h-2.5 text-brand-accent shrink-0" />
                            <span className="truncate">{lead.service || 'IT Service'}</span>
                          </span>
                          {proposalsCount > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                              {proposalsCount} Quote{proposalsCount > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>

                        {/* Deal Value (INR) Box with Inline Edit */}
                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase text-slate-400">
                            Deal Value
                          </span>
                          {isEditingDeal ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="0"
                                autoFocus
                                value={editingDealVal}
                                onChange={(e) => setEditingDealVal(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveInlineDeal(lead._id);
                                  if (e.key === 'Escape') setEditingDealId(null);
                                }}
                                className="w-24 px-2 py-0.5 text-xs font-mono font-bold rounded border border-brand-accent bg-white text-right"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveInlineDeal(lead._id)}
                                className="p-1 rounded bg-emerald-500 text-white"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDealId(lead._id);
                                setEditingDealVal(String(lead.dealValue || 0));
                              }}
                              className="flex items-center gap-1 text-xs font-mono font-extrabold text-brand-navy hover:text-brand-accent group"
                              title="Click to edit deal value (₹)"
                            >
                              <span>{formatINR(lead.dealValue)}</span>
                              <Pencil className="w-2.5 h-2.5 text-slate-400 group-hover:text-brand-accent" />
                            </button>
                          )}
                        </div>

                        {/* Footer Actions */}
                        <div className="pt-1 border-t border-slate-100 flex items-center justify-between gap-1.5">
                          <span className="text-[10px] text-slate-500 font-medium truncate">
                            {lead.assignedToName || 'Unassigned'}
                          </span>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setProposalLead(lead)}
                              className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-bold flex items-center gap-1 transition-colors"
                              title="Generate Proposal / Quotation"
                            >
                              <IndianRupee className="w-2.5 h-2.5" />
                              <span>Quote</span>
                            </button>

                            <a
                              href={`tel:${lead.phone}`}
                              className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-brand-accent border border-blue-100 transition-colors"
                              title={`Call ${lead.phone}`}
                            >
                              <Phone className="w-3 h-3" />
                            </a>

                            <a
                              href={`https://wa.me/${getCleanWhatsAppPhone(lead.phone)}?text=${encodeURIComponent(
                                `Hello ${lead.name}, following up from Qevnaro IT Solutions regarding your ${lead.service || 'project'} proposal.`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() =>
                                logWhatsAppMessage(
                                  lead._id,
                                  `Hello ${lead.name}, following up from Qevnaro IT Solutions regarding your ${lead.service || 'project'} proposal.`,
                                  'Pipeline WhatsApp'
                                )
                              }
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 transition-colors"
                              title="WhatsApp"
                            >
                              <MessageCircle className="w-3 h-3" />
                            </a>

                            <button
                              type="button"
                              onClick={() => setDetailLead(lead)}
                              className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-200 text-slate-600 transition-colors"
                              title="Open Unified History"
                            >
                              <Eye className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-10 text-center text-[11px] text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                    Drop leads here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Callback Date Modal when dragging to Callback Required */}
      {callbackPromptLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm modal-fade-in"
          onClick={() => setCallbackPromptLead(null)}
        >
          <form
            onSubmit={handleConfirmCallbackMove}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-sm p-5 shadow-brand-lg border border-slate-200 space-y-4 modal-slide-up"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-500" />
                Schedule Callback Time
              </h3>
              <button
                type="button"
                onClick={() => setCallbackPromptLead(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Select follow-up date &amp; time for <strong>{callbackPromptLead.name}</strong>:
            </p>
            <input
              type="datetime-local"
              required
              value={promptCallbackDate}
              onChange={(e) => setPromptCallbackDate(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-amber-300 bg-amber-50/50 font-semibold"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCallbackPromptLead(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-bold rounded-xl bg-brand-navy text-white"
              >
                Save &amp; Move
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Proposal / Estimate Generator Modal */}
      {proposalLead && (
        <ProposalGeneratorModal
          lead={proposalLead}
          isOpen={!!proposalLead}
          onClose={() => setProposalLead(null)}
        />
      )}

      {/* Lead Unified History Modal */}
      {detailLead && (
        <LeadDetailModal
          lead={detailLead}
          isOpen={!!detailLead}
          onClose={() => setDetailLead(null)}
        />
      )}
    </div>
  );
};

export default PipelinePage;
