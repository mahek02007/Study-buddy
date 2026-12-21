import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import {
  createReminder,
  deleteReminder,
  fetchReminders,
  updateReminder,
} from '../services/productivityService.js';

const ReminderContext = createContext(null);

export const ReminderProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [permissionState, setPermissionState] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported',
  );
  const [activeAlert, setActiveAlert] = useState(null);

  const refreshReminders = useCallback(async () => {
    if (!isAuthenticated) {
      setReminders([]);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchReminders();
      setReminders(list);
    } catch {
      // ignore transient polling errors
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshReminders();
  }, [refreshReminders]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermissionState('unsupported');
      return 'unsupported';
    }
    const result = await Notification.requestPermission();
    setPermissionState(result);
    return result;
  }, []);

  // Poll reminders every 15 seconds across all routes to fire due browser notifications
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const checkDueReminders = async () => {
      const now = Date.now();
      const due = reminders.filter(
        (r) => !r.completed && !r.notified && new Date(r.reminderTime).getTime() <= now,
      );

      for (const rem of due) {
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(`Study Buddy Reminder: ${rem.title}`, {
              body:
                rem.description ||
                `${rem.reminderType} reminder${rem.subject?.name ? ` · ${rem.subject.name}` : ''}`,
            });
          } catch {
            // ignore notification error
          }
        }

        setActiveAlert(rem);

        try {
          const updated = await updateReminder(rem.id, { notified: true });
          setReminders((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        } catch {
          // ignore
        }
      }
    };

    checkDueReminders();
    const interval = setInterval(checkDueReminders, 15000);
    return () => clearInterval(interval);
  }, [isAuthenticated, reminders]);

  const addReminder = useCallback(async (payload) => {
    const created = await createReminder(payload);
    setReminders((prev) =>
      [...prev, created].sort(
        (a, b) => new Date(a.reminderTime).getTime() - new Date(b.reminderTime).getTime(),
      ),
    );
    return created;
  }, []);

  const editReminder = useCallback(async (id, payload) => {
    const updated = await updateReminder(id, payload);
    setReminders((prev) =>
      prev
        .map((r) => (r.id === updated.id ? updated : r))
        .sort(
          (a, b) => new Date(a.reminderTime).getTime() - new Date(b.reminderTime).getTime(),
        ),
    );
    return updated;
  }, []);

  const removeReminder = useCallback(async (id) => {
    await deleteReminder(id);
    setReminders((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const upcomingReminders = reminders.filter((r) => !r.completed);

  return (
    <ReminderContext.Provider
      value={{
        reminders,
        upcomingReminders,
        loading,
        permissionState,
        activeAlert,
        dismissAlert: () => setActiveAlert(null),
        requestNotificationPermission,
        refreshReminders,
        addReminder,
        editReminder,
        removeReminder,
      }}
    >
      {children}
    </ReminderContext.Provider>
  );
};

export const useReminders = () => {
  const ctx = useContext(ReminderContext);
  if (!ctx) {
    throw new Error('useReminders must be used inside ReminderProvider.');
  }
  return ctx;
};
