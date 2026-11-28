import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import Lead from '../models/Lead.js';
import User from '../models/User.js';

/**
 * Create a notification while respecting optional dedupeKey per user.
 */
export const createNotificationSafe = async ({
  userId,
  type,
  title,
  message,
  leadId = null,
  leadName = '',
  dedupeKey = null,
  metadata = {},
}) => {
  if (!userId || mongoose.connection.readyState !== 1) return null;

  try {
    if (dedupeKey) {
      const existing = await Notification.findOne({ userId, dedupeKey }).lean();
      if (existing) return existing;
    }

    const doc = await Notification.create({
      userId,
      type,
      title,
      message,
      leadId,
      leadName,
      dedupeKey,
      metadata,
    });
    return doc;
  } catch (err) {
    console.warn('[Notifications] createNotificationSafe error:', err.message);
    return null;
  }
};

// Get IST date boundaries for today and yesterday
const getISTDayBounds = (offsetDays = 0) => {
  const now = new Date();
  const istNow = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  istNow.setUTCDate(istNow.getUTCDate() + offsetDays);
  const yyyy = istNow.getUTCFullYear();
  const mm = String(istNow.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(istNow.getUTCDate()).padStart(2, '0');
  const dateStr = `${yyyy}-${mm}-${dd}`;

  // Convert IST midnight to UTC Date
  const startUtc = new Date(`${dateStr}T00:00:00.000+05:30`);
  const endUtc = new Date(`${dateStr}T23:59:59.999+05:30`);
  const istHour = new Date(now.getTime() + 5.5 * 60 * 60 * 1000).getUTCHours();

  return { dateStr, startUtc, endUtc, istHour, dayOfWeek: istNow.getUTCDay() };
};

// Count calls/interactions logged by a caller within a UTC window
const countCallerInteractionsInWindow = async (callerId, callerName, startUtc, endUtc) => {
  const leads = await Lead.find({
    $or: [
      { 'history.callerId': callerId },
      ...(callerName ? [{ 'history.callerName': callerName }] : []),
    ],
  }).select('history');

  let callsCount = 0;
  let conversionsCount = 0;

  leads.forEach((lead) => {
    (lead.history || []).forEach((entry) => {
      const ts = new Date(entry.timestamp);
      const isCallerMatch =
        (entry.callerId && String(entry.callerId) === String(callerId)) ||
        (!entry.callerId && callerName && entry.callerName === callerName);

      if (isCallerMatch && ts >= startUtc && ts <= endUtc) {
        const entryType = entry.type || 'call';
        if (entryType === 'call' || entryType === 'whatsapp' || entryType === 'status') {
          callsCount += 1;
        }
        if (entry.toStatus === 'Converted' && entry.fromStatus !== 'Converted') {
          conversionsCount += 1;
        }
      }
    });
  });

  return { callsCount, conversionsCount };
};

/**
 * Synchronize missed follow-up and missed target alerts for the authenticated user.
 */
export const syncAutomatedAlertsForUser = async (user) => {
  if (!user || mongoose.connection.readyState !== 1) {
    return { callsToday: 0, dailyCallTarget: 20, conversionsToday: 0, dailyConversionTarget: 2 };
  }

  const now = new Date();
  const isAdmin = user.role === 'Super Admin';
  const todayBounds = getISTDayBounds(0);
  const yesterdayBounds = getISTDayBounds(-1);

  // 1. Check Missed Follow-ups (callbackDate in the past & still pending action)
  const closedStatuses = ['Converted', 'Not Interested', 'Invalid Number'];
  const overdueQuery = {
    callbackDate: { $ne: null, $lt: now },
    status: { $nin: closedStatuses },
  };

  if (!isAdmin) {
    overdueQuery.$or = [
      { assignedTo: user._id },
      ...(user.name ? [{ assignedToName: user.name }] : []),
    ];
  }

  const overdueLeads = await Lead.find(overdueQuery)
    .sort({ callbackDate: -1 })
    .limit(20)
    .select('name phone callbackDate assignedTo assignedToName status');

  for (const lead of overdueLeads) {
    const cbIso = new Date(lead.callbackDate).toISOString().slice(0, 16);
    const formattedCb = new Date(lead.callbackDate).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    const dedupeKey = `followup_missed_${user._id}_${lead._id}_${cbIso}`;
    await createNotificationSafe({
      userId: user._id,
      type: 'followup_missed',
      title: `Follow-up Missed: ${lead.name}`,
      message: isAdmin
        ? `Callback due at ${formattedCb} for ${lead.name} (${lead.phone}) is overdue • Caller: ${lead.assignedToName || 'Unassigned'}`
        : `Your scheduled callback at ${formattedCb} for ${lead.name} (${lead.phone}) was missed. Call back now!`,
      leadId: lead._id,
      leadName: lead.name,
      dedupeKey,
      metadata: {
        callbackDate: lead.callbackDate,
        phone: lead.phone,
        assignedToName: lead.assignedToName,
      },
    });
  }

  // 2. Check Daily Calling Target & Missed Target Alerts
  const dailyCallTarget = user.dailyCallTarget || 20;
  const dailyConversionTarget = user.dailyConversionTarget ?? 2;

  const todayStats = await countCallerInteractionsInWindow(
    user._id,
    user.name,
    todayBounds.startUtc,
    todayBounds.endUtc
  );

  if (isAdmin) {
    // Admin gets alerts if active callers missed yesterday's target (or today's after 6 PM IST)
    const activeCallers = await User.find({ role: 'Caller', status: 'Active' }).select(
      'name dailyCallTarget dailyConversionTarget createdAt'
    );

    for (const caller of activeCallers) {
      const target = caller.dailyCallTarget || 20;
      const callerAssignedCount = await Lead.countDocuments({ assignedTo: caller._id });
      if (callerAssignedCount === 0) continue;

      // Yesterday check (skip Sunday = 0)
      if (yesterdayBounds.dayOfWeek !== 0 && new Date(caller.createdAt) < yesterdayBounds.startUtc) {
        const yStats = await countCallerInteractionsInWindow(
          caller._id,
          caller.name,
          yesterdayBounds.startUtc,
          yesterdayBounds.endUtc
        );
        if (yStats.callsCount < target) {
          await createNotificationSafe({
            userId: user._id,
            type: 'target_missed',
            title: `Target Missed: ${caller.name}`,
            message: `${caller.name} logged ${yStats.callsCount}/${target} calls on ${yesterdayBounds.dateStr}.`,
            dedupeKey: `target_missed_admin_${caller._id}_${yesterdayBounds.dateStr}`,
            metadata: {
              callerId: caller._id,
              callerName: caller.name,
              callsCount: yStats.callsCount,
              target,
              date: yesterdayBounds.dateStr,
            },
          });
        }
      }

      // Today evening check (after 18:00 IST)
      if (todayBounds.istHour >= 18) {
        const tStats = await countCallerInteractionsInWindow(
          caller._id,
          caller.name,
          todayBounds.startUtc,
          todayBounds.endUtc
        );
        if (tStats.callsCount < target) {
          await createNotificationSafe({
            userId: user._id,
            type: 'target_missed',
            title: `Today's Target Behind: ${caller.name}`,
            message: `${caller.name} has completed ${tStats.callsCount}/${target} daily calls today.`,
            dedupeKey: `target_missed_admin_${caller._id}_${todayBounds.dateStr}`,
            metadata: {
              callerId: caller._id,
              callerName: caller.name,
              callsCount: tStats.callsCount,
              target,
              date: todayBounds.dateStr,
            },
          });
        }
      }
    }
  } else if (user.role === 'Caller') {
    const myAssignedCount = await Lead.countDocuments({
      $or: [{ assignedTo: user._id }, { assignedToName: user.name }],
    });

    if (myAssignedCount > 0) {
      // Yesterday missed target alert
      if (yesterdayBounds.dayOfWeek !== 0 && new Date(user.createdAt) < yesterdayBounds.startUtc) {
        const yStats = await countCallerInteractionsInWindow(
          user._id,
          user.name,
          yesterdayBounds.startUtc,
          yesterdayBounds.endUtc
        );
        if (yStats.callsCount < dailyCallTarget) {
          await createNotificationSafe({
            userId: user._id,
            type: 'target_missed',
            title: 'Daily Call Target Missed',
            message: `You completed ${yStats.callsCount} of ${dailyCallTarget} target calls on ${yesterdayBounds.dateStr}. Let's catch up today!`,
            dedupeKey: `target_missed_self_${user._id}_${yesterdayBounds.dateStr}`,
            metadata: {
              callsCount: yStats.callsCount,
              target: dailyCallTarget,
              date: yesterdayBounds.dateStr,
            },
          });
        }
      }

      // Today after 6 PM IST
      if (todayBounds.istHour >= 18 && todayStats.callsCount < dailyCallTarget) {
        await createNotificationSafe({
          userId: user._id,
          type: 'target_missed',
          title: 'Daily Target Alert',
          message: `You have logged ${todayStats.callsCount}/${dailyCallTarget} calls today. ${dailyCallTarget - todayStats.callsCount} calls remaining to hit your daily target!`,
          dedupeKey: `target_missed_self_${user._id}_${todayBounds.dateStr}`,
          metadata: {
            callsCount: todayStats.callsCount,
            target: dailyCallTarget,
            date: todayBounds.dateStr,
          },
        });
      }
    }
  }

  return {
    callsToday: todayStats.callsCount,
    dailyCallTarget,
    conversionsToday: todayStats.conversionsCount,
    dailyConversionTarget,
    overdueFollowupsCount: overdueLeads.length,
  };
};

// @desc    Get notifications for logged-in user (and sync automated alerts)
// @route   GET /api/notifications
export const getNotifications = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        success: true,
        notifications: [],
        unreadCount: 0,
        targetProgress: { callsToday: 0, dailyCallTarget: 20, conversionsToday: 0, dailyConversionTarget: 2 },
      });
    }

    const targetProgress = await syncAutomatedAlertsForUser(req.user);

    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ isRead: 1, createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });

    res.status(200).json({
      success: true,
      notifications,
      unreadCount,
      targetProgress,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Mark a single notification as read
// @route   PATCH /api/notifications/:id/read
export const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    res.status(200).json({ success: true, notification });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Mark all notifications as read for current user
// @route   PATCH /api/notifications/read-all
export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete / dismiss a notification
// @route   DELETE /api/notifications/:id
export const deleteNotification = async (req, res) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.status(200).json({ success: true, message: 'Notification dismissed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
