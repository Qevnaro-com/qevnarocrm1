import React, { useState, useEffect } from 'react';
import { useAttendance } from '../../context/AttendanceContext';

const formatDuration = (punchIn, format = 'hms') => {
  const start = new Date(punchIn).getTime();
  const diffMs = Math.max(0, Date.now() - start);
  const hrs = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((diffMs % (1000 * 60)) / 1000);

  if (format === 'hm') {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const LiveShiftDuration = ({ format = 'hms', className = '' }) => {
  const { todayRecord, hasPunchedIn, hasPunchedOut, isOnLeave } = useAttendance();

  const computeStaticOrLive = () => {
    if (isOnLeave) return 'On Leave Today';
    if (hasPunchedOut && todayRecord?.durationHours) {
      const totalMinutes = Math.floor(todayRecord.durationHours * 60);
      const hrs = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      if (format === 'hm') {
        return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
      }
      if (format === 'hms-short') {
        return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
      }
      return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m (Completed)`;
    }
    if (!hasPunchedIn || !todayRecord?.punchIn) {
      return format === 'hm' ? '00:00' : '00:00:00';
    }
    return formatDuration(todayRecord.punchIn, format === 'hm' ? 'hm' : 'hms');
  };

  const [display, setDisplay] = useState(computeStaticOrLive);

  useEffect(() => {
    setDisplay(computeStaticOrLive());
    if (!hasPunchedIn || hasPunchedOut || isOnLeave || !todayRecord?.punchIn) {
      return;
    }

    const tickMs = format === 'hm' ? 15000 : 1000;
    const interval = setInterval(() => {
      setDisplay(formatDuration(todayRecord.punchIn, format === 'hm' ? 'hm' : 'hms'));
    }, tickMs);

    return () => clearInterval(interval);
  }, [hasPunchedIn, hasPunchedOut, isOnLeave, todayRecord?.punchIn, todayRecord?.durationHours, format]);

  return <span className={className}>{display}</span>;
};

export default LiveShiftDuration;
