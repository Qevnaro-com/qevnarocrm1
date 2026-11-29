import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { ROLES, LEAD_STATUS } from '../types/constants';
import { leadAPI } from '../services/api';

const LeadContext = createContext(null);

export const LeadProvider = ({ children }) => {
  const { currentUser, isAdmin, users } = useAuth();

  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentLeadIndex, setCurrentLeadIndexState] = useState(0);
  const activeLeadIdRef = useRef(null);
  const lastFetchRef = useRef(0);

  // Sync leads dynamically from backend MongoDB API
  const fetchLeads = useCallback(async ({ silent = false } = {}) => {
    if (!currentUser) {
      setLeads([]);
      return;
    }
    lastFetchRef.current = Date.now();
    if (!silent) setLoading(true);
    try {
      const res = await leadAPI.getLeads();
      if (res.success && Array.isArray(res.leads)) {
        setLeads(res.leads);
      }
    } catch (err) {
      console.warn('Backend fetch leads error:', err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Real-time multi-device sync: refresh on focus and light periodic background poll
  useEffect(() => {
    const handleSync = () => {
      if (
        currentUser &&
        document.visibilityState === 'visible' &&
        Date.now() - lastFetchRef.current > 2000
      ) {
        fetchLeads({ silent: true });
      }
    };

    window.addEventListener('focus', handleSync);
    window.addEventListener('visibilitychange', handleSync);

    const interval = setInterval(() => {
      if (currentUser && document.visibilityState === 'visible') {
        fetchLeads({ silent: true });
      }
    }, 12000);

    return () => {
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('visibilitychange', handleSync);
      clearInterval(interval);
    };
  }, [currentUser, fetchLeads]);

  // Active callers for distribution
  const callers = users.filter(
    (u) =>
      (u.role === ROLES.CALLER || u.role === 'Caller' || u.role === 'Telecaller') &&
      (u.status === 'Active' || !u.status)
  );

  // Leads accessible to current user
  const accessibleLeads = useMemo(
    () =>
      isAdmin
        ? leads
        : leads.filter(
            (lead) =>
              String(lead.assignedTo) === String(currentUser?._id) ||
              (currentUser?.name &&
                lead.assignedToName &&
                lead.assignedToName.toLowerCase() === currentUser.name.toLowerCase()) ||
              !lead.assignedTo ||
              lead.assignedToName === 'Unassigned'
          ),
    [isAdmin, leads, currentUser?._id, currentUser?.name]
  );

  const setCurrentLeadIndex = useCallback(
    (indexOrUpdater) => {
      setCurrentLeadIndexState((prev) => {
        const nextIdx =
          typeof indexOrUpdater === 'function' ? indexOrUpdater(prev) : indexOrUpdater;
        activeLeadIdRef.current = accessibleLeads[nextIdx]?._id || null;
        return nextIdx;
      });
    },
    [accessibleLeads]
  );

  // Keep active lead pinned when background polling reorders leads
  useEffect(() => {
    if (accessibleLeads.length === 0) {
      activeLeadIdRef.current = null;
      return;
    }
    if (activeLeadIdRef.current) {
      const foundIdx = accessibleLeads.findIndex(
        (l) => String(l._id) === String(activeLeadIdRef.current)
      );
      if (foundIdx !== -1) {
        if (foundIdx !== currentLeadIndex) {
          setCurrentLeadIndexState(foundIdx);
        }
        return;
      }
    }
    activeLeadIdRef.current = accessibleLeads[Math.min(currentLeadIndex, accessibleLeads.length - 1)]?._id || null;
  }, [accessibleLeads]);

  // Update lead status with activity timeline history & sync to backend
  const updateLeadStatus = async (leadId, newStatus, note = '', callbackDate = null, meta = {}) => {
    let previousLeads = [];
    setLeads((prevLeads) => {
      previousLeads = prevLeads;
      return prevLeads.map((lead) => {
        if (lead._id !== leadId) return lead;

        const historyEntry = {
          _id: `h_${Date.now()}`,
          type: meta.type || 'call',
          channel: meta.channel || 'Phone',
          callerName: currentUser ? currentUser.name : 'Telecaller',
          callerId: currentUser ? currentUser._id : null,
          fromStatus: lead.status,
          toStatus: newStatus,
          note: note.trim() || `Status updated to ${newStatus}`,
          timestamp: new Date().toISOString(),
        };

        return {
          ...lead,
          status: newStatus,
          dealValue:
            meta.dealValue !== undefined && meta.dealValue !== null && meta.dealValue !== ''
              ? Math.max(0, Number(meta.dealValue) || 0)
              : lead.dealValue,
          callbackDate: newStatus === LEAD_STATUS.CALLBACK_REQUIRED ? callbackDate : null,
          lastContactedAt: new Date().toISOString(),
          notes: note.trim() ? note.trim() : lead.notes,
          history: [historyEntry, ...(lead.history || [])],
        };
      });
    });

    // Sync to MongoDB backend
    try {
      const res = await leadAPI.updateStatus(leadId, newStatus, note, callbackDate, meta);
      if (res.success && res.lead) {
        setLeads((prev) => prev.map((l) => (l._id === leadId ? res.lead : l)));
        return { success: true, lead: res.lead };
      }
      if (previousLeads.length) setLeads(previousLeads);
      return { success: false, message: res.message || 'Server failed to save lead status' };
    } catch (err) {
      console.warn('Backend updateLeadStatus warning:', err.message);
      if (previousLeads.length) setLeads(previousLeads);
      return { success: false, message: err.message };
    }
  };

  // Add notes to a lead dynamically
  const addLeadNote = async (leadId, noteText) => {
    if (!noteText.trim()) return;

    try {
      const res = await leadAPI.addNote(leadId, noteText.trim());
      if (res.success && res.lead) {
        setLeads((prev) => prev.map((l) => (l._id === leadId ? res.lead : l)));
        return { success: true, lead: res.lead };
      }
      return { success: false, message: res.message };
    } catch (err) {
      console.warn('Backend addLeadNote error:', err.message);
      return { success: false, message: err.message };
    }
  };

  // Log WhatsApp message in lead history
  const logWhatsAppMessage = async (leadId, message, templateTitle = 'WhatsApp Message') => {
    if (!message || !message.trim()) return { success: false, message: 'Message is empty' };

    const optimisticEntry = {
      _id: `wa_${Date.now()}`,
      type: 'whatsapp',
      channel: 'WhatsApp',
      callerName: currentUser ? currentUser.name : 'Telecaller',
      callerId: currentUser ? currentUser._id : null,
      note: message.trim(),
      whatsappMessage: message.trim(),
      templateTitle,
      timestamp: new Date().toISOString(),
    };

    let previousLeads = [];
    setLeads((prev) => {
      previousLeads = prev;
      return prev.map((l) =>
        l._id === leadId
          ? {
              ...l,
              lastContactedAt: new Date().toISOString(),
              history: [optimisticEntry, ...(l.history || [])],
            }
          : l
      );
    });

    try {
      const res = await leadAPI.logWhatsApp(leadId, message.trim(), templateTitle);
      if (res.success && res.lead) {
        setLeads((prev) => prev.map((l) => (l._id === leadId ? res.lead : l)));
        return { success: true, lead: res.lead };
      }
      if (previousLeads.length) setLeads(previousLeads);
      return { success: false, message: res.message };
    } catch (err) {
      console.warn('Backend logWhatsAppMessage error:', err.message);
      if (previousLeads.length) setLeads(previousLeads);
      return { success: false, message: err.message };
    }
  };

  // Create & save IT Proposal / Quotation on a lead
  const createProposal = async (leadId, proposalData) => {
    try {
      const res = await leadAPI.createProposal(leadId, proposalData);
      if (res.success && res.lead) {
        setLeads((prev) => prev.map((l) => (l._id === leadId ? res.lead : l)));
        return { success: true, lead: res.lead, proposal: res.proposal };
      }
      return { success: false, message: res.message || 'Failed to save proposal' };
    } catch (err) {
      console.warn('Backend createProposal error:', err.message);
      return { success: false, message: err.message };
    }
  };

  // Update deal value (INR) on a lead
  const updateDealValue = async (leadId, dealValue) => {
    const cleanVal = Math.max(0, Number(dealValue) || 0);
    let previousLeads = [];
    setLeads((prev) => {
      previousLeads = prev;
      return prev.map((l) => (l._id === leadId ? { ...l, dealValue: cleanVal } : l));
    });
    try {
      const res = await leadAPI.updateDealValue(leadId, cleanVal);
      if (res.success && res.lead) {
        setLeads((prev) => prev.map((l) => (l._id === leadId ? res.lead : l)));
        return { success: true, lead: res.lead };
      }
      if (previousLeads.length) setLeads(previousLeads);
      return { success: false, message: res.message };
    } catch (err) {
      console.warn('Backend updateDealValue error:', err.message);
      if (previousLeads.length) setLeads(previousLeads);
      return { success: false, message: err.message };
    }
  };

  // Assign single lead to a specific caller
  const assignLead = async (leadId, callerId) => {
    try {
      await leadAPI.assign([leadId], callerId);
      await fetchLeads();
      return { success: true };
    } catch (err) {
      console.warn('Backend assignLead error:', err.message);
      return { success: false, message: err.message };
    }
  };

  // Bulk assign multiple leads
  const bulkAssignLeads = async (leadIds, callerId) => {
    try {
      await leadAPI.assign(leadIds, callerId);
      await fetchLeads();
      return { success: true };
    } catch (err) {
      console.warn('Backend bulkAssignLeads error:', err.message);
      return { success: false, message: err.message };
    }
  };

  // Auto-distribute leads round-robin via backend API
  const autoDistributeLeads = async (leadIdsToDistribute = null) => {
    try {
      const res = await leadAPI.autoDistribute(leadIdsToDistribute);
      if (res.success) {
        await fetchLeads();
        return { success: true, count: res.count, message: res.message };
      }
      return { success: false, message: res.message || 'Auto-distribution failed' };
    } catch (err) {
      console.warn('Backend autoDistribute error:', err.message);
      return { success: false, message: err.message };
    }
  };

  // Import CSV parsed leads dynamically via backend API
  const importLeads = async (newLeadsList, options = {}) => {
    try {
      const res = await leadAPI.uploadCsv(newLeadsList, options);
      if (res.success) {
        await fetchLeads();
        return {
          success: true,
          count: res.count,
          assignedTo: res.assignedTo,
          tasksCount: res.tasks?.length || 0,
        };
      }
      return { success: false, message: res.message || 'CSV upload failed' };
    } catch (err) {
      console.warn('Backend importLeads error:', err.message);
      return { success: false, message: err.message };
    }
  };

  // Add single lead manually dynamically
  const addLead = async (leadData) => {
    try {
      const res = await leadAPI.createLead(leadData);
      if (res.success && res.lead) {
        setLeads((prev) => [res.lead, ...prev]);
        return { success: true, lead: res.lead };
      }
      return { success: false, message: res.message || 'Failed to create lead' };
    } catch (err) {
      console.warn('Backend addLead error:', err.message);
      return { success: false, message: err.message || 'Failed to create lead' };
    }
  };

  // Delete a lead dynamically
  const deleteLead = async (leadId) => {
    try {
      await leadAPI.deleteLead(leadId);
      setLeads((prev) => prev.filter((l) => l._id !== leadId));
      return { success: true };
    } catch (err) {
      console.warn('Backend deleteLead error:', err.message);
      return { success: false, message: err.message };
    }
  };

  // Clear non-interested leads from the CRM (preserves Interested leads)
  const clearAllLeads = async () => {
    try {
      const res = await leadAPI.clearAllLeads();
      if (res.success) {
        // Optimistically retain only Interested leads in local state
        setLeads((prev) =>
          prev.filter((l) => l.status && l.status.toLowerCase() === 'interested')
        );
        // Sync with backend database
        await fetchLeads();
        return {
          success: true,
          count: res.count,
          preservedCount: res.preservedCount,
          message: res.message,
        };
      }
      return { success: false, message: res.message || 'Failed to clear leads' };
    } catch (err) {
      console.warn('Backend clearAllLeads error:', err.message);
      return { success: false, message: err.message };
    }
  };

  // Toggle star / pin on client lead for personal space
  const toggleStarLead = async (leadId) => {
    setLeads((prev) =>
      prev.map((l) => (l._id === leadId ? { ...l, isStarred: !l.isStarred } : l))
    );
    try {
      const res = await leadAPI.toggleStar(leadId);
      if (res.success && res.lead) {
        setLeads((prev) => prev.map((l) => (l._id === leadId ? res.lead : l)));
        return { success: true, isStarred: res.isStarred };
      }
      return { success: false };
    } catch (err) {
      console.warn('Backend toggleStar error:', err.message);
      setLeads((prev) =>
        prev.map((l) => (l._id === leadId ? { ...l, isStarred: !l.isStarred } : l))
      );
      return { success: false, message: err.message };
    }
  };

  return (
    <LeadContext.Provider
      value={{
        leads,
        accessibleLeads,
        callers,
        loading,
        currentLeadIndex,
        setCurrentLeadIndex,
        fetchLeads,
        updateLeadStatus,
        addLeadNote,
        logWhatsAppMessage,
        createProposal,
        updateDealValue,
        assignLead,
        bulkAssignLeads,
        autoDistributeLeads,
        importLeads,
        addLead,
        deleteLead,
        clearAllLeads,
        toggleStarLead,
      }}
    >
      {children}
    </LeadContext.Provider>
  );
};

export const useLeads = () => {
  const context = useContext(LeadContext);
  if (!context) {
    throw new Error('useLeads must be used within a LeadProvider');
  }
  return context;
};

export default LeadContext;
