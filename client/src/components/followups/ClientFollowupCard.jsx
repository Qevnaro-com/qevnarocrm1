import React, { useState } from 'react';
import { useLeads } from '../../context/LeadContext';
import { useAuth } from '../../context/AuthContext';
import { LEAD_STATUS, LEAD_STATUS_CONFIG } from '../../types/constants';
import {
  Phone,
  MessageCircle,
  Copy,
  Check,
  Calendar,
  Clock,
  MapPin,
  Building,
  Sparkles,
  Star,
  Send,
  Eye,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';

const getCleanWhatsAppPhone = (phone) => {
  if (!phone) return '';
  let clean = phone.replace(/[^\d]/g, '');
  if (clean.length === 10) {
    clean = '91' + clean;
  }
  return clean;
};

export const ClientFollowupCard = ({ lead, onViewDetails }) => {
  const { updateLeadStatus, addLeadNote, logWhatsAppMessage, deleteLead, toggleStarLead } = useLeads();
  const { currentUser } = useAuth();

  const [copied, setCopied] = useState(false);
  const [quickNote, setQuickNote] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState(null);

  // Callback Date editing
  const [isEditingCallback, setIsEditingCallback] = useState(false);
  const [newCallbackDate, setNewCallbackDate] = useState(() => {
    if (lead.callbackDate) {
      try {
        return new Date(lead.callbackDate).toISOString().slice(0, 16);
      } catch (e) {
        return '';
      }
    }
    return '';
  });

  const handleCopyPhone = () => {
    if (!lead.phone) return;
    navigator.clipboard.writeText(lead.phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleQuickStatusChange = async (newStatus) => {
    setIsChangingStatus(true);
    const res = await updateLeadStatus(lead._id, newStatus, `Status updated to ${newStatus} from Follow-up Space`);
    setIsChangingStatus(false);
    if (res?.success) {
      setStatusFeedback({ type: 'success', text: `Updated to ${newStatus}` });
      setTimeout(() => setStatusFeedback(null), 2000);
    } else {
      setStatusFeedback({ type: 'error', text: res?.message || 'Failed to update' });
      setTimeout(() => setStatusFeedback(null), 3000);
    }
  };

  const handleSaveCallbackDate = async () => {
    if (!newCallbackDate) return;
    const res = await updateLeadStatus(
      lead._id,
      LEAD_STATUS.CALLBACK_REQUIRED,
      `Rescheduled follow-up to ${new Date(newCallbackDate).toLocaleString()}`,
      newCallbackDate
    );
    setIsEditingCallback(false);
    if (res?.success) {
      setStatusFeedback({ type: 'success', text: 'Follow-up reminder set!' });
      setTimeout(() => setStatusFeedback(null), 2000);
    }
  };

  const handleAddQuickNote = async (e) => {
    e.preventDefault();
    if (!quickNote.trim()) return;
    setIsSavingNote(true);
    const res = await addLeadNote(lead._id, quickNote.trim());
    setIsSavingNote(false);
    if (res?.success) {
      setQuickNote('');
      setStatusFeedback({ type: 'success', text: 'Note saved to timeline!' });
      setTimeout(() => setStatusFeedback(null), 2000);
    } else {
      setStatusFeedback({ type: 'error', text: res?.message || 'Failed to save note' });
      setTimeout(() => setStatusFeedback(null), 3000);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Delete client lead "${lead.name || lead.phone}"?`)) {
      await deleteLead(lead._id);
    }
  };

  // Callback timing urgency calculation
  const getCallbackUrgency = () => {
    if (!lead.callbackDate) return null;
    const now = new Date();
    const cbDate = new Date(lead.callbackDate);

    const isToday =
      now.getFullYear() === cbDate.getFullYear() &&
      now.getMonth() === cbDate.getMonth() &&
      now.getDate() === cbDate.getDate();

    if (cbDate < now && !isToday) {
      return { label: 'Overdue Follow-up', badgeClass: 'bg-rose-100 text-rose-800 border-rose-300' };
    }
    if (isToday) {
      return { label: 'Follow-up Due Today', badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 font-bold animate-pulse' };
    }
    return { label: 'Upcoming Follow-up', badgeClass: 'bg-blue-50 text-blue-800 border-blue-200' };
  };

  const urgency = getCallbackUrgency();
  const statusCfg = LEAD_STATUS_CONFIG[lead.status] || LEAD_STATUS_CONFIG[LEAD_STATUS.NEW];

  // WhatsApp follow-up link
  const plainWhatsAppText = `Hello ${lead.name || 'Sir/Madam'}, this is ${currentUser?.name || 'Qevnaro Team'} following up regarding your requirement for ${lead.service || 'our IT solutions'}. Are you available for a quick discussion?`;
  const whatsAppMessage = encodeURIComponent(plainWhatsAppText);

  return (
    <div className={`bg-white rounded-2xl border transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between overflow-hidden relative ${
      lead.isStarred ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200 hover:border-brand-accent/40'
    }`}>
      {/* Top Card Header */}
      <div className="p-4 sm:p-5 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base text-slate-900 truncate tracking-tight">
                {lead.name}
              </h3>
              {lead.isStarred && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 flex items-center gap-0.5 shrink-0">
                  <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                  <span>VIP</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-500">
              {lead.company && (
                <span className="flex items-center gap-1 font-medium text-slate-700 truncate max-w-[180px]">
                  <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{lead.company}</span>
                </span>
              )}
              {lead.city && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{lead.city}</span>
                </span>
              )}
            </div>
          </div>

          {/* Star & View buttons */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => toggleStarLead(lead._id)}
              className={`p-1.5 rounded-lg transition-colors ${
                lead.isStarred
                  ? 'text-amber-500 hover:bg-amber-50'
                  : 'text-slate-300 hover:text-amber-400 hover:bg-slate-100'
              }`}
              title={lead.isStarred ? 'Remove from VIP Starred' : 'Star this VIP client'}
            >
              <Star className={`w-4 h-4 ${lead.isStarred ? 'fill-amber-400' : ''}`} />
            </button>

            <button
              onClick={() => onViewDetails && onViewDetails(lead)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-brand-navy hover:bg-slate-100 transition-colors"
              title="View full history timeline"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Service Tag */}
        <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-100 text-[11px] font-medium text-slate-600">
          <Sparkles className="w-3 h-3 text-brand-accent shrink-0" />
          <span className="truncate max-w-[220px]">{lead.service || 'IT Services Inquiry'}</span>
        </div>
      </div>

      {/* Hero Contact Box - 1-Click Dialing & WhatsApp */}
      <div className="mx-4 sm:mx-5 p-3 rounded-xl bg-slate-900 text-white shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200/80">
            Direct Contact
          </span>
          <button
            onClick={handleCopyPhone}
            className="text-[10px] text-blue-200 hover:text-white flex items-center gap-1 font-semibold transition-colors"
            title="Copy number"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-base sm:text-lg font-black text-white tracking-wide truncate">
            {lead.phone}
          </p>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* 1-Click Direct Phone Call */}
            <a
              href={`tel:${lead.phone}`}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition-all active:scale-95"
              title="Call client now"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>

            {/* 1-Click WhatsApp */}
            <a
              href={`https://wa.me/${getCleanWhatsAppPhone(lead.phone)}?text=${whatsAppMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => logWhatsAppMessage(lead._id, plainWhatsAppText, 'Follow-up Space WhatsApp')}
              className="p-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 transition-colors"
              title="Open WhatsApp chat"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Follow-up / Reminder & Status Row */}
      <div className="p-4 sm:p-5 pt-3 pb-3 space-y-2.5">
        {/* Status Dropdown & Reminder Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400">Status:</span>
            <select
              value={lead.status}
              disabled={isChangingStatus}
              onChange={(e) => handleQuickStatusChange(e.target.value)}
              className={`text-xs font-bold px-2 py-1 rounded-lg border focus:outline-none transition-all cursor-pointer ${
                statusCfg?.bg || 'bg-slate-50'
              } ${statusCfg?.text || 'text-slate-800'} ${statusCfg?.border || 'border-slate-200'}`}
            >
              {Object.values(LEAD_STATUS).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* Callback Reminder pill */}
          {urgency ? (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border flex items-center gap-1 ${urgency.badgeClass}`}>
              <Clock className="w-3 h-3 shrink-0" />
              <span>
                {new Date(lead.callbackDate).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </span>
          ) : (
            <button
              onClick={() => setIsEditingCallback(!isEditingCallback)}
              className="text-[11px] font-semibold text-brand-accent hover:underline flex items-center gap-1"
            >
              <Calendar className="w-3 h-3" />
              <span>Set Callback</span>
            </button>
          )}
        </div>

        {/* Callback Date Editor Form (Expandable) */}
        {isEditingCallback && (
          <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 space-y-2 animate-in fade-in duration-150">
            <p className="text-[10px] font-bold uppercase text-brand-navy">Set Next Follow-up Reminder</p>
            <div className="flex items-center gap-2">
              <input
                type="datetime-local"
                value={newCallbackDate}
                onChange={(e) => setNewCallbackDate(e.target.value)}
                className="flex-1 px-2 py-1 text-xs rounded-lg border border-slate-300 bg-white"
              />
              <button
                type="button"
                onClick={handleSaveCallbackDate}
                disabled={!newCallbackDate}
                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-brand-navy text-white disabled:opacity-50"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsEditingCallback(false)}
                className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Latest Context / Note Snippet */}
        {lead.notes && (
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-0.5">
            <span className="text-[9px] font-bold uppercase text-slate-400 block tracking-wider">
              Last Call Note
            </span>
            <p className="line-clamp-2 italic text-slate-700 leading-snug">
              "{lead.notes}"
            </p>
          </div>
        )}

        {/* Feedback Alert */}
        {statusFeedback && (
          <div
            className={`p-2 rounded-lg text-xs flex items-center gap-1.5 ${
              statusFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {statusFeedback.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            )}
            <span>{statusFeedback.text}</span>
          </div>
        )}
      </div>

      {/* Bottom Action Footer - Quick Note input */}
      <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
        <form onSubmit={handleAddQuickNote} className="flex-1 flex items-center gap-1.5">
          <input
            type="text"
            placeholder="Type quick follow-up note..."
            value={quickNote}
            onChange={(e) => setQuickNote(e.target.value)}
            className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-accent"
          />
          <button
            type="submit"
            disabled={isSavingNote || !quickNote.trim()}
            className="px-2.5 py-1.5 rounded-lg bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold disabled:opacity-40 transition-colors flex items-center gap-1 shrink-0"
            title="Log note"
          >
            <Send className="w-3 h-3" />
            <span className="hidden sm:inline">Save</span>
          </button>
        </form>

        <button
          onClick={handleDelete}
          className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
          title="Delete client lead"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default ClientFollowupCard;
