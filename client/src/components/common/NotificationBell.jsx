import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  UserPlus,
  Clock,
  Target,
  CheckCheck,
  X,
  RefreshCw,
  Sparkles,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { useLeads } from '../../context/LeadContext';
import { useAuth } from '../../context/AuthContext';

const formatTimeAgo = (ts) => {
  if (!ts) return '';
  const diffSec = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(ts).toLocaleDateString([], { day: '2-digit', month: 'short' });
};

export const NotificationBell = ({ onOpenLeadModal }) => {
  const {
    notifications,
    unreadCount,
    targetProgress,
    loading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    dismissNotification,
  } = useNotifications();
  const { accessibleLeads, setCurrentLeadIndex } = useLeads();
  const { isCaller, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [filterType, setFilterType] = useState('ALL'); // ALL | lead_assigned | followup_missed | target_missed
  const containerRef = useRef(null);

  // Close dropdown on click outside or Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const counts = useMemo(() => {
    const map = { ALL: notifications.length, lead_assigned: 0, followup_missed: 0, target_missed: 0 };
    notifications.forEach((n) => {
      if (map[n.type] !== undefined) map[n.type] += 1;
    });
    return map;
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    if (filterType === 'ALL') return notifications;
    return notifications.filter((n) => n.type === filterType);
  }, [notifications, filterType]);

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
    }

    if (notif.leadId) {
      const idx = accessibleLeads.findIndex((l) => String(l._id) === String(notif.leadId));
      if (idx !== -1) {
        if (onOpenLeadModal) {
          onOpenLeadModal(accessibleLeads[idx]);
          setIsOpen(false);
          return;
        }
        setCurrentLeadIndex(idx);
        navigate('/calling');
        setIsOpen(false);
        return;
      }
    }

    if (notif.type === 'followup_missed') {
      navigate('/followups');
    } else if (notif.type === 'lead_assigned') {
      navigate(isAdmin ? '/leads' : '/calling');
    } else if (notif.type === 'target_missed') {
      navigate(isAdmin ? '/analytics' : '/calling');
    }
    setIsOpen(false);
  };

  const targetPct =
    targetProgress?.dailyCallTarget > 0
      ? Math.min(100, Math.round((targetProgress.callsToday / targetProgress.dailyCallTarget) * 100))
      : 0;

  return (
    <div className="relative" ref={containerRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) refreshNotifications();
        }}
        className={`relative p-2 rounded-xl border transition-all active:scale-95 ${
          isOpen
            ? 'bg-brand-navy text-white border-brand-navy shadow-sm'
            : unreadCount > 0
            ? 'bg-blue-50/80 text-brand-navy border-blue-200 hover:bg-blue-100/80'
            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
        }`}
        aria-label="Notifications"
        title="Notifications (Lead Assigned, Follow-up Missed, Target Alerts)"
      >
        <Bell className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${unreadCount > 0 && !isOpen ? 'animate-wiggle' : ''}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown Panel */}
      {isOpen && (
        <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-full sm:mt-2 sm:w-[400px] bg-white rounded-2xl shadow-brand-lg border border-slate-200 z-50 overflow-hidden modal-slide-up">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-brand-navy to-brand-navy-light text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-brand-accent" />
              <h3 className="text-sm font-bold text-white">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                  {unreadCount} New
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={refreshNotifications}
                className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
                title="Refresh alerts"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-blue-100 flex items-center gap-1 transition-colors"
                >
                  <CheckCheck className="w-3 h-3" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>
          </div>

          {/* Daily Target Mini-Tracker (for Callers) */}
          {isCaller && targetProgress && (
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-brand-accent" />
                  Today&apos;s Call Target
                </span>
                <span className="font-mono font-bold text-brand-navy">
                  {targetProgress.callsToday} / {targetProgress.dailyCallTarget} calls ({targetPct}%)
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    targetPct >= 100
                      ? 'bg-emerald-500'
                      : targetPct >= 50
                      ? 'bg-brand-accent'
                      : 'bg-amber-500'
                  }`}
                  style={{ width: `${targetPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Category Filter Tabs */}
          <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1 overflow-x-auto scrollbar-none bg-white">
            {[
              { id: 'ALL', label: 'All', count: counts.ALL },
              { id: 'lead_assigned', label: 'Assigned', count: counts.lead_assigned },
              { id: 'followup_missed', label: 'Follow-up Miss', count: counts.followup_missed },
              { id: 'target_missed', label: 'Target Miss', count: counts.target_missed },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
                  filterType === tab.id
                    ? 'bg-brand-navy text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1 rounded text-[9px] ${
                    filterType === tab.id ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Notifications List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((notif) => {
                const isLeadAssigned = notif.type === 'lead_assigned';
                const isFollowupMissed = notif.type === 'followup_missed';
                const isTargetMissed = notif.type === 'target_missed';

                const iconConfig = isLeadAssigned
                  ? { Icon: UserPlus, bg: 'bg-blue-100 text-brand-accent' }
                  : isFollowupMissed
                  ? { Icon: Clock, bg: 'bg-rose-100 text-rose-600' }
                  : isTargetMissed
                  ? { Icon: Target, bg: 'bg-amber-100 text-amber-700' }
                  : { Icon: Sparkles, bg: 'bg-slate-100 text-slate-600' };

                const IconComp = iconConfig.Icon;

                return (
                  <div
                    key={notif._id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-3.5 flex items-start gap-3 cursor-pointer transition-colors group ${
                      notif.isRead ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/40 hover:bg-blue-50/80'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${iconConfig.bg}`}>
                      <IconComp className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-xs leading-snug ${notif.isRead ? 'font-semibold text-slate-700' : 'font-bold text-slate-900'}`}>
                          {notif.title}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {!notif.isRead && (
                            <span className="w-2 h-2 rounded-full bg-brand-accent" />
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissNotification(notif._id);
                            }}
                            className="p-0.5 rounded text-slate-300 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all"
                            title="Dismiss"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        {notif.message}
                      </p>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-[10px] text-slate-400 font-medium">
                          {formatTimeAgo(notif.createdAt)}
                        </span>
                        <span className="text-[10px] font-bold text-brand-accent flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span>Open</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-10 px-4 text-center space-y-2">
                <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Bell className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-700">All caught up!</p>
                <p className="text-[11px] text-slate-400">
                  No {filterType === 'ALL' ? '' : filterType.replace('_', ' ')} alerts right now.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
