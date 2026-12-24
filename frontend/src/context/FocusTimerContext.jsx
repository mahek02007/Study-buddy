import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { createStudySession, fetchStudySessions } from '../services/productivityService.js';

const FocusTimerContext = createContext(null);

const STORAGE_KEY = 'study_buddy_focus_timer_v1';

const loadSavedTimer = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const FocusTimerProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const saved = useRef(loadSavedTimer());

  const [mode, setMode] = useState(saved.current?.mode || 'FOCUS'); // 'FOCUS' | 'BREAK'
  const [studyMinutes, setStudyMinutes] = useState(saved.current?.studyMinutes || 25);
  const [breakMinutes, setBreakMinutes] = useState(saved.current?.breakMinutes || 5);
  const [subjectId, setSubjectId] = useState(saved.current?.subjectId || '');

  const [running, setRunning] = useState(Boolean(saved.current?.running));
  const [endTimestampMs, setEndTimestampMs] = useState(saved.current?.endTimestampMs || null);
  const [sessionStartMs, setSessionStartMs] = useState(saved.current?.sessionStartMs || null);
  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (saved.current?.running && saved.current?.endTimestampMs) {
      return Math.max(0, Math.ceil((saved.current.endTimestampMs - Date.now()) / 1000));
    }
    return saved.current?.secondsLeft ?? (saved.current?.studyMinutes || 25) * 60;
  });

  const [sessions, setSessions] = useState([]);
  const [savingSession, setSavingSession] = useState(false);
  const [lastCompletedNotice, setLastCompletedNotice] = useState('');
  const [sessionError, setSessionError] = useState('');

  const completionHandledRef = useRef(false);

  const refreshSessions = useCallback(async () => {
    if (!isAuthenticated) {
      setSessions([]);
      return;
    }
    try {
      const list = await fetchStudySessions();
      setSessions(list);
    } catch {
      // ignore initial fetch errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshSessions();
  }, [refreshSessions]);

  // Persist timer state so navigating or reloading keeps countdown accurate
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          mode,
          studyMinutes,
          breakMinutes,
          subjectId,
          running,
          endTimestampMs,
          sessionStartMs,
          secondsLeft,
        }),
      );
    } catch {
      // ignore storage errors
    }
  }, [mode, studyMinutes, breakMinutes, subjectId, running, endTimestampMs, sessionStartMs, secondsLeft]);

  const handleTimerComplete = useCallback(async () => {
    if (completionHandledRef.current) return;
    completionHandledRef.current = true;

    setRunning(false);
    setEndTimestampMs(null);
    setSecondsLeft(0);

    if (mode === 'FOCUS') {
      const completedDuration = Number(studyMinutes) || 25;
      const startTime = new Date(sessionStartMs || Date.now() - completedDuration * 60 * 1000);
      const endTime = new Date();

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('LearnSphere Focus Complete!', {
            body: `Great job! You completed a ${completedDuration}-minute study session.`,
          });
        } catch {
          // ignore notification error
        }
      }

      if (isAuthenticated && subjectId) {
        setSavingSession(true);
        setSessionError('');
        try {
          const savedSession = await createStudySession({
            subjectId,
            startTime: startTime.toISOString(),
            endTime: endTime.toISOString(),
            duration: completedDuration,
          });
          await refreshSessions();
          setLastCompletedNotice(
            `Saved ${savedSession.duration}-minute study session to your progress log!`,
          );
        } catch {
          setSessionError('Focus finished, but could not save the study session to PostgreSQL.');
        } finally {
          setSavingSession(false);
        }
      } else {
        setLastCompletedNotice(
          subjectId
            ? `Completed ${completedDuration}-minute focus session!`
            : `Completed ${completedDuration}-minute focus session (select a subject to save sessions to Analytics).`,
        );
      }
    } else {
      setLastCompletedNotice('Break finished! Ready for your next focus block.');
    }
  }, [mode, studyMinutes, sessionStartMs, isAuthenticated, subjectId, refreshSessions]);

  useEffect(() => {
    if (!running || !endTimestampMs) return undefined;

    completionHandledRef.current = false;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endTimestampMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        handleTimerComplete();
      }
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [running, endTimestampMs, handleTimerComplete]);

  const start = useCallback(() => {
    setLastCompletedNotice('');
    setSessionError('');
    completionHandledRef.current = false;
    const baseSeconds =
      secondsLeft > 0 ? secondsLeft : (mode === 'FOCUS' ? studyMinutes : breakMinutes) * 60;
    const now = Date.now();
    if (!sessionStartMs) setSessionStartMs(now);
    setSecondsLeft(baseSeconds);
    setEndTimestampMs(now + baseSeconds * 1000);
    setRunning(true);
  }, [secondsLeft, mode, studyMinutes, breakMinutes, sessionStartMs]);

  const pause = useCallback(() => {
    if (!running) return;
    const remaining = endTimestampMs
      ? Math.max(0, Math.ceil((endTimestampMs - Date.now()) / 1000))
      : secondsLeft;
    setRunning(false);
    setEndTimestampMs(null);
    setSecondsLeft(remaining);
  }, [running, endTimestampMs, secondsLeft]);

  const reset = useCallback(
    (overrideMinutes) => {
      setRunning(false);
      setEndTimestampMs(null);
      setSessionStartMs(null);
      completionHandledRef.current = false;
      const mins = overrideMinutes ?? (mode === 'FOCUS' ? studyMinutes : breakMinutes);
      setSecondsLeft(Math.max(1, Number(mins)) * 60);
    },
    [mode, studyMinutes, breakMinutes],
  );

  const switchMode = useCallback(
    (nextMode, customMins) => {
      setRunning(false);
      setEndTimestampMs(null);
      setSessionStartMs(null);
      setLastCompletedNotice('');
      completionHandledRef.current = false;
      setMode(nextMode);
      const mins = customMins ?? (nextMode === 'FOCUS' ? studyMinutes : breakMinutes);
      setSecondsLeft(Math.max(1, Number(mins)) * 60);
    },
    [studyMinutes, breakMinutes],
  );

  const updateDurations = useCallback(
    (nextStudy, nextBreak) => {
      const s = Math.max(1, Math.min(180, Number(nextStudy) || 25));
      const b = Math.max(1, Math.min(60, Number(nextBreak) || 5));
      setStudyMinutes(s);
      setBreakMinutes(b);
      if (!running) {
        setSessionStartMs(null);
        setSecondsLeft((mode === 'FOCUS' ? s : b) * 60);
      }
    },
    [running, mode],
  );

  const totalSeconds = Math.max(60, (mode === 'FOCUS' ? studyMinutes : breakMinutes) * 60);

  return (
    <FocusTimerContext.Provider
      value={{
        mode,
        studyMinutes,
        breakMinutes,
        subjectId,
        setSubjectId,
        running,
        secondsLeft,
        totalSeconds,
        sessions,
        savingSession,
        lastCompletedNotice,
        sessionError,
        clearNotice: () => setLastCompletedNotice(''),
        start,
        pause,
        reset,
        switchMode,
        updateDurations,
        refreshSessions,
      }}
    >
      {children}
    </FocusTimerContext.Provider>
  );
};

export const useFocusTimer = () => {
  const ctx = useContext(FocusTimerContext);
  if (!ctx) {
    throw new Error('useFocusTimer must be used inside FocusTimerProvider.');
  }
  return ctx;
};
