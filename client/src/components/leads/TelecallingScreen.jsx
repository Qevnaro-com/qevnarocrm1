import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLeads } from '../../context/LeadContext';
import { useAuth } from '../../context/AuthContext';
import { LEAD_STATUS, LEAD_STATUS_CONFIG } from '../../types/constants';
import { getCleanWhatsAppPhone } from './UnifiedLeadHistory';
import CallScriptSidePanel from './CallScriptSidePanel';
import ProposalGeneratorModal from './ProposalGeneratorModal';
import {
  Phone,
  Copy,
  Check,
  ChevronRight,
  ChevronLeft,
  Clock,
  MapPin,
  Building,
  Mail,
  Send,
  AlertCircle,
  Sparkles,
  PhoneCall,
  CheckCircle2,
  ArrowRight,
  MessageCircle,
  X,
  ExternalLink,
  Trash2,
  BookOpen,
  History,
  FileText,
  IndianRupee,
} from 'lucide-react';

const formatForDateTimeLocal = (dateVal) => {
  if (!dateVal) return '';
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '';
    const offsetMs = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
  } catch {
    return '';
  }
};

const WHATSAPP_TEMPLATES = [
  {
    id: 'intro',
    title: 'Introduction & Free Consultation',
    label: '👋 Intro & Consultation',
    template: (lead, caller) =>
      `Hello ${lead?.name || 'Sir/Madam'},\n\nThis is ${
        caller?.name || 'our team'
      } from Qevnaro IT Solutions. We received your inquiry regarding *${
        lead?.service || 'Custom IT & Web Development'
      }*.\n\nWe would love to connect for a quick 5-minute discussion to understand your project scope and provide a free estimate.\n\nPlease let us know what time works best for you today.\n\nBest regards,\n${
        caller?.name || 'Qevnaro Team'
      }\nQevnaro IT Solutions`,
  },
  {
    id: 'callback',
    title: 'Scheduled Callback Follow-up',
    label: '⏰ Callback Follow-up',
    template: (lead, caller) =>
      `Hi ${lead?.name || 'there'},\n\nFollowing up as requested regarding your *${
        lead?.service || 'IT'
      }* project with Qevnaro.\n\nAre you available for a brief phone or Google Meet call today?\n\nLooking forward to hearing from you,\n${
        caller?.name || 'Qevnaro Team'
      }`,
  },
  {
    id: 'portfolio',
    title: 'Portfolio & Proposal Link',
    label: '📁 Portfolio & Proposal',
    template: (lead, caller) =>
      `Hello ${lead?.name || 'Sir/Madam'},\n\nSharing our latest portfolio of high-performance React/Next.js web apps and UI/UX designs for ${
        lead?.company || 'your brand'
      }:\n🌐 https://qevnaro.com/portfolio\n\nLet us know if you would like to see a custom proposal tailored for your project.\n\nBest regards,\n${
        caller?.name || 'Qevnaro Team'
      }`,
  },
];

export const TelecallingScreen = () => {
  const {
    accessibleLeads,
    updateLeadStatus,
    logWhatsAppMessage,
    deleteLead,
    currentLeadIndex,
    setCurrentLeadIndex,
  } = useLeads();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // Clamp index safely when leads list changes
  const safeIndex =
    accessibleLeads.length > 0
      ? Math.min(Math.max(0, currentLeadIndex), accessibleLeads.length - 1)
      : 0;

  useEffect(() => {
    if (safeIndex !== currentLeadIndex) {
      setCurrentLeadIndex(safeIndex);
    }
  }, [safeIndex, currentLeadIndex, setCurrentLeadIndex]);

  const [copied, setCopied] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [callbackDateTime, setCallbackDateTime] = useState('');
  const [dealValueInput, setDealValueInput] = useState('');
  const [statusError, setStatusError] = useState('');
  const [statusSuccessMessage, setStatusSuccessMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Side panel & proposal modal state
  const [isScriptPanelOpen, setIsScriptPanelOpen] = useState(true);
  const [showProposalModal, setShowProposalModal] = useState(false);

  // WhatsApp template modal states
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('intro');
  const [customWhatsAppMsg, setCustomWhatsAppMsg] = useState('');

  const activeLead = accessibleLeads[safeIndex] || null;

  // Sync state when activeLead changes
  useEffect(() => {
    if (activeLead) {
      setSelectedStatus(activeLead.status || LEAD_STATUS.NEW);
      setCallbackDateTime(formatForDateTimeLocal(activeLead.callbackDate));
      setDealValueInput(activeLead.dealValue ? String(activeLead.dealValue) : '');
      setNoteText('');
      setStatusError('');
      setStatusSuccessMessage('');
      setSelectedTemplateId('intro');
      setCustomWhatsAppMsg(WHATSAPP_TEMPLATES[0].template(activeLead, currentUser));
    }
  }, [safeIndex, activeLead?._id, currentUser]);

  const handleCopyPhone = () => {
    if (!activeLead?.phone) return;
    navigator.clipboard.writeText(activeLead.phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveInteraction = async (e) => {
    e?.preventDefault();
    setStatusError('');
    setStatusSuccessMessage('');

    if (!activeLead || isSaving) return false;

    if (selectedStatus === LEAD_STATUS.CALLBACK_REQUIRED && !callbackDateTime) {
      setStatusError('Please select a Follow-up Date & Time for this callback!');
      return false;
    }

    setIsSaving(true);
    const res = await updateLeadStatus(
      activeLead._id,
      selectedStatus,
      noteText,
      selectedStatus === LEAD_STATUS.CALLBACK_REQUIRED ? callbackDateTime : null,
      dealValueInput !== '' ? { dealValue: Number(dealValueInput) || 0 } : {}
    );
    setIsSaving(false);

    if (!res || !res.success) {
      setStatusError(res?.message || 'Failed to save interaction to database! Please verify connection.');
      return false;
    }

    setStatusSuccessMessage('Call interaction logged & saved!');
    setTimeout(() => setStatusSuccessMessage(''), 2500);
    setNoteText('');
    return true;
  };

  const handleSaveAndNext = async () => {
    const ok = await handleSaveInteraction();
    if (ok && safeIndex < accessibleLeads.length - 1) {
      setCurrentLeadIndex(safeIndex + 1);
    }
  };

  const handleDeleteCurrentLead = async () => {
    if (!activeLead) return;
    if (!window.confirm(`Delete lead "${activeLead.name || activeLead.phone}"? This action cannot be undone.`))
      return;

    const res = await deleteLead(activeLead._id);
    if (res?.success) {
      setStatusSuccessMessage('Lead deleted successfully.');
      setTimeout(() => setStatusSuccessMessage(''), 2000);
      if (safeIndex >= accessibleLeads.length - 1 && safeIndex > 0) {
        setCurrentLeadIndex(safeIndex - 1);
      }
    } else {
      setStatusError(res?.message || 'Failed to delete lead from server.');
    }
  };

  const handleNext = () => {
    if (safeIndex < accessibleLeads.length - 1) {
      setCurrentLeadIndex(safeIndex + 1);
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      setCurrentLeadIndex(safeIndex - 1);
    }
  };

  const totalAssigned = accessibleLeads.length;
  const convertedCount = accessibleLeads.filter((l) => l.status === LEAD_STATUS.CONVERTED).length;
  const interestedCount = accessibleLeads.filter((l) => l.status === LEAD_STATUS.INTERESTED).length;
  const callbackCount = accessibleLeads.filter((l) => l.status === LEAD_STATUS.CALLBACK_REQUIRED).length;
  const newCount = accessibleLeads.filter((l) => l.status === LEAD_STATUS.NEW).length;

  if (!activeLead) {
    return (
      <div className="bg-white rounded-2xl p-10 sm:p-12 text-center max-w-xl mx-auto my-12 border border-slate-200 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-blue-50 text-brand-accent flex items-center justify-center mx-auto mb-4">
          <PhoneCall className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-slate-800">No Leads in Calling Queue</h3>
        <p className="text-sm text-slate-500 mt-2">
          You currently have no leads assigned for telecalling. Upload a new CSV or request the Admin to assign leads.
        </p>
      </div>
    );
  }

  const currentStatusConfig =
    LEAD_STATUS_CONFIG[activeLead.status] || LEAD_STATUS_CONFIG[LEAD_STATUS.NEW];

  return (
    <div className="space-y-5">
      {/* Top Telecalling Stats Bar */}
      <div className="bg-gradient-to-r from-brand-navy via-brand-navy-light to-brand-navy rounded-2xl p-3.5 sm:p-4 lg:p-5 text-white shadow-brand">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-brand-accent flex items-center justify-center shadow-accent-glow shrink-0">
              <PhoneCall className="w-4 h-4 sm:w-5 sm:h-5 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-white tracking-wide">
                  Telecalling Deck
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  LIVE
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-blue-200/75">
                Lead {safeIndex + 1} of {totalAssigned} &bull; 1-Click Calling &amp; Live Scripts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 sm:gap-3">
            {/* Navigate to Dedicated Lead History Page */}
            <button
              type="button"
              onClick={() => navigate('/history', { state: { leadId: activeLead._id } })}
              className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border bg-white/10 hover:bg-white/20 text-blue-100 border-white/20 transition-all"
              title="Open dedicated Lead History page for this lead"
            >
              <History className="w-3.5 h-3.5" />
              <span>Lead History ({activeLead.history?.length || 0})</span>
            </button>

            {/* Toggle Script Side Panel Button */}
            <button
              type="button"
              onClick={() => setIsScriptPanelOpen((prev) => !prev)}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                isScriptPanelOpen
                  ? 'bg-brand-accent text-white border-brand-accent shadow-accent-glow'
                  : 'bg-white/10 hover:bg-white/20 text-blue-100 border-white/20'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{isScriptPanelOpen ? 'Hide Scripts & FAQ' : 'Show Scripts & FAQ'}</span>
            </button>

            {/* Quick Metrics Badges */}
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
                <p className="text-[9px] sm:text-[10px] text-blue-200/80 uppercase font-semibold">Pending</p>
                <p className="text-xs sm:text-sm font-bold text-blue-300">{newCount}</p>
              </div>
              <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
                <p className="text-[9px] sm:text-[10px] text-blue-200/80 uppercase font-semibold">Callbacks</p>
                <p className="text-xs sm:text-sm font-bold text-amber-300">{callbackCount}</p>
              </div>
              <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
                <p className="text-[9px] sm:text-[10px] text-blue-200/80 uppercase font-semibold">Interested</p>
                <p className="text-xs sm:text-sm font-bold text-emerald-300">{interestedCount}</p>
              </div>
              <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-white/10 border border-white/10 text-center">
                <p className="text-[9px] sm:text-[10px] text-blue-200/80 uppercase font-semibold">Won</p>
                <p className="text-xs sm:text-sm font-bold text-purple-300">{convertedCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3 sm:mt-4 w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-brand-accent h-full transition-all duration-300"
            style={{ width: `${((safeIndex + 1) / totalAssigned) * 100}%` }}
          />
        </div>
      </div>

      {/* Main Responsive Workspace Grid: Left = Calling Card, Right = Spacious Call Scripts & FAQ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: High-Focus Lead Card + Disposition Form */}
        <div className={isScriptPanelOpen ? 'lg:col-span-6 space-y-5' : 'lg:col-span-12 max-w-4xl mx-auto w-full space-y-5'}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-brand overflow-hidden">
            {/* Card Header with Status & Navigation */}
            <div className="px-4 sm:px-6 py-4 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${currentStatusConfig.bg} ${currentStatusConfig.text} ${currentStatusConfig.border} flex items-center gap-1.5`}
                >
                  <span className={`w-2 h-2 rounded-full ${currentStatusConfig.badge}`} />
                  {activeLead.status}
                </span>
                {activeLead.callbackDate && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-600" />
                    {new Date(activeLead.callbackDate).toLocaleString([], {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </span>
                )}
              </div>

              {/* Prev / Next controls and Delete Lead */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleDeleteCurrentLead}
                  className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold flex items-center gap-1 transition-all"
                  title="Delete this invalid / unwanted lead"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
                <div className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:block" />
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={safeIndex === 0}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  title="Previous Lead"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-600 min-w-[44px] text-center">
                  {safeIndex + 1} / {totalAssigned}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={safeIndex === accessibleLeads.length - 1}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  title="Next Lead"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Lead Identity Details */}
            <div className="p-4 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {activeLead.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 mt-1 text-slate-600 text-xs sm:text-sm">
                    {activeLead.company && (
                      <span className="flex items-center gap-1.5 font-medium">
                        <Building className="w-4 h-4 text-slate-400" />
                        {activeLead.company}
                      </span>
                    )}
                    {activeLead.city && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        {activeLead.city}
                      </span>
                    )}
                  </div>
                </div>

                {/* Service Tag */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-brand-navy border border-blue-100 text-xs font-semibold shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
                  <span className="truncate max-w-[200px]">{activeLead.service || 'CRM Inquiries'}</span>
                </div>
              </div>

              {/* PRIMARY ACTION BUTTONS */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-brand-navy to-brand-navy-light text-white space-y-3 shadow-brand">
                <div>
                  <p className="text-[10px] text-blue-200 font-semibold uppercase tracking-wider">
                    Contact Number
                  </p>
                  <p className="text-xl sm:text-2xl font-black tracking-wide font-mono mt-0.5">
                    {activeLead.phone || 'No phone provided'}
                  </p>
                  {activeLead.email && (
                    <p className="text-xs text-blue-200/80 flex items-center gap-1.5 mt-1">
                      <Mail className="w-3 h-3" />
                      {activeLead.email}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    className={`px-3 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-all ${
                      copied
                        ? 'bg-emerald-500 text-white border-emerald-400'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-white" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTemplateId('intro');
                      setCustomWhatsAppMsg(WHATSAPP_TEMPLATES[0].template(activeLead, currentUser));
                      setShowWhatsAppModal(true);
                    }}
                    className="flex-1 px-3.5 py-2.5 rounded-xl font-bold text-xs bg-[#25D366] hover:bg-[#20ba59] text-white shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-95"
                  >
                    <MessageCircle className="w-4 h-4 text-white" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowProposalModal(true)}
                    className="px-3.5 py-2.5 rounded-xl font-bold text-xs bg-indigo-500 hover:bg-indigo-600 text-white shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-95"
                    title="Generate 1-Click PDF / WhatsApp Quotation"
                  >
                    <FileText className="w-4 h-4 text-white" />
                    <span>Quote</span>
                  </button>

                  <a
                    href={`tel:${activeLead.phone}`}
                    className="flex-[1.4] px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-brand-accent hover:bg-brand-accent-hover text-white shadow-brand-lg flex items-center justify-center gap-2 transition-all active:scale-95 animate-call-pulse"
                  >
                    <Phone className="w-4 h-4 text-white" />
                    <span>Click to Call</span>
                  </a>
                </div>
              </div>

              {/* Lead Disposition & Status Form */}
              <form onSubmit={handleSaveInteraction} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Call Outcome / Status
                    </label>
                    <select
                      value={selectedStatus}
                      onChange={(e) => {
                        setSelectedStatus(e.target.value);
                        setStatusError('');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-accent/30 focus:border-brand-accent"
                    >
                      {Object.values(LEAD_STATUS).map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedStatus === LEAD_STATUS.CALLBACK_REQUIRED ? (
                    <div>
                      <label className="block text-xs font-bold text-amber-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Follow-up Date &amp; Time <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        value={callbackDateTime}
                        onChange={(e) => setCallbackDateTime(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border-2 border-amber-300 bg-amber-50/50 text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
                        required
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                        Expected Deal Value (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={dealValueInput}
                        onChange={(e) => setDealValueInput(e.target.value)}
                        placeholder="e.g. 35000"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
                      />
                    </div>
                  )}
                </div>

                {/* Notes Input Area */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Call Notes &amp; Client Feedback
                    </label>
                    <div className="flex flex-wrap items-center gap-1">
                      {[
                        'Not answered',
                        'Interested in demo',
                        'Call back later',
                        'Budget constraints',
                      ].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setNoteText((prev) => (prev ? `${prev}. ${tag}` : tag))}
                          className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                        >
                          +{tag}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Type details about conversation, budget, objections, or next steps..."
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-accent/30 focus:border-brand-accent"
                  />
                </div>

                {statusError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{statusError}</span>
                  </div>
                )}

                {statusSuccessMessage && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{statusSuccessMessage}</span>
                  </div>
                )}

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex-1 justify-center px-4 py-2.5 rounded-xl font-bold text-xs bg-brand-navy hover:bg-brand-navy-light text-white shadow-sm flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSaving ? 'Saving...' : 'Save Call Log'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSaveAndNext}
                    className="flex-1 justify-center px-4 py-2.5 rounded-xl font-bold text-xs bg-brand-accent hover:bg-brand-accent-hover text-white shadow-brand flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <span>Save &amp; Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Right Side Panel: BIG Call Scripts & FAQ for New Callers */}
        {isScriptPanelOpen && (
          <div className="lg:col-span-6">
            <CallScriptSidePanel
              lead={activeLead}
              currentUser={currentUser}
              isOpen={isScriptPanelOpen}
              onClose={() => setIsScriptPanelOpen(false)}
              onInsertNote={(snippet) =>
                setNoteText((prev) => (prev ? `${prev}. ${snippet}` : snippet))
              }
            />
          </div>
        )}
      </div>

      {/* Quick Proposal / Quotation Modal */}
      {showProposalModal && activeLead && (
        <ProposalGeneratorModal
          lead={activeLead}
          isOpen={showProposalModal}
          onClose={() => setShowProposalModal(false)}
          onSaved={(updated) => {
            if (updated?.dealValue) {
              setDealValueInput(String(updated.dealValue));
            }
          }}
        />
      )}

      {/* WhatsApp Pitch & Templates Modal */}
      {showWhatsAppModal && activeLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm modal-fade-in"
          onClick={() => setShowWhatsAppModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-lg shadow-brand-lg border border-slate-200 overflow-hidden modal-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 bg-[#128C7E] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <MessageCircle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">Send WhatsApp to {activeLead.name}</h3>
                  <p className="text-xs text-white/80 font-mono">
                    +{getCleanWhatsAppPhone(activeLead.phone)} &bull; {activeLead.company || 'Direct Client'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWhatsAppModal(false)}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Select Quick Pitch Template:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {WHATSAPP_TEMPLATES.map((tmpl) => (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => {
                        setSelectedTemplateId(tmpl.id);
                        setCustomWhatsAppMsg(tmpl.template(activeLead, currentUser));
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition-all ${
                        selectedTemplateId === tmpl.id
                          ? 'border-[#25D366] bg-emerald-50 text-emerald-900 font-bold ring-1 ring-[#25D366]'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      {tmpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Message Preview &amp; Custom Edit:
                  </label>
                  <span className="text-[11px] text-slate-400">Editable before sending</span>
                </div>
                <textarea
                  rows={6}
                  value={customWhatsAppMsg}
                  onChange={(e) => setCustomWhatsAppMsg(e.target.value)}
                  className="w-full p-3 text-xs rounded-xl border border-slate-300 font-sans focus:outline-none focus:ring-2 focus:ring-[#25D366]/40 focus:border-[#25D366]"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowWhatsAppModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const clean = getCleanWhatsAppPhone(activeLead.phone);
                    const url = `https://wa.me/${clean}?text=${encodeURIComponent(customWhatsAppMsg)}`;
                    window.open(url, '_blank', 'noopener,noreferrer');
                    const selectedTmpl = WHATSAPP_TEMPLATES.find((t) => t.id === selectedTemplateId);
                    await logWhatsAppMessage(
                      activeLead._id,
                      customWhatsAppMsg,
                      selectedTmpl?.title || 'WhatsApp Pitch'
                    );
                    setStatusSuccessMessage('WhatsApp opened & logged in Unified History!');
                    setTimeout(() => setStatusSuccessMessage(''), 2500);
                    setShowWhatsAppModal(false);
                  }}
                  className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#25D366] hover:bg-[#20ba59] text-white shadow-md flex items-center gap-2 transition-all active:scale-95"
                >
                  <MessageCircle className="w-4 h-4 text-white" />
                  <span>Send on WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5 text-white/80" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TelecallingScreen;
