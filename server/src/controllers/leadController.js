import fs from 'fs';
import csvParser from 'csv-parser';
import mongoose from 'mongoose';
import Lead from '../models/Lead.js';
import User from '../models/User.js';
import Task from '../models/Task.js';
import { createNotificationSafe } from './notificationController.js';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get leads (filtered by role)
// @route   GET /api/leads
export const getLeads = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ success: true, count: 0, leads: [] });
    }

    const conditions = [];

    // If not Super Admin, only show assigned leads
    if (req.user.role !== 'Super Admin') {
      conditions.push({
        $or: [
          { assignedTo: req.user._id },
          ...(req.user.name ? [{ assignedToName: req.user.name }] : []),
        ],
      });
    }

    const { status, search, assignedTo } = req.query;

    if (status && status !== 'ALL') {
      conditions.push({ status });
    }

    if (assignedTo && req.user.role === 'Super Admin') {
      if (assignedTo === 'UNASSIGNED') {
        conditions.push({ assignedTo: null });
      } else if (assignedTo !== 'ALL') {
        conditions.push({ assignedTo });
      }
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      conditions.push({
        $or: [
          { name: { $regex: safeSearch, $options: 'i' } },
          { phone: { $regex: safeSearch, $options: 'i' } },
          { company: { $regex: safeSearch, $options: 'i' } },
          { city: { $regex: safeSearch, $options: 'i' } },
        ],
      });
    }

    const query = conditions.length > 0 ? { $and: conditions } : {};
    const leads = await Lead.find(query).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, count: leads.length, leads });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Shared access check for callers & employees (auto-links unassigned leads on interaction)
const ensureLeadAccess = (lead, user) => {
  if (user.role === 'Super Admin') return { allowed: true };

  const isAssigned =
    !lead.assignedTo ||
    lead.assignedToName === 'Unassigned' ||
    String(lead.assignedTo) === String(user._id) ||
    (lead.assignedToName &&
      user.name &&
      lead.assignedToName.toLowerCase().trim() === user.name.toLowerCase().trim());

  if (!isAssigned) {
    return {
      allowed: false,
      message: `This lead is assigned to ${lead.assignedToName || 'another caller'}.`,
    };
  }

  if (!lead.assignedTo || String(lead.assignedTo) !== String(user._id)) {
    lead.assignedTo = user._id;
    lead.assignedToName = user.name;
  }

  return { allowed: true };
};

// @desc    Update lead status & log call activity timeline
// @route   PATCH /api/leads/:id/status
export const updateLeadStatus = async (req, res) => {
  try {
    const { status, note, callbackDate, dealValue, type = 'call', channel = 'Phone', duration = '' } = req.body;
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const access = ensureLeadAccess(lead, req.user);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    const allowedStatuses = Lead.schema.path('status').enumValues;
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid lead status: ${status || 'empty'}`,
      });
    }

    if (status === 'Callback Required') {
      if (!callbackDate) {
        return res.status(400).json({
          success: false,
          message: 'Mandatory callback date & time required for Callback Required status',
        });
      }
      const parsedCb = new Date(callbackDate);
      if (isNaN(parsedCb.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid callback date & time provided',
        });
      }
    }

    const historyEntry = {
      type,
      channel,
      duration,
      callerName: req.user.name,
      callerId: req.user._id,
      fromStatus: lead.status,
      toStatus: status,
      note: note || `Status updated to ${status}`,
      timestamp: new Date(),
    };

    lead.status = status;
    lead.lastContactedAt = new Date();
    lead.callbackDate = status === 'Callback Required' ? new Date(callbackDate) : null;
    if (dealValue !== undefined && dealValue !== null && dealValue !== '') {
      lead.dealValue = Math.max(0, Number(dealValue) || 0);
    }
    if (note) {
      lead.notes = note;
    }
    lead.history.unshift(historyEntry);

    await lead.save();

    res.status(200).json({ success: true, lead });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Assign single or multiple leads to a caller
// @route   POST /api/leads/assign
export const assignLeads = async (req, res) => {
  try {
    const { leadIds, callerId } = req.body;

    if (!leadIds || !leadIds.length) {
      return res.status(400).json({ success: false, message: 'No lead IDs provided' });
    }

    let callerName = 'Unassigned';
    if (callerId) {
      const caller = await User.findById(callerId);
      if (!caller) {
        return res.status(404).json({ success: false, message: 'Caller not found' });
      }
      callerName = caller.name;
    }

    const updateDoc = {
      assignedTo: callerId || null,
      assignedToName: callerName,
    };

    await Lead.updateMany(
      { _id: { $in: leadIds } },
      {
        $set: updateDoc,
        $push: {
          history: {
            $each: [
              {
                type: 'assignment',
                channel: 'System',
                callerName: req.user.name,
                callerId: req.user._id,
                fromStatus: null,
                toStatus: 'Assigned',
                note: callerId ? `Lead assigned to ${callerName}` : 'Lead unassigned',
                timestamp: new Date(),
              },
            ],
            $position: 0,
          },
        },
      }
    );

    if (callerId) {
      const firstLead = leadIds.length === 1 ? await Lead.findById(leadIds[0]).select('name phone') : null;
      await createNotificationSafe({
        userId: callerId,
        type: 'lead_assigned',
        title:
          leadIds.length === 1 && firstLead
            ? `New Lead Assigned: ${firstLead.name}`
            : `${leadIds.length} New Leads Assigned`,
        message:
          leadIds.length === 1 && firstLead
            ? `${req.user.name} assigned ${firstLead.name} (${firstLead.phone}) to you.`
            : `${req.user.name} assigned ${leadIds.length} leads to your calling queue.`,
        leadId: firstLead ? firstLead._id : null,
        leadName: firstLead ? firstLead.name : '',
        metadata: { count: leadIds.length, assignedBy: req.user.name },
      });
    }

    res.status(200).json({
      success: true,
      message: `Assigned ${leadIds.length} leads to ${callerName}`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Auto-distribute leads round-robin among active callers
// @route   POST /api/leads/auto-distribute
export const autoDistributeLeads = async (req, res) => {
  try {
    const { leadIds } = req.body;

    // Fetch active callers
    const callers = await User.find({ role: 'Caller', status: 'Active' });
    if (!callers.length) {
      return res.status(400).json({ success: false, message: 'No active callers available to distribute' });
    }

    // Target leads: either specified or unassigned
    let query = leadIds && leadIds.length ? { _id: { $in: leadIds } } : { assignedTo: null };
    const leadsToDistribute = await Lead.find(query);

    if (!leadsToDistribute.length) {
      return res.status(200).json({ success: true, message: 'No leads found to distribute', count: 0 });
    }

    // Round-robin assignment
    let callerIndex = 0;
    const callerCounts = new Map();
    const bulkOps = leadsToDistribute.map((lead) => {
      const assignedCaller = callers[callerIndex % callers.length];
      callerIndex++;
      const cid = String(assignedCaller._id);
      callerCounts.set(cid, (callerCounts.get(cid) || 0) + 1);

      return {
        updateOne: {
          filter: { _id: lead._id },
          update: {
            $set: {
              assignedTo: assignedCaller._id,
              assignedToName: assignedCaller.name,
            },
            $push: {
              history: {
                $each: [
                  {
                    type: 'assignment',
                    channel: 'System',
                    callerName: req.user.name,
                    callerId: req.user._id,
                    fromStatus: lead.status,
                    toStatus: lead.status,
                    note: `Auto-distributed via Round-Robin to ${assignedCaller.name}`,
                    timestamp: new Date(),
                  },
                ],
                $position: 0,
              },
            },
          },
        },
      };
    });

    await Lead.bulkWrite(bulkOps);

    // Notify each caller who received leads
    for (const [cid, count] of callerCounts.entries()) {
      await createNotificationSafe({
        userId: cid,
        type: 'lead_assigned',
        title: `${count} New Lead${count > 1 ? 's' : ''} Assigned`,
        message: `${req.user.name} auto-distributed ${count} lead${count > 1 ? 's' : ''} to your queue via Round-Robin.`,
        metadata: { count, assignedBy: req.user.name, mode: 'round-robin' },
      });
    }

    res.status(200).json({
      success: true,
      message: `Successfully auto-distributed ${leadsToDistribute.length} leads among ${callers.length} callers`,
      count: leadsToDistribute.length,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Upload CSV leads with auto-split round-robin option
// @route   POST /api/leads/upload-csv
export const uploadCsvLeads = async (req, res) => {
  try {
    const {
      leads: rawLeads,
      autoDistribute,
      assignedTo,
      createTask = true,
      taskTitle,
      taskDueDate,
      taskPriority = 'High',
    } = req.body;

    let leadsArray = rawLeads;

    // If file was uploaded via multipart/form-data
    if (req.file) {
      leadsArray = [];
      try {
        await new Promise((resolve, reject) => {
          fs.createReadStream(req.file.path)
            .pipe(csvParser())
            .on('data', (row) => leadsArray.push(row))
            .on('end', resolve)
            .on('error', reject);
        });
      } finally {
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
      }
    }

    if (!leadsArray || !leadsArray.length) {
      return res.status(400).json({ success: false, message: 'No lead rows found to import' });
    }

    let activeCallers = [];
    let singleCaller = null;

    if (assignedTo && assignedTo !== 'UNASSIGNED' && assignedTo !== 'AUTO_DISTRIBUTE') {
      singleCaller = await User.findById(assignedTo);
      if (!singleCaller) {
        return res.status(404).json({ success: false, message: 'Selected caller not found' });
      }
    } else if (autoDistribute || assignedTo === 'AUTO_DISTRIBUTE') {
      activeCallers = await User.find({ role: 'Caller', status: 'Active' });
    }

    let callerIdx = 0;
    let skippedCount = 0;
    const leadsToInsert = [];

    for (const row of leadsArray) {
      const companyVal = String(row.company || row.Company || '').trim();
      const phoneVal = String(row.phone || row.Phone || row['Phone Number'] || row['Mobile'] || '').replace(/\s+/g, '').trim();
      if (!phoneVal) {
        skippedCount++;
        continue;
      }

      let assignedId = null;
      let assignedName = 'Unassigned';

      if (singleCaller) {
        assignedId = singleCaller._id;
        assignedName = singleCaller.name;
      } else if (activeCallers.length > 0) {
        const caller = activeCallers[callerIdx % activeCallers.length];
        assignedId = caller._id;
        assignedName = caller.name;
        callerIdx++;
      }

      const cityVal = String(row.city || row.City || '').trim();
      const serviceVal = String(row.services || row.Services || row.service || row.Service || 'Custom IT Solutions').trim();
      const nameVal = String(row.name || row.Name || companyVal || 'Client Lead').trim();

      leadsToInsert.push({
        name: nameVal,
        phone: phoneVal,
        email: String(row.email || row.Email || '').trim(),
        company: companyVal,
        city: cityVal,
        service: serviceVal,
        notes: String(row.notes || row.Notes || '').trim(),
        status: 'New',
        assignedTo: assignedId,
        assignedToName: assignedName,
        history: [
          {
            type: assignedName !== 'Unassigned' ? 'assignment' : 'status',
            channel: 'System',
            callerName: req.user.name,
            callerId: req.user._id,
            fromStatus: null,
            toStatus: 'New',
            note: assignedName !== 'Unassigned'
              ? `Imported and directly assigned to ${assignedName}`
              : 'Imported via CSV bulk upload',
            timestamp: new Date(),
          },
        ],
      });
    }

    if (leadsToInsert.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid lead rows with phone numbers found in CSV',
      });
    }

    const inserted = await Lead.insertMany(leadsToInsert);

    // Notify assigned caller(s) about new imported leads
    if (singleCaller) {
      await createNotificationSafe({
        userId: singleCaller._id,
        type: 'lead_assigned',
        title: `${inserted.length} New CSV Lead${inserted.length > 1 ? 's' : ''} Assigned`,
        message: `${req.user.name} imported and assigned ${inserted.length} new lead${inserted.length > 1 ? 's' : ''} to you.`,
        metadata: { count: inserted.length, source: 'csv' },
      });
    } else if (activeCallers.length > 0) {
      for (const caller of activeCallers) {
        const countForCaller = inserted.filter((l) => String(l.assignedTo) === String(caller._id)).length;
        if (countForCaller > 0) {
          await createNotificationSafe({
            userId: caller._id,
            type: 'lead_assigned',
            title: `${countForCaller} New CSV Lead${countForCaller > 1 ? 's' : ''} Assigned`,
            message: `${req.user.name} imported CSV and distributed ${countForCaller} lead${countForCaller > 1 ? 's' : ''} to you.`,
            metadata: { count: countForCaller, source: 'csv' },
          });
        }
      }
    }

    // Auto-create calling task for assignee(s) so it appears immediately on their screen
    const createdTasks = [];
    if (createTask) {
      const dueDate = taskDueDate ? new Date(taskDueDate) : new Date(Date.now() + 24 * 3600 * 1000);

      if (singleCaller) {
        const t = await Task.create({
          title: taskTitle || `Call & WhatsApp: Batch of ${inserted.length} new assigned leads`,
          priority: taskPriority || 'High',
          status: 'Pending',
          assignedTo: singleCaller._id,
          assignedToName: singleCaller.name,
          dueDate,
        });
        createdTasks.push(t);
      } else if (activeCallers.length > 0) {
        for (const caller of activeCallers) {
          const countForCaller = inserted.filter((l) => String(l.assignedTo) === String(caller._id)).length;
          if (countForCaller > 0) {
            const t = await Task.create({
              title: taskTitle || `Call & WhatsApp: Batch of ${countForCaller} new leads assigned via CSV`,
              priority: taskPriority || 'High',
              status: 'Pending',
              assignedTo: caller._id,
              assignedToName: caller.name,
              dueDate,
            });
            createdTasks.push(t);
          }
        }
      }
    }

    res.status(201).json({
      success: true,
      message: `Imported ${inserted.length} leads successfully${skippedCount ? ` (${skippedCount} rows without phone skipped)` : ''}${createdTasks.length ? ' and created calling tasks' : ''}`,
      count: inserted.length,
      skippedCount,
      autoDistributed: activeCallers.length > 0,
      assignedTo: singleCaller ? singleCaller.name : null,
      leads: inserted,
      tasks: createdTasks,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create a single lead
// @route   POST /api/leads
export const createLead = async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      company,
      city,
      service,
      notes,
      assignedTo,
      createTask = false,
      taskTitle,
      taskDueDate,
      taskPriority = 'High',
    } = req.body;

    const cleanPhone = String(phone || '').replace(/\s+/g, '').trim();
    if (!cleanPhone) {
      return res.status(400).json({ success: false, message: 'Phone number is required' });
    }

    let assignedToName = 'Unassigned';
    let callerObj = null;
    if (assignedTo) {
      callerObj = await User.findById(assignedTo);
      if (callerObj) assignedToName = callerObj.name;
    }

    const lead = await Lead.create({
      name: (name && name.trim()) || company || 'Client Lead',
      phone: cleanPhone,
      email: email || '',
      company: company || '',
      city: city || '',
      service: service || 'Custom Web Development',
      notes: notes || '',
      status: 'New',
      assignedTo: assignedTo || null,
      assignedToName,
      history: [
        {
          type: assignedToName !== 'Unassigned' ? 'assignment' : 'status',
          channel: 'System',
          callerName: req.user.name,
          callerId: req.user._id,
          fromStatus: null,
          toStatus: 'New',
          note: assignedToName !== 'Unassigned' ? `Lead created and assigned to ${assignedToName}` : 'Lead created manually',
          timestamp: new Date(),
        },
      ],
    });

    if (callerObj) {
      await createNotificationSafe({
        userId: callerObj._id,
        type: 'lead_assigned',
        title: `New Lead Assigned: ${lead.name}`,
        message: `${req.user.name} created and assigned ${lead.name} (${lead.phone}) to you.`,
        leadId: lead._id,
        leadName: lead.name,
        metadata: { assignedBy: req.user.name },
      });
    }

    let createdTask = null;
    if (createTask && callerObj) {
      createdTask = await Task.create({
        title: taskTitle || `Call & WhatsApp new lead: ${name} (${service || 'IT Inquiry'})`,
        priority: taskPriority,
        status: 'Pending',
        assignedTo: callerObj._id,
        assignedToName: callerObj.name,
        dueDate: taskDueDate ? new Date(taskDueDate) : new Date(Date.now() + 24 * 3600 * 1000),
      });
    }

    res.status(201).json({ success: true, lead, task: createdTask });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Add note to a lead
// @route   PATCH /api/leads/:id/note
export const addLeadNote = async (req, res) => {
  try {
    const { note } = req.body;
    if (!note || !note.trim()) {
      return res.status(400).json({ success: false, message: 'Note content is required' });
    }

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const access = ensureLeadAccess(lead, req.user);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    lead.notes = note.trim();
    lead.history.unshift({
      type: 'note',
      channel: 'Note',
      callerName: req.user.name,
      callerId: req.user._id,
      fromStatus: lead.status,
      toStatus: lead.status,
      note: note.trim(),
      timestamp: new Date(),
    });

    await lead.save();
    res.status(200).json({ success: true, lead });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Log a WhatsApp message sent to a lead
// @route   POST /api/leads/:id/whatsapp
export const logWhatsAppMessage = async (req, res) => {
  try {
    const { message, templateTitle = 'WhatsApp Message' } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'WhatsApp message content is required' });
    }

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const access = ensureLeadAccess(lead, req.user);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    lead.lastContactedAt = new Date();
    lead.history.unshift({
      type: 'whatsapp',
      channel: 'WhatsApp',
      callerName: req.user.name,
      callerId: req.user._id,
      fromStatus: lead.status,
      toStatus: lead.status,
      note: message.trim(),
      whatsappMessage: message.trim(),
      templateTitle,
      timestamp: new Date(),
    });

    await lead.save();
    res.status(200).json({ success: true, lead });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Generate & save an IT quotation / proposal for a lead
// @route   POST /api/leads/:id/proposal
export const createLeadProposal = async (req, res) => {
  try {
    const {
      packageTitle = 'IT Solutions Proposal',
      service,
      items = [],
      discount = 0,
      timeline = '10-14 Business Days',
      paymentTerms = '40% Advance • 30% Design Sign-off • 30% Launch',
      validUntil = null,
      notes = '',
      sentVia = 'WhatsApp',
      markProposalSent = true,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one quotation line item is required' });
    }

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const access = ensureLeadAccess(lead, req.user);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    const cleanItems = items.map((item) => ({
      title: String(item.title || 'Service Item').trim(),
      description: String(item.description || '').trim(),
      amount: Math.max(0, Number(item.amount) || 0),
    }));

    const subtotal = cleanItems.reduce((sum, i) => sum + i.amount, 0);
    const cleanDiscount = Math.max(0, Number(discount) || 0);
    const totalAmount = Math.max(0, subtotal - cleanDiscount);
    const quoteNumber = `QEV-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;

    const proposal = {
      quoteNumber,
      packageTitle,
      service: service || lead.service || 'Custom IT Solutions',
      items: cleanItems,
      subtotal,
      discount: cleanDiscount,
      totalAmount,
      timeline,
      paymentTerms,
      validUntil: validUntil ? new Date(validUntil) : new Date(Date.now() + 7 * 24 * 3600 * 1000),
      notes,
      sentVia,
      createdByName: req.user.name,
      createdBy: req.user._id,
      createdAt: new Date(),
    };

    const prevStatus = lead.status;
    lead.proposals.unshift(proposal);
    lead.dealValue = totalAmount;
    lead.lastContactedAt = new Date();
    if (markProposalSent && lead.status !== 'Converted') {
      lead.status = 'Proposal Sent';
    }

    lead.history.unshift({
      type: 'proposal',
      channel: sentVia,
      callerName: req.user.name,
      callerId: req.user._id,
      fromStatus: prevStatus,
      toStatus: lead.status,
      templateTitle: `${quoteNumber} • ₹${totalAmount.toLocaleString('en-IN')}`,
      note: `Generated ${packageTitle} (${quoteNumber}) worth ₹${totalAmount.toLocaleString('en-IN')} via ${sentVia}. Timeline: ${timeline}.`,
      timestamp: new Date(),
    });

    await lead.save();
    res.status(201).json({ success: true, lead, proposal: lead.proposals[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update deal value (INR) on a lead
// @route   PATCH /api/leads/:id/deal
export const updateLeadDealValue = async (req, res) => {
  try {
    const { dealValue } = req.body;
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const access = ensureLeadAccess(lead, req.user);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    lead.dealValue = Math.max(0, Number(dealValue) || 0);
    await lead.save();

    res.status(200).json({ success: true, lead });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete a lead
// @route   DELETE /api/leads/:id
export const deleteLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    const access = ensureLeadAccess(lead, req.user);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }

    await Lead.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Lead deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Clear all leads EXCEPT Interested leads
// @route   DELETE /api/leads/clear-all
export const clearAllLeads = async (req, res) => {
  try {
    // Delete all leads except those with status 'Interested' (case-insensitive)
    const result = await Lead.deleteMany({
      status: { $not: /^interested$/i },
    });

    const preservedCount = await Lead.countDocuments({
      status: { $regex: /^interested$/i },
    });

    res.status(200).json({
      success: true,
      count: result.deletedCount,
      preservedCount,
      message: `Successfully cleared ${result.deletedCount} lead${result.deletedCount === 1 ? '' : 's'}. Preserved ${preservedCount} interested lead${preservedCount === 1 ? '' : 's'}.`,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Toggle star / pin on a client lead for personal space
// @route   PATCH /api/leads/:id/star
export const toggleStarLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    const access = ensureLeadAccess(lead, req.user);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: access.message });
    }
    lead.isStarred = !lead.isStarred;
    await lead.save();
    res.status(200).json({ success: true, lead, isStarred: lead.isStarred });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
