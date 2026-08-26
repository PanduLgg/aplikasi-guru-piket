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

export function formatShortDate(dateInput?: string | Date): string {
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
    day: 'numeric',
    month: 'short'
  });
}

/**
 * Formats a YYYY-MM-DD string to short day and date (e.g., "Sen, 18 Agu").
 */
export function formatDayShortDate(dateInput?: string | Date): string {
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
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
}

/**
 * Formats a YYYY-MM-DD string to day and date with year (e.g., "Senin, 18/08/2026").
 */
export function formatDaySlashDate(dateInput?: string | Date): string {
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

  const dayName = d.toLocaleDateString('id-ID', { weekday: 'short' });
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  return `${dayName}, ${day}/${month}/${year}`;
}

/**
 * Returns Indonesian uppercase day key (e.g., 'SENIN', 'SELASA') for any date string (YYYY-MM-DD) or Date object.
 */
export function getDayKeyFromDateString(dateInput?: string | Date): string {
  if (!dateInput) return getTodayDayKey();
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
 * Returns Indonesian uppercase day key (e.g., 'SENIN', 'SELASA') for local date.
 */
export function getTodayDayKey(dateInput?: Date): string {
  return getDayKeyFromDateString(dateInput || new Date());
}

/**
 * Returns YYYY-MM-DD date string for yesterday (or relative to a base date).
 */
export function getYesterdayDateString(baseDateStr?: string): string {
  let d: Date;
  if (baseDateStr) {
    const parts = baseDateStr.split('-').map(Number);
    if (parts.length === 3) {
      d = new Date(parts[0], parts[1] - 1, parts[2]);
    } else {
      d = new Date(baseDateStr);
    }
  } else {
    d = new Date();
  }
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns a list of past N dates for quick selection pills.
 */
export function getRecentDatesList(count = 7): { dateStr: string; label: string; isToday: boolean; isYesterday: boolean; dayName: string }[] {
  const list: { dateStr: string; label: string; isToday: boolean; isYesterday: boolean; dayName: string }[] = [];
  const todayStr = getTodayDateString();
  const yesterdayStr = getYesterdayDateString();

  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    const isToday = dateStr === todayStr;
    const isYesterday = dateStr === yesterdayStr;
    const dayName = d.toLocaleDateString('id-ID', { weekday: 'short' });
    const formattedShort = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

    let label = `${dayName}, ${formattedShort}`;
    if (isToday) label = `Hari Ini (${dayName}, ${formattedShort})`;
    if (isYesterday) label = `Kemarin (${dayName}, ${formattedShort})`;

    list.push({
      dateStr,
      label,
      isToday,
      isYesterday,
      dayName
    });
  }

  return list;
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
