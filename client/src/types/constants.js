export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  CALLER: 'Caller',
  EMPLOYEE: 'Employee',
};

export const LEAD_STATUS = {
  NEW: 'New',
  NOT_ANSWERED: 'Not Answered',
  INTERESTED: 'Interested',
  PROPOSAL_SENT: 'Proposal Sent',
  NOT_INTERESTED: 'Not Interested',
  CALLBACK_REQUIRED: 'Callback Required',
  INVALID_NUMBER: 'Invalid Number',
  CONVERTED: 'Converted',
};

// Non-enumerable alias for legacy fallback
Object.defineProperty(LEAD_STATUS, 'CONNECTED', {
  value: 'Connected',
  writable: false,
  enumerable: false,
  configurable: true,
});

export const LEAD_STATUS_CONFIG = {
  [LEAD_STATUS.NEW]: {
    label: 'New Lead',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    badge: 'bg-blue-500',
    description: 'Fresh lead not contacted yet',
  },
  [LEAD_STATUS.NOT_ANSWERED]: {
    label: 'Not Answered',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    badge: 'bg-amber-500',
    description: 'Call placed but not answered / ringing',
  },
  Connected: {
    label: 'Connected',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    badge: 'bg-sky-500',
    description: 'Call answered, spoke with client',
  },
  [LEAD_STATUS.INTERESTED]: {
    label: 'Interested',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    badge: 'bg-emerald-500',
    description: 'Expressed strong interest in IT services',
  },
  [LEAD_STATUS.PROPOSAL_SENT]: {
    label: 'Proposal Sent',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    badge: 'bg-indigo-600',
    description: 'Quotation / estimate shared with client',
  },
  [LEAD_STATUS.CALLBACK_REQUIRED]: {
    label: 'Callback Required',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    badge: 'bg-amber-500',
    description: 'Follow-up requested at specific time',
  },
  [LEAD_STATUS.NOT_INTERESTED]: {
    label: 'Not Interested',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    badge: 'bg-rose-500',
    description: 'Declined or no requirement',
  },
  [LEAD_STATUS.INVALID_NUMBER]: {
    label: 'Invalid Number',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
    badge: 'bg-slate-400',
    description: 'Wrong number, switched off, unreachable',
  },
  [LEAD_STATUS.CONVERTED]: {
    label: 'Converted',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    badge: 'bg-purple-600',
    description: 'Deal closed / Project onboarded successfully',
  },
};

export const ATTENDANCE_STATUS = {
  PRESENT: 'Present',
  LATE: 'Late',
  HALF_DAY: 'Half Day',
  LEAVE: 'Leave',
  ABSENT: 'Absent',
};

export const ATTENDANCE_STATUS_CONFIG = {
  [ATTENDANCE_STATUS.PRESENT]: {
    label: 'Present',
    code: 'P',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  [ATTENDANCE_STATUS.LATE]: {
    label: 'Late',
    code: 'L',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  [ATTENDANCE_STATUS.HALF_DAY]: {
    label: 'Half Day',
    code: 'HD',
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
  },
  [ATTENDANCE_STATUS.LEAVE]: {
    label: 'On Leave',
    code: 'LV',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    dot: 'bg-purple-500',
  },
  [ATTENDANCE_STATUS.ABSENT]: {
    label: 'Absent',
    code: 'A',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
};

// IT Solutions Specific Departments
export const IT_DEPARTMENTS = [
  'Frontend Development',
  'Graphic Design & UI/UX',
  'Backend & Cloud Architecture',
  'Mobile App Engineering',
  'IT Sales & B2B Telecalling',
  'Digital Marketing & SEO',
  'QA & Software Testing',
  'Project Management & Operations',
];

// IT Solutions Roles / Tech Designations
export const IT_DESIGNATIONS = [
  'Frontend Developer (React / Next.js / Tailwind)',
  'Graphic Designer (Photoshop / Illustrator / Canva)',
  'UI/UX Designer (Figma / Adobe XD)',
  'Backend Developer (Node.js / Express / MongoDB)',
  'Full Stack Developer (MERN Stack)',
  'IT Telecaller & B2B Client Closer',
  'Mobile App Developer (Flutter / React Native)',
  'SEO & Social Media Marketing Executive',
  'WordPress & Shopify Developer',
  'QA & Automation Engineer',
  'DevOps & AWS Cloud Engineer',
  'Project Manager / Tech Lead',
];

// IT Solutions Services for Leads
export const IT_SERVICES = [
  'Custom Web Development (React / Next.js)',
  'Graphic Design & Brand Identity (Logo, Social Posts, Ads)',
  'UI/UX Design (Figma Prototypes & Wireframes)',
  'Mobile App Development (Android & iOS)',
  'Full-Stack SaaS Product Development',
  'E-Commerce Development (Shopify / Custom MERN)',
  'SEO & Digital Marketing Growth Campaigns',
  'Cloud Infrastructure & DevOps Setup (AWS / Docker)',
  'API Integration & Business Automation',
  'Website Redesign & Monthly IT AMC Support',
];

// Quick Proposal / Quotation Presets for IT Services
export const IT_PROPOSAL_PRESETS = [
  {
    id: 'website',
    packageTitle: 'Custom Business Website (React / Next.js)',
    service: 'Custom Web Development (React / Next.js)',
    timeline: '10-12 Business Days',
    items: [
      { title: 'UI/UX Design & Responsive Pages', description: 'Modern mobile-first Figma layout (up to 7 pages)', amount: 12000 },
      { title: 'Frontend & Lead Capture Integration', description: 'React/Next.js build, WhatsApp CTA & contact forms', amount: 15000 },
      { title: 'Basic On-Page SEO & Speed Setup', description: 'Meta tags, sitemap, SSL & deployment', amount: 5000 },
    ],
  },
  {
    id: 'app',
    packageTitle: 'Mobile App Development (Android & iOS MVP)',
    service: 'Mobile App Development (Android & iOS)',
    timeline: '4-5 Weeks',
    items: [
      { title: 'App UI/UX Wireframes & Prototype', description: 'Complete clickable app screens in Figma', amount: 18000 },
      { title: 'Cross-Platform App Engineering', description: 'Flutter / React Native build for Android & iOS', amount: 42000 },
      { title: 'Backend API & Admin Panel', description: 'Node.js APIs, auth, push notifications & deployment', amount: 25000 },
    ],
  },
  {
    id: 'uiux',
    packageTitle: 'UI/UX Design & Figma Prototype Sprint',
    service: 'UI/UX Design (Figma Prototypes & Wireframes)',
    timeline: '7-10 Business Days',
    items: [
      { title: 'User Flow & Wireframing', description: 'Information architecture & core user journeys', amount: 8000 },
      { title: 'High-Fidelity Figma Screens', description: 'Up to 15 responsive screens + design system', amount: 16000 },
      { title: 'Interactive Prototype & Dev Handoff', description: 'Clickable prototype & component tokens', amount: 6000 },
    ],
  },
  {
    id: 'branding',
    packageTitle: 'Graphic Design, Brand Identity & Social Kit',
    service: 'Graphic Design & Brand Identity (Logo, Social Posts, Ads)',
    timeline: '5-7 Business Days',
    items: [
      { title: 'Logo & Brand Identity Guidelines', description: '3 concepts, typography, color palette & vector files', amount: 8000 },
      { title: 'Social Media & Performance Ad Creatives', description: '12 high-converting posts/banners + source files', amount: 9000 },
    ],
  },
  {
    id: 'ecommerce',
    packageTitle: 'E-Commerce Storefront & Payment Gateway',
    service: 'E-Commerce Development (Shopify / Custom MERN)',
    timeline: '2-3 Weeks',
    items: [
      { title: 'Storefront UI & Catalog Setup', description: 'Categories, filters, cart & mobile checkout UX', amount: 20000 },
      { title: 'Razorpay / UPI & Shipping Integration', description: 'Live payment gateway, order emails & invoice flow', amount: 12000 },
      { title: 'Admin Inventory Dashboard', description: 'Product management, coupons & order tracking', amount: 13000 },
    ],
  },
];
