import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  HelpCircle,
  Copy,
  Check,
  Search,
  ChevronDown,
  ChevronUp,
  Sparkles,
  X,
  PlusCircle,
  MessageSquareQuote,
  Languages,
} from 'lucide-react';

const SCRIPT_SCENARIOS = [
  {
    id: 'intro',
    label: 'First Call',
    badge: 'New Lead',
    steps: {
      hinglish: [
        {
          stage: '1. Opening Hook (0–15 sec)',
          color: 'blue',
          text: (lead, caller) =>
            `"Hello ${lead?.name || 'Sir/Madam'}, Namaste! Main ${
              caller?.name || 'Qevnaro team se'
            } baat kar raha/rahi hoon Qevnaro IT Solutions se. Aapne ${
              lead?.service || 'website / IT service'
            } ke liye inquiry ki thi${
              lead?.company ? ` (${lead.company} ke liye)` : ''
            }. Kya main aapke 2 minute le sakta/sakti hoon?"`,
        },
        {
          stage: '2. Discovery Questions',
          color: 'amber',
          text: (lead) =>
            `• "Aapka business kis category me hai aur abhi aap online presence ke liye kya use kar rahe hain?"\n• "Is project ko aap kab tak live karna chahte hain?"\n• "Aapne iske liye koi approximate budget range socha hai?"`,
        },
        {
          stage: '3. Value Pitch (Qevnaro USP)',
          color: 'emerald',
          text: (lead) =>
            `"Sir/Madam, Qevnaro me hum ${
              lead?.service || 'modern React/Next.js websites, apps aur branding'
            } build karte hain jo fast-loading, mobile-ready aur lead-generating hoti hain — saath me free consultation aur dedicated support milta hai."`,
        },
        {
          stage: '4. Call-to-Action (Next Step)',
          color: 'purple',
          text: () =>
            `"Main abhi aapko WhatsApp par hamara portfolio aur sample work bhej deta/deti hoon. Kya hum aaj shaam ya kal ek 10-min Google Meet / demo call schedule kar sakte hain?"`,
        },
      ],
      english: [
        {
          stage: '1. Opening Hook (0–15 sec)',
          color: 'blue',
          text: (lead, caller) =>
            `"Hi ${lead?.name || 'there'}, this is ${
              caller?.name || 'our team'
            } calling from Qevnaro IT Solutions regarding your inquiry for ${
              lead?.service || 'IT & Web Solutions'
            }. Do you have 2 minutes to discuss your requirement?"`,
        },
        {
          stage: '2. Discovery Questions',
          color: 'amber',
          text: () =>
            `• "Could you share a quick overview of your business goals for this project?"\n• "What timeline are you targeting for launch?"\n• "Do you have a tentative budget range in mind so I can suggest the best package?"`,
        },
        {
          stage: '3. Value Pitch',
          color: 'emerald',
          text: (lead) =>
            `"At Qevnaro, we deliver high-performance ${
              lead?.service || 'web, app, and UI/UX solutions'
            } tailored for conversion, fast delivery, and post-launch support."`,
        },
        {
          stage: '4. Call-to-Action',
          color: 'purple',
          text: () =>
            `"I'll share our portfolio on WhatsApp right away. Would tomorrow morning or afternoon work for a quick 10-minute demo & estimate walkthrough?"`,
        },
      ],
    },
  },
  {
    id: 'callback',
    label: 'Callback',
    badge: 'Follow-up',
    steps: {
      hinglish: [
        {
          stage: '1. Context Reminder',
          color: 'blue',
          text: (lead, caller) =>
            `"Hello ${lead?.name || 'Sir/Madam'}, ${
              caller?.name || 'Qevnaro'
            } baat kar raha/rahi hoon Qevnaro IT Solutions se. Hamari pichli baat ke hisaab se maine aapko ${
              lead?.service || 'project'
            } ke update ke liye call kiya hai."`,
        },
        {
          stage: '2. Check Decision Progress',
          color: 'amber',
          text: () =>
            `"Aapne jo proposal / portfolio dekha tha, usme aapko kya pasand aaya aur koi doubt ya changes hain to batayein — main abhi clear kar deta/deti hoon."`,
        },
        {
          stage: '3. Lock Next Milestone',
          color: 'emerald',
          text: () =>
            `"Agar requirement final hai to hum 30% booking advance ke saath wireframe/design kickoff aaj hi start kar sakte hain. Kya main final quotation share karoon?"`,
        },
      ],
      english: [
        {
          stage: '1. Context Reminder',
          color: 'blue',
          text: (lead, caller) =>
            `"Hi ${lead?.name || 'there'}, ${
              caller?.name || 'Qevnaro team'
            } here from Qevnaro IT Solutions, following up as scheduled regarding your ${
              lead?.service || 'project'
            }."`,
        },
        {
          stage: '2. Address Questions',
          color: 'amber',
          text: () =>
            `"Did you get a chance to review our proposal? I'd love to clarify any scope, timeline, or pricing questions."`,
        },
        {
          stage: '3. Move to Closure',
          color: 'emerald',
          text: () =>
            `"If everything looks good, we can lock your slot this week and begin the design kickoff right away."`,
        },
      ],
    },
  },
  {
    id: 'web',
    label: 'Web / App',
    badge: 'Tech Pitch',
    steps: {
      hinglish: [
        {
          stage: '1. Problem & Opportunity',
          color: 'blue',
          text: (lead) =>
            `"${lead?.company || 'Aapke business'} ke liye ek fast, mobile-first website/app directly Google se leads aur client trust badhati hai."`,
        },
        {
          stage: '2. Key Deliverables',
          color: 'emerald',
          text: () =>
            `• Custom modern UI/UX (no slow templates)\n• Mobile + Tablet + Desktop responsive\n• WhatsApp & Lead Form integration\n• Basic On-Page SEO + Speed Optimization`,
        },
        {
          stage: '3. Timeline & Demo',
          color: 'purple',
          text: () =>
            `"Standard business website 7–12 days me aur custom web/mobile app 3–6 weeks me deliver ho jati hai. Main aapko 2 live demos WhatsApp karta hoon!"`,
        },
      ],
      english: [
        {
          stage: '1. Value Hook',
          color: 'blue',
          text: (lead) =>
            `"For ${lead?.company || 'your brand'}, a conversion-focused web/mobile product builds instant credibility and captures inbound leads 24/7."`,
        },
        {
          stage: '2. What Is Included',
          color: 'emerald',
          text: () =>
            `• Custom React/Next.js or Flutter build\n• Mobile-first responsive UI/UX\n• WhatsApp, CRM & Analytics integration\n• Speed & SEO readiness`,
        },
        {
          stage: '3. Timeline',
          color: 'purple',
          text: () =>
            `"Business websites launch in 7–12 business days, and custom SaaS/apps in 3–6 weeks with milestone previews."`,
        },
      ],
    },
  },
  {
    id: 'design',
    label: 'Design / Ads',
    badge: 'Creative',
    steps: {
      hinglish: [
        {
          stage: '1. Brand Impact Hook',
          color: 'blue',
          text: () =>
            `"Aajkal customer 3 second me brand judge karta hai — clean logo, social media creatives aur Figma UI design aapke ads ka conversion double kar sakta hai."`,
        },
        {
          stage: '2. Package Highlights',
          color: 'emerald',
          text: () =>
            `• Brand Logo, Color Palette & Guidelines\n• Monthly Social Media Reels/Posts & Ad Creatives\n• Figma UI/UX Wireframes with revisions included`,
        },
      ],
      english: [
        {
          stage: '1. Brand Impact Hook',
          color: 'blue',
          text: () =>
            `"Strong visual identity and high-converting ad creatives directly lower your ad cost and improve brand recall."`,
        },
        {
          stage: '2. Creative Scope',
          color: 'emerald',
          text: () =>
            `• Brand identity, logo & guidelines\n• Social media & performance ad creatives\n• Interactive Figma prototypes with structured revisions`,
        },
      ],
    },
  },
  {
    id: 'closing',
    label: 'Closing',
    badge: 'Deal Close',
    steps: {
      hinglish: [
        {
          stage: '1. Summarize Agreement',
          color: 'blue',
          text: (lead) =>
            `"To ${lead?.name || 'Sir'}, humne ${
              lead?.service || 'scope'
            } final kiya hai with milestone delivery aur 1 month free post-launch support."`,
        },
        {
          stage: '2. Payment & Kickoff',
          color: 'emerald',
          text: () =>
            `"Start karne ke liye hum 40% kickoff invoice share karte hain, 30% design approval par aur 30% final deployment par. Kya main invoice WhatsApp/Email kar doon?"`,
        },
      ],
      english: [
        {
          stage: '1. Scope Recap',
          color: 'blue',
          text: (lead) =>
            `"To recap ${lead?.name || ''}, we're aligned on ${
              lead?.service || 'the deliverables'
            }, timeline, and 30 days of post-launch support."`,
        },
        {
          stage: '2. Milestone Billing',
          color: 'emerald',
          text: () =>
            `"Our kickoff split is 40% to start, 30% on design sign-off, and 30% on final launch. Shall I send the onboarding invoice?"`,
        },
      ],
    },
  },
];

const FAQ_ITEMS = [
  {
    id: 'budget',
    category: 'Objection',
    question: '"Price bahut zyada hai / Budget kam hai"',
    answer:
      'Samajh sakta/sakti hoon Sir. Hum aapke budget ke hisaab se Phase-1 (MVP / Essential package) se start kar sakte hain jisme core features mil jayenge, aur baaki modules baad me add kar sakte hain. Aapka comfortable budget range kya hai?',
    noteSnippet: 'Client had budget concern; pitched Phase-1 MVP package.',
  },
  {
    id: 'later',
    category: 'Objection',
    question: '"Abhi requirement nahi hai / Baad me dekhenge"',
    answer:
      'Bilkul Sir, koi rush nahi hai. Kya main aapko sirf hamara portfolio WhatsApp par bhej doon taaki jab bhi aap plan karein to reference rahe? Main kis date ke aas-paas aapko ek gentle reminder call kar sakta hoon?',
    noteSnippet: 'Client requested later follow-up; shared portfolio for reference.',
  },
  {
    id: 'competitor',
    category: 'Objection',
    question: '"Already kisi agency / freelancer se baat chal rahi hai"',
    answer:
      'Bahut badhiya Sir! Comparison ke liye aap ek baar hamari custom architecture aur speed audit bhi dekh lijiye — bina kisi commitment ke hum aapko free technical suggestion aur transparent quote de denge.',
    noteSnippet: 'Evaluating competitor; offered free second-opinion & transparent quote.',
  },
  {
    id: 'portfolio',
    category: 'FAQ',
    question: '"Purana kaam / Portfolio aur live links dikhao"',
    answer:
      'Zaroor Sir! Main abhi call cut hote hi aapko WhatsApp par hamare industry-specific live website links, Figma UI samples aur client case studies bhej raha/rahi hoon.',
    noteSnippet: 'Client requested portfolio & live project links via WhatsApp.',
  },
  {
    id: 'timeline',
    category: 'FAQ',
    question: '"Project complete hone me kitna time lagega?"',
    answer:
      'Business website aur landing pages 7–12 working days me ready ho jate hain. Custom web apps, e-commerce ya mobile apps scope ke hisaab se 3–6 weeks lete hain with weekly live demo links.',
    noteSnippet: 'Shared project delivery timeline (7-12 days web / 3-6 wks custom).',
  },
  {
    id: 'support',
    category: 'FAQ',
    question: '"Launch ke baad support / AMC aur changes kaise honge?"',
    answer:
      'Har project ke saath 30 days ka FREE bug-fix & handover support milta hai. Uske baad optional affordable monthly AMC plan le sakte hain ya on-demand updates karwa sakte hain.',
    noteSnippet: 'Explained 30-day free post-launch support & optional AMC.',
  },
];

const STAGE_STYLES = {
  blue: 'bg-blue-50/80 border-blue-200 text-blue-900',
  amber: 'bg-amber-50/80 border-amber-200 text-amber-900',
  emerald: 'bg-emerald-50/80 border-emerald-200 text-emerald-900',
  purple: 'bg-purple-50/80 border-purple-200 text-purple-900',
};

export const CallScriptSidePanel = ({
  lead,
  currentUser,
  isOpen,
  onClose,
  onInsertNote,
}) => {
  const [activeTab, setActiveTab] = useState('scripts'); // scripts | faqs
  const [scenarioId, setScenarioId] = useState('intro');
  const [language, setLanguage] = useState('hinglish'); // hinglish | english
  const [faqSearch, setFaqSearch] = useState('');
  const [faqCategory, setFaqCategory] = useState('ALL'); // ALL | Objection | FAQ
  const [openFaqId, setOpenFaqId] = useState('budget');
  const [expandAllFaqs, setExpandAllFaqs] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const currentScenario = useMemo(
    () => SCRIPT_SCENARIOS.find((s) => s.id === scenarioId) || SCRIPT_SCENARIOS[0],
    [scenarioId]
  );

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (faqCategory !== 'ALL' && item.category !== faqCategory) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [faqSearch, faqCategory]);

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  if (!isOpen) return null;

  const steps = currentScenario.steps[language] || currentScenario.steps.hinglish;

  return (
    <aside className="bg-white rounded-2xl border border-slate-200 shadow-brand overflow-hidden flex flex-col h-full">
      {/* Side Panel Header */}
      <div className="px-4 py-3.5 bg-gradient-to-r from-brand-navy to-brand-navy-light text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-brand-accent flex items-center justify-center shadow-accent-glow shrink-0">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm text-white truncate">Caller Script &amp; FAQ</h3>
            <p className="text-[10px] text-blue-200/80 truncate">
              New Caller Guide &bull; {lead?.name || 'Active Lead'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeTab === 'scripts' && (
            <button
              type="button"
              onClick={() => setLanguage((prev) => (prev === 'hinglish' ? 'english' : 'hinglish'))}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-blue-100 flex items-center gap-1 border border-white/15 transition-colors"
              title="Switch script language"
            >
              <Languages className="w-3 h-3" />
              <span>{language === 'hinglish' ? 'Hinglish' : 'English'}</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
              title="Close Script Panel"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Mode Tabs */}
      <div className="p-2 bg-slate-50 border-b border-slate-200 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('scripts')}
          className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'scripts'
              ? 'bg-brand-navy text-white shadow-sm'
              : 'text-slate-600 hover:bg-white'
          }`}
        >
          <MessageSquareQuote className="w-3.5 h-3.5" />
          <span>Ready Scripts</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('faqs')}
          className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'faqs'
              ? 'bg-brand-accent text-white shadow-sm'
              : 'text-slate-600 hover:bg-white'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Objections &amp; FAQ</span>
        </button>
      </div>

      {/* Content Area */}
      {activeTab === 'scripts' ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Scenario Selector Pills */}
          <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none bg-white">
            {SCRIPT_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioId(sc.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all ${
                  scenarioId === sc.id
                    ? 'bg-blue-50 text-brand-accent border border-blue-200 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/70 hover:bg-slate-100'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          {/* Script Steps */}
          <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 max-h-[640px]">
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-blue-200">
                <Sparkles className="w-4 h-4 text-brand-accent shrink-0" />
                Personalized for <strong className="text-white">{lead?.name || 'Lead'}</strong>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-emerald-300">
                {currentScenario.badge}
              </span>
            </div>

            {steps.map((step, idx) => {
              const resolvedText = step.text(lead, currentUser);
              const copyKey = `sc_${scenarioId}_${idx}`;
              return (
                <div
                  key={copyKey}
                  className={`p-4 rounded-xl border space-y-2 ${STAGE_STYLES[step.color] || STAGE_STYLES.blue}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide">
                      {step.stage}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(copyKey, resolvedText)}
                      className="px-2 py-1 rounded-lg bg-white/90 hover:bg-white text-slate-600 border border-black/5 text-[10px] font-bold flex items-center gap-1 transition-colors"
                      title="Copy line"
                    >
                      {copiedId === copyKey ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-line font-medium text-slate-800">
                    {resolvedText}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* FAQ Search & Category Filter */}
          <div className="p-3.5 border-b border-slate-100 bg-white space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                placeholder="Search objection or FAQ (e.g. budget, time, portfolio)..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-accent/30 focus:border-brand-accent"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'ALL', label: `All (${FAQ_ITEMS.length})` },
                  { id: 'Objection', label: 'Objections' },
                  { id: 'FAQ', label: 'FAQs' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFaqCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      faqCategory === cat.id
                        ? 'bg-brand-navy text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setExpandAllFaqs((prev) => !prev)}
                className="text-[11px] font-bold text-brand-accent hover:underline"
              >
                {expandAllFaqs ? 'Collapse All' : 'Expand All'}
              </button>
            </div>
          </div>

          {/* FAQ List */}
          <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1 max-h-[600px]">
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((faq) => {
                const isExpanded = expandAllFaqs || openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`rounded-xl border transition-all overflow-hidden ${
                      isExpanded
                        ? 'border-brand-accent/50 bg-blue-50/35 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (expandAllFaqs) {
                          setExpandAllFaqs(false);
                          setOpenFaqId(faq.id);
                        } else {
                          setOpenFaqId(isExpanded ? null : faq.id);
                        }
                      }}
                      className="w-full px-4 py-3 text-left flex items-start justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <span
                          className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            faq.category === 'Objection'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-blue-100 text-brand-navy'
                          }`}
                        >
                          {faq.category}
                        </span>
                        <p className="text-xs sm:text-sm font-bold text-slate-800 leading-snug">
                          {faq.question}
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="px-4 pb-3.5 pt-1.5 border-t border-slate-100 space-y-2.5">
                        <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-slate-200/70">
                          {faq.answer}
                        </p>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(faq.id, faq.answer)}
                            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center gap-1"
                          >
                            {copiedId === faq.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Reply</span>
                              </>
                            )}
                          </button>
                          {onInsertNote && (
                            <button
                              type="button"
                              onClick={() => onInsertNote(faq.noteSnippet)}
                              className="px-3 py-1.5 rounded-lg bg-brand-navy text-white text-xs font-semibold hover:bg-brand-navy-light flex items-center gap-1"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>Add to Note</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 text-center py-8">
                No matching FAQ found for "{faqSearch}".
              </p>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};

export default CallScriptSidePanel;
