import mongoose from 'mongoose';

const historySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['call', 'note', 'whatsapp', 'status', 'assignment', 'proposal'],
      default: 'call',
    },
    channel: { type: String, default: 'Phone' },
    callerName: { type: String, required: true },
    callerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    fromStatus: { type: String, default: null },
    toStatus: { type: String, default: 'New' },
    note: { type: String, default: '' },
    whatsappMessage: { type: String, default: '' },
    templateTitle: { type: String, default: '' },
    duration: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

const proposalItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const proposalSchema = new mongoose.Schema(
  {
    quoteNumber: { type: String, required: true },
    packageTitle: { type: String, default: 'IT Solutions Proposal' },
    service: { type: String, default: 'Custom IT Solutions' },
    items: [proposalItemSchema],
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    timeline: { type: String, default: '10-14 Business Days' },
    paymentTerms: { type: String, default: '40% Advance • 30% Design Sign-off • 30% Launch' },
    validUntil: { type: Date, default: null },
    notes: { type: String, default: '' },
    sentVia: { type: String, enum: ['PDF', 'WhatsApp', 'Draft'], default: 'WhatsApp' },
    createdByName: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: function () {
        return this.company || 'Client Lead';
      },
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    company: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    service: {
      type: String,
      default: 'General CRM Service',
    },
    notes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: [
        'New',
        'Not Answered',
        'Connected',
        'Interested',
        'Proposal Sent',
        'Not Interested',
        'Callback Required',
        'Invalid Number',
        'Converted',
      ],
      default: 'New',
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    assignedToName: {
      type: String,
      default: 'Unassigned',
    },
    callbackDate: {
      type: Date,
      default: null,
    },
    lastContactedAt: {
      type: Date,
      default: null,
    },
    isStarred: {
      type: Boolean,
      default: false,
      index: true,
    },
    dealValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    proposals: [proposalSchema],
    history: [historySchema],
  },
  {
    timestamps: true,
  }
);

export const Lead = mongoose.model('Lead', leadSchema);
export default Lead;
