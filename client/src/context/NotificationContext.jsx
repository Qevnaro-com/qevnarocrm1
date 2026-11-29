import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { notificationAPI } from '../services/api';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { currentUser } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [targetProgress, setTargetProgress] = useState({
    callsToday: 0,
    dailyCallTarget: 20,
    conversionsToday: 0,
    dailyConversionTarget: 2,
    overdueFollowupsCount: 0,
  });
  const [loading, setLoading] = useState(false);
  const lastSyncRef = useRef(0);

  const refreshNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!currentUser) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    lastSyncRef.current = Date.now();
    if (!silent) setLoading(true);
    try {
      const res = await notificationAPI.getNotifications();
      if (res.success) {
        const list = Array.isArray(res.notifications) ? res.notifications : [];
        setNotifications(list);
        setUnreadCount(typeof res.unreadCount === 'number' ? res.unreadCount : list.filter((n) => !n.isRead).length);
        if (res.targetProgress) {
          setTargetProgress(res.targetProgress);
        }
      }
    } catch (err) {
      console.warn('Notification sync warning:', err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  useEffect(() => {
    const handleFocus = () => {
      if (
        currentUser &&
        document.visibilityState === 'visible' &&
        Date.now() - lastSyncRef.current > 2000
      ) {
        refreshNotifications({ silent: true });
      }
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('visibilitychange', handleFocus);

    const interval = setInterval(() => {
      if (currentUser && document.visibilityState === 'visible') {
        refreshNotifications({ silent: true });
      }
    }, 20000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('visibilitychange', handleFocus);
      clearInterval(interval);
    };
  }, [currentUser, refreshNotifications]);

  const markAsRead = async (id) => {
    const target = notifications.find((n) => n._id === id);
    if (!target || target.isRead) return;

    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await notificationAPI.markRead(id);
    } catch (err) {
      console.warn('markAsRead error:', err.message);
    }
  };

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await notificationAPI.markAllRead();
    } catch (err) {
      console.warn('markAllAsRead error:', err.message);
    }
  };

  const dismissNotification = async (id) => {
    const target = notifications.find((n) => n._id === id);
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    if (target && !target.isRead) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    try {
      await notificationAPI.dismiss(id);
    } catch (err) {
      console.warn('dismissNotification error:', err.message);
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        targetProgress,
        loading,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
        dismissNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return ctx;
};

export default NotificationContext;
