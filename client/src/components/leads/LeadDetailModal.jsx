import React, { useState, useEffect } from 'react';
import { useLeads } from '../../context/LeadContext';
import { useAuth } from '../../context/AuthContext';
import { LEAD_STATUS, LEAD_STATUS_CONFIG } from '../../types/constants';
import UnifiedLeadHistory, { getCleanWhatsAppPhone } from './UnifiedLeadHistory';
import ProposalGeneratorModal from './ProposalGeneratorModal';
import {
  X,
  Phone,
  Copy,
  Check,
  Mail,
  MapPin,
  Clock,
  Send,
  Sparkles,
  Trash2,
  MessageCircle,
  Building,
  CheckCircle2,
  AlertCircle,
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

export const LeadDetailModal = ({ lead, isOpen, onClose }) => {
  const { leads, updateLeadStatus, logWhatsAppMessage, assignLead, callers, deleteLead } = useLeads();
  const { isAdmin, currentUser } = useAuth();

  // Always read the freshest version of this lead from context so timeline updates live
  const liveLead = leads.find((l) => l._id === lead?._id) || lead;

  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState('');
  const [newStatus, setNewStatus] = useState(liveLead?.status || LEAD_STATUS.NEW);
  const [callbackDateTime, setCallbackDateTime] = useState(
    formatForDateTimeLocal(liveLead?.callbackDate)
  );
  const [dealValueInput, setDealValueInput] = useState(
    liveLead?.dealValue ? String(liveLead.dealValue) : ''
  );
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (liveLead?._id) {
      setNewStatus(liveLead.status || LEAD_STATUS.NEW);
      setCallbackDateTime(formatForDateTimeLocal(liveLead.callbackDate));
      setDealValueInput(liveLead.dealValue ? String(liveLead.dealValue) : '');
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [liveLead?._id, isOpen]);

  if (!isOpen || !liveLead) return null;

  const handleCopyPhone = () => {
    if (!liveLead.phone) return;
    navigator.clipboard.writeText(liveLead.phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleQuickWhatsApp = async () => {
    const clean = getCleanWhatsAppPhone(liveLead.phone);
    const msg = `Hello ${liveLead.name || 'Sir/Madam'}, this is ${
      currentUser?.name || 'Qevnaro Team'
    } from Qevnaro IT Solutions regarding your inquiry for ${
      liveLead.service || 'our IT services'
    }. Are you available for a quick discussion?`;
    if (clean) {
      window.open(`https://wa.me/${clean}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    }
    await logWhatsAppMessage(liveLead._id, msg, 'Quick Follow-up');
    setSuccessMsg('WhatsApp opened & logged in Unified History!');
    setTimeout(() => setSuccessMsg(''), 2500);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (newStatus === LEAD_STATUS.CALLBACK_REQUIRED && !callbackDateTime) {
      setErrorMsg('Please select a callback reminder date and time!');
      return;
    }

    const res = await updateLeadStatus(
      liveLead._id,
      newStatus,
      note,
      newStatus === LEAD_STATUS.CALLBACK_REQUIRED ? callbackDateTime : null,
      dealValueInput !== '' ? { dealValue: Number(dealValueInput) || 0 } : {}
    );

    if (!res || !res.success) {
      setErrorMsg(res?.message || 'Failed to save changes to database!');
      return;
    }

    setNote('');
    setSuccessMsg('Call disposition & note saved!');
    setTimeout(() => setSuccessMsg(''), 2500);
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete lead "${liveLead.name || liveLead.phone}"? This action cannot be undone.`))
      return;
    const res = await deleteLead(liveLead._id);
    if (res?.success) {
      onClose();
    } else {
      setErrorMsg(res?.message || 'Failed to delete lead from server.');
    }
  };

  const statusConfig = LEAD_STATUS_CONFIG[liveLead.status] || LEAD_STATUS_CONFIG[LEAD_STATUS.NEW];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm modal-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-brand-lg border border-slate-200 overflow-hidden modal-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-brand-navy to-brand-navy-light text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brand-accent flex items-center justify-center font-bold text-white text-lg shadow-accent-glow shrink-0">
              {(liveLead.name || 'L').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-white truncate">{liveLead.name}</h3>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.badge}`} />
                  {liveLead.status}
                </span>
              </div>
              <p className="text-xs text-blue-200/80 truncate flex items-center gap-2 mt-0.5">
                <span className="flex items-center gap-1">
                  <Building className="w-3 h-3" />
                  {liveLead.company || 'Individual Client'}
                </span>
                {liveLead.city && (
                  <>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {liveLead.city}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowProposalModal(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold transition-all"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Quote</span>
            </button>
            <a
              href={`tel:${liveLead.phone}`}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold transition-all"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
            <button
              type="button"
              onClick={handleQuickWhatsApp}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1fb858] text-white text-xs font-bold transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Two-Column All-in-One Workspace */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-50/50">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Column: Contact + Disposition Form */}
            <div className="lg:col-span-5 space-y-4">
              {/* Contact Card */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2.5">
                <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                  Contact &amp; Assignment
                </p>

                <div className="flex items-center justify-between gap-2">
                  <a
                    href={`tel:${liveLead.phone}`}
                    className="text-base font-black font-mono text-brand-accent hover:underline flex items-center gap-1.5"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{liveLead.phone}</span>
                  </a>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                      title="Copy number"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={handleQuickWhatsApp}
                      className="sm:hidden p-1.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200"
                      title="WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {liveLead.email && (
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{liveLead.email}</span>
                  </p>
                )}

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>
                    Assigned: <strong className="text-slate-900">{liveLead.assignedToName || 'Unassigned'}</strong>
                  </span>
                  {liveLead.callbackDate && (
                    <span className="text-amber-700 font-semibold flex items-center gap-1 text-[11px] bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                      <Clock className="w-3 h-3" />
                      {new Date(liveLead.callbackDate).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>
              </div>

              {/* Form to update status and log call */}
              <form
                onSubmit={handleSave}
                className="space-y-3.5 p-4 rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
                  Log Call Outcome &amp; Status
                </h4>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
                    >
                      {Object.values(LEAD_STATUS).map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  {newStatus === LEAD_STATUS.CALLBACK_REQUIRED && (
                    <div>
                      <label className="block text-xs font-semibold text-amber-700 mb-1">
                        Callback DateTime <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        value={callbackDateTime}
                        onChange={(e) => setCallbackDateTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs"
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                      <IndianRupee className="w-3 h-3 text-emerald-600" />
                      Deal Value (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={dealValueInput}
                      onChange={(e) => setDealValueInput(e.target.value)}
                      placeholder="e.g. 45000"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
                    />
                  </div>

                  {isAdmin && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Reassign Telecaller
                      </label>
                      <select
                        value={liveLead.assignedTo || ''}
                        onChange={(e) => assignLead(liveLead._id, e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white"
                      >
                        <option value="">Unassigned</option>
                        {callers.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Call Summary / Note</label>
                    <textarea
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Log call feedback, quotes, customer requirements..."
                      className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs text-rose-600 font-semibold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errorMsg}</span>
                  </p>
                )}

                {successMsg && (
                  <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{successMsg}</span>
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="px-3 py-2 text-xs font-bold rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center gap-1.5 transition-colors"
                    title="Delete this lead"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>Delete</span>
                  </button>

                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white shadow-sm flex items-center gap-1.5 transition-all active:scale-95"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Save Call Log</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column: Unified Lead History (Calls + Notes + WhatsApp on one screen) */}
            <div className="lg:col-span-7">
              <UnifiedLeadHistory
                lead={liveLead}
                maxHeightClass="max-h-[420px]"
                allowQuickActions={true}
              />
            </div>
          </div>
        </div>
      </div>

      {showProposalModal && (
        <ProposalGeneratorModal
          lead={liveLead}
          isOpen={showProposalModal}
          onClose={() => setShowProposalModal(false)}
          onSaved={(updated) => {
            if (updated?.dealValue) {
              setDealValueInput(String(updated.dealValue));
            }
          }}
        />
      )}
    </div>
  );
};

export default LeadDetailModal;
