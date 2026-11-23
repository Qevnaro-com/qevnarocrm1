import React, { useState } from 'react';
import { useLeads } from '../../context/LeadContext';
import {
  X,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Users,
  Loader2,
  Sparkles,
} from 'lucide-react';

export const ClearLeadsModal = ({ isOpen, onClose }) => {
  const { leads = [], clearAllLeads } = useLeads();
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultMessage, setResultMessage] = useState(null);

  if (!isOpen) return null;

  const totalCount = leads.length;
  // Interested leads (protected)
  const interestedCount = leads.filter(
    (l) => l.status && l.status.toLowerCase() === 'interested'
  ).length;
  // Non-interested leads (will be cleared)
  const clearableCount = totalCount - interestedCount;

  const handleConfirmClear = async () => {
    setIsProcessing(true);
    setResultMessage(null);

    const result = await clearAllLeads();
    setIsProcessing(false);

    if (result.success) {
      setResultMessage({
        type: 'success',
        text: `Cleared ${result.count ?? clearableCount} lead(s). All ${result.preservedCount ?? interestedCount} interested lead(s) were preserved safely!`,
      });
      setTimeout(() => {
        setResultMessage(null);
        onClose();
      }, 2200);
    } else {
      setResultMessage({
        type: 'error',
        text: result.message || 'Failed to clear leads. Please try again.',
      });
    }
  };

  const handleClose = () => {
    if (isProcessing) return;
    setResultMessage(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-brand-lg border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 bg-rose-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Clear Leads</h3>
              <p className="text-[11px] text-rose-100">
                Interested leads will NOT be deleted &bull; सुरक्षित रहेंगी
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="p-1.5 rounded-lg text-rose-200 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Important Notice Banner */}
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <span>Protected: Interested Leads Are Safe</span>
                <span className="px-1.5 py-0.2 bg-emerald-200/80 text-emerald-800 text-[10px] rounded-full uppercase">Safe</span>
              </p>
              <p className="text-[11px] text-emerald-700 leading-relaxed">
                Leads with status <strong className="font-semibold text-emerald-900">"Interested"</strong> will <strong>NOT</strong> be deleted. Only unassigned, new, connected, callback, not interested, and other general leads will be removed.
              </p>
            </div>
          </div>

          {/* Stats Breakdown Card */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                Leads to Clear
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-rose-700">{clearableCount}</span>
                <span className="text-[11px] text-rose-500 font-medium">leads</span>
              </div>
              <span className="text-[10px] text-rose-500 mt-1">
                Will be deleted permanently
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Interested (Safe)
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-emerald-800">{interestedCount}</span>
                <span className="text-[11px] text-emerald-600 font-medium">leads</span>
              </div>
              <span className="text-[10px] text-emerald-600 mt-1">
                Will remain intact & safe
              </span>
            </div>
          </div>

          {/* Summary Warning */}
          {clearableCount > 0 ? (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 text-xs text-slate-600">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                Total CRM Leads: <strong>{totalCount}</strong>. After clearing, <strong>{interestedCount}</strong> interested lead{interestedCount === 1 ? '' : 's'} will remain.
              </span>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {totalCount === 0
                  ? 'There are currently no leads in the CRM to clear.'
                  : 'All leads in the CRM are marked as "Interested". There are no other leads to clear.'}
              </span>
            </div>
          )}

          {/* Result Alert Message */}
          {resultMessage && (
            <div
              className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                resultMessage.type === 'success'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-rose-100 text-rose-800 border border-rose-300'
              }`}
            >
              {resultMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{resultMessage.text}</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            disabled={isProcessing}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleConfirmClear}
            disabled={isProcessing || clearableCount === 0}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Clearing...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear {clearableCount > 0 ? `${clearableCount} Leads` : 'All'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClearLeadsModal;
