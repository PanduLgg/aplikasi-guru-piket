import { useState, useEffect } from 'react';

/**
 * Returns local YYYY-MM-DD date string using browser local timezone.
 * Avoids UTC offset shift caused by `new Date().toISOString()`.
 */
export function getTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a YYYY-MM-DD string to Indonesian date display (e.g., "Selasa, 11 Agustus 2026").
 */
export function formatIndonesianDate(dateInput?: string | Date): string {
  if (!dateInput) return '';
  let d: Date;
  if (typeof dateInput === 'string') {
    const parts = dateInput.split('-').map(Number);
    if (parts.length === 3) {
      d = new Date(parts[0], parts[1] - 1, parts[2]);
    } else {
      d = new Date(dateInput);
    }
  } else {
    d = dateInput;
  }

  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

/**
 * Returns Indonesian uppercase day key (e.g., 'SENIN', 'SELASA') for local date.
 */
export function getTodayDayKey(dateInput?: Date): string {
  const d = dateInput || new Date();
  const dayNameRaw = d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
  const dayNameMap: Record<string, string> = {
    MONDAY: 'SENIN',
    TUESDAY: 'SELASA',
    WEDNESDAY: 'RABU',
    THURSDAY: 'KAMIS',
    FRIDAY: 'JUMAT',
    SATURDAY: 'SABTU',
    SUNDAY: 'MINGGU'
  };
  return dayNameMap[dayNameRaw] || 'SENIN';
}

/**
 * Custom React hook that reactively returns current local YYYY-MM-DD string.
 * Automatically updates if midnight passes or when window regains focus.
 */
export function useTodayDate(): string {
  const [todayStr, setTodayStr] = useState(getTodayDateString());

  useEffect(() => {
    const update = () => {
      const nowStr = getTodayDateString();
      setTodayStr((prev) => (prev !== nowStr ? nowStr : prev));
    };

    // Check every 3 seconds for date rollover
    const interval = setInterval(update, 3000);

    // Check when window regains focus or becomes visible
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('pageshow', update);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('pageshow', update);
    };
  }, []);

  return todayStr;
}
