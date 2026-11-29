import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  FileText,
  Plus,
  Trash2,
  Printer,
  MessageCircle,
  Sparkles,
  IndianRupee,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { IT_PROPOSAL_PRESETS } from '../../types/constants';
import { useLeads } from '../../context/LeadContext';
import { useAuth } from '../../context/AuthContext';
import { getCleanWhatsAppPhone } from './UnifiedLeadHistory';

const formatINR = (val) => {
  const num = Number(val) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const ProposalGeneratorModal = ({ lead, isOpen, onClose, onSaved }) => {
  const { createProposal } = useLeads();
  const { currentUser } = useAuth();

  const [selectedPresetId, setSelectedPresetId] = useState('website');
  const [packageTitle, setPackageTitle] = useState(IT_PROPOSAL_PRESETS[0].packageTitle);
  const [timeline, setTimeline] = useState(IT_PROPOSAL_PRESETS[0].timeline);
  const [items, setItems] = useState(IT_PROPOSAL_PRESETS[0].items);
  const [discount, setDiscount] = useState(0);
  const [paymentTerms, setPaymentTerms] = useState(
    '40% Kickoff Advance • 30% Design Sign-off • 30% Final Launch'
  );
  const [notes, setNotes] = useState('Includes 30 days free post-launch support & bug fixes.');
  const [markProposalSent, setMarkProposalSent] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Match preset automatically to lead.service when opened
  useEffect(() => {
    if (!isOpen || !lead) return;
    const svc = (lead.service || '').toLowerCase();
    let preset = IT_PROPOSAL_PRESETS[0];
    if (svc.includes('app') || svc.includes('mobile')) preset = IT_PROPOSAL_PRESETS[1];
    else if (svc.includes('ui/ux') || svc.includes('figma')) preset = IT_PROPOSAL_PRESETS[2];
    else if (svc.includes('graphic') || svc.includes('logo') || svc.includes('brand'))
      preset = IT_PROPOSAL_PRESETS[3];
    else if (svc.includes('e-commerce') || svc.includes('shopify')) preset = IT_PROPOSAL_PRESETS[4];

    setSelectedPresetId(preset.id);
    setPackageTitle(preset.packageTitle);
    setTimeline(preset.timeline);
    setItems(preset.items.map((i) => ({ ...i })));
    setDiscount(0);
    setFeedback(null);
  }, [isOpen, lead?._id]);

  const applyPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setPackageTitle(preset.packageTitle);
    setTimeline(preset.timeline);
    setItems(preset.items.map((i) => ({ ...i })));
  };

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [items]
  );
  const totalAmount = Math.max(0, subtotal - (Number(discount) || 0));

  if (!isOpen || !lead) return null;

  const handleItemChange = (idx, field, value) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? { ...item, [field]: field === 'amount' ? Math.max(0, Number(value) || 0) : value }
          : item
      )
    );
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, { title: '', description: '', amount: 5000 }]);
  };

  const handleRemoveItem = (idx) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const buildWhatsAppSummary = (quoteNumber) => {
    const itemLines = items
      .map(
        (it, idx) =>
          `${idx + 1}. *${it.title || 'Service'}* — ${formatINR(it.amount)}${
            it.description ? `\n   _${it.description}_` : ''
          }`
      )
      .join('\n');

    return (
      `📄 *QUOTATION / ESTIMATE (${quoteNumber})*\n` +
      `🏢 *Qevnaro IT Solutions*\n\n` +
      `Dear *${lead.name || 'Sir/Madam'}*,\n` +
      `Thank you for connecting with us! Here is the custom proposal for *${packageTitle}*${
        lead.company ? ` (${lead.company})` : ''
      }:\n\n` +
      `${itemLines}\n\n` +
      (Number(discount) > 0 ? `Subtotal: ${formatINR(subtotal)}\nDiscount: -${formatINR(discount)}\n` : '') +
      `💰 *Total Investment: ${formatINR(totalAmount)}*\n` +
      `⏱️ *Estimated Timeline:* ${timeline}\n` +
      `💳 *Payment Terms:* ${paymentTerms}\n` +
      (notes ? `\n📌 _${notes}_\n` : '') +
      `\nLet us know when we can lock the kickoff!\nRegards,\n*${currentUser?.name || 'Qevnaro Team'}*`
    );
  };

  const openPrintablePdf = (proposal) => {
    const win = window.open('', '_blank', 'width=900,height=750');
    if (!win) {
      setFeedback({ type: 'error', text: 'Please allow popups to preview/download PDF quotation.' });
      return;
    }

    const rowsHtml = (proposal.items || items)
      .map(
        (it, i) => `
      <tr>
        <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:700;">${i + 1}</td>
        <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;">
          <div style="font-weight:700;color:#0f172a;font-size:13px;">${escapeHtml(it.title)}</div>
          ${it.description ? `<div style="color:#64748b;font-size:11px;margin-top:3px;">${escapeHtml(it.description)}</div>` : ''}
        </td>
        <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:#091744;font-family:monospace;font-size:13px;">
          ₹${Number(it.amount).toLocaleString('en-IN')}
        </td>
      </tr>`
      )
      .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(proposal.quoteNumber)} - ${escapeHtml(lead.name)} - Qevnaro IT Solutions</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 32px; color: #1e293b; background: #fff; }
    .card { max-width: 780px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; }
    .hdr { background: linear-gradient(135deg, #091744, #122564); color: #fff; padding: 28px 32px; display: flex; justify-content: space-between; align-items: center; }
    .badge { display: inline-block; background: #2977FD; color: #fff; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; letter-spacing: .5px; }
    .body { padding: 28px 32px; }
    .grid { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 24px; padding: 16px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th { background: #f1f5f9; color: #334155; text-align: left; padding: 10px 14px; font-size: 11px; text-transform: uppercase; letter-spacing: .6px; }
    .totals { margin-top: 20px; margin-left: auto; width: 280px; }
    .totals-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
    .grand { border-top: 2px solid #091744; margin-top: 6px; padding-top: 10px; font-size: 17px; font-weight: 800; color: #091744; }
    .meta { margin-top: 24px; padding: 16px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; font-size: 12px; line-height: 1.6; }
    .actions { text-align: center; margin-top: 20px; }
    .btn { background: #2977FD; color: #fff; border: none; padding: 10px 22px; border-radius: 10px; font-weight: 700; cursor: pointer; font-size: 13px; }
    @media print { .actions { display: none; } body { padding: 0; } .card { border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="hdr">
      <div>
        <div class="badge">QUOTATION / ESTIMATE</div>
        <h1 style="margin:10px 0 4px;font-size:22px;">Qevnaro IT Solutions</h1>
        <div style="font-size:12px;color:#cbd5e1;">Web &bull; Mobile Apps &bull; UI/UX &bull; Brand Engineering</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:16px;font-weight:800;font-family:monospace;">${escapeHtml(proposal.quoteNumber)}</div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:4px;">Date: ${new Date().toLocaleDateString('en-IN')}</div>
        <div style="font-size:11px;color:#93c5fd;margin-top:2px;">Valid for 7 Days</div>
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div>
          <div style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">Prepared For</div>
          <div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:4px;">${escapeHtml(lead.name)}</div>
          ${lead.company ? `<div style="font-size:12px;color:#475569;">${escapeHtml(lead.company)}</div>` : ''}
          <div style="font-size:12px;color:#2977FD;font-family:monospace;margin-top:2px;">${escapeHtml(lead.phone)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">Prepared By</div>
          <div style="font-size:13px;font-weight:700;color:#0f172a;margin-top:4px;">${escapeHtml(currentUser?.name || 'Qevnaro Team')}</div>
          <div style="font-size:12px;color:#475569;">${escapeHtml(packageTitle)}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width:40px;">#</th>
            <th>Deliverable / Scope</th>
            <th style="text-align:right;width:140px;">Investment (INR)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="totals">
        <div class="totals-row"><span>Subtotal</span><span style="font-family:monospace;font-weight:600;">₹${subtotal.toLocaleString('en-IN')}</span></div>
        ${Number(discount) > 0 ? `<div class="totals-row" style="color:#059669;"><span>Special Discount</span><span style="font-family:monospace;">-₹${Number(discount).toLocaleString('en-IN')}</span></div>` : ''}
        <div class="totals-row grand"><span>Total Estimate</span><span style="font-family:monospace;">₹${totalAmount.toLocaleString('en-IN')}</span></div>
      </div>

      <div class="meta">
        <div><strong>Estimated Timeline:</strong> ${escapeHtml(timeline)}</div>
        <div><strong>Payment Terms:</strong> ${escapeHtml(paymentTerms)}</div>
        ${notes ? `<div><strong>Notes:</strong> ${escapeHtml(notes)}</div>` : ''}
      </div>
    </div>
  </div>
  <div class="actions">
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const handleSaveAndDeliver = async (mode) => {
    if (isSaving) return;
    const validItems = items.filter((i) => i.title.trim());
    if (validItems.length === 0) {
      setFeedback({ type: 'error', text: 'Please add at least one deliverable line item.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    const res = await createProposal(lead._id, {
      packageTitle,
      service: lead.service,
      items: validItems,
      discount: Number(discount) || 0,
      timeline,
      paymentTerms,
      notes,
      sentVia: mode,
      markProposalSent,
    });

    setIsSaving(false);

    if (!res?.success) {
      setFeedback({ type: 'error', text: res?.message || 'Failed to save proposal.' });
      return;
    }

    const quoteNum = res.proposal?.quoteNumber || 'QEV-QUOTE';

    if (mode === 'WhatsApp') {
      const clean = getCleanWhatsAppPhone(lead.phone);
      const summary = buildWhatsAppSummary(quoteNum);
      if (clean) {
        window.open(
          `https://wa.me/${clean}?text=${encodeURIComponent(summary)}`,
          '_blank',
          'noopener,noreferrer'
        );
      }
      setFeedback({ type: 'success', text: `Proposal ${quoteNum} saved & opened in WhatsApp!` });
    } else if (mode === 'PDF') {
      openPrintablePdf(res.proposal || { quoteNumber: quoteNum, items: validItems });
      setFeedback({ type: 'success', text: `Proposal ${quoteNum} saved & PDF preview opened!` });
    }

    if (onSaved) onSaved(res.lead);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm modal-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-brand-lg border border-slate-200 overflow-hidden modal-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-brand-navy to-indigo-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-accent flex items-center justify-center shadow-accent-glow shrink-0">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Quick Quotation &amp; Proposal Builder</h3>
              <p className="text-xs text-blue-200/80">
                For <strong>{lead.name}</strong> {lead.company ? `• ${lead.company}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 bg-slate-50/50">
          {/* 1-Click Service Presets */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
              <span>1-Click IT Package Preset</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {IT_PROPOSAL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    selectedPresetId === preset.id
                      ? 'bg-brand-navy text-white border-brand-navy shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset.packageTitle.split('(')[0].trim()}
                </button>
              ))}
            </div>
          </div>

          {/* Package Title & Timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                Proposal Title
              </label>
              <input
                type="text"
                value={packageTitle}
                onChange={(e) => setPackageTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-brand-accent" />
                Timeline
              </label>
              <input
                type="text"
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Scope &amp; Pricing Breakdown (₹)
              </span>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-2.5 py-1 rounded-lg bg-blue-50 text-brand-accent hover:bg-blue-100 text-xs font-bold flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start"
                >
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => handleItemChange(idx, 'title', e.target.value)}
                      placeholder="Deliverable title..."
                      className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                      placeholder="Short description..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2 relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={item.amount}
                      onChange={(e) => handleItemChange(idx, 'amount', e.target.value)}
                      className="w-full pl-6 pr-2 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-300 bg-white text-right"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      disabled={items.length <= 1}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Discount & Total Bar */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">Discount (₹):</label>
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-28 px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-300 bg-slate-50"
                />
              </div>

              <div className="flex items-center gap-3 bg-brand-navy text-white px-4 py-2 rounded-xl shadow-sm">
                <span className="text-xs text-blue-200 font-semibold">Total Deal Value:</span>
                <span className="text-lg font-black font-mono flex items-center">
                  <IndianRupee className="w-4 h-4 mr-0.5 text-emerald-400" />
                  {totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* Terms & Options */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                  Payment Milestones
                </label>
                <input
                  type="text"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                  Additional Note
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={markProposalSent}
                onChange={(e) => setMarkProposalSent(e.target.checked)}
                className="rounded border-slate-300 text-brand-accent focus:ring-brand-accent"
              />
              <span>Automatically update lead status to &ldquo;Proposal Sent&rdquo; &amp; save Deal Value</span>
            </label>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </div>

        {/* Footer CTAs */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Close
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveAndDeliver('PDF')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-brand-navy hover:bg-brand-navy-light text-white shadow-sm flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Save &amp; Print PDF</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveAndDeliver('WhatsApp')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#1fb858] text-white shadow-md flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Save &amp; Send WhatsApp</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProposalGeneratorModal;
