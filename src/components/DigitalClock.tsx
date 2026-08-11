import React, { useState, useEffect, useRef } from 'react';
import { Clock, BellRing, CheckCircle, ShieldAlert, X } from 'lucide-react';
import { PiketScheduleDay } from '../types';
import { PIKET_SCHEDULE } from '../data/initialData';
import { getTodayDateString, getTodayDayKey } from '../utils/date';

interface DigitalClockProps {
  piketSchedule?: Record<string, PiketScheduleDay>;
}

export const DigitalClock: React.FC<DigitalClockProps> = ({ piketSchedule }) => {
  const [time, setTime] = useState<Date>(new Date());
  const [autoBellEnabled, setAutoBellEnabled] = useState<boolean>(() => {
    return localStorage.getItem('piket_auto_bell_enabled') !== 'false';
  });
  const [notificationPerm, setNotificationPerm] = useState<NotificationPermission>(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied';
  });
  
  // Alert popup state for visually alerting the piket teacher
  const [activeAlert, setActiveAlert] = useState<{
    id: string;
    title: string;
    message: string;
    periodName: string;
    timeStr: string;
    isUpcoming: boolean;
  } | null>(null);

  // Track last triggered bell alert key to prevent multi-triggering
  const lastTriggeredKeyRef = useRef<string>('');

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const timeString = time.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  const dateString = time.toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Calculate current KBM day & period
  const currentDayKey = getTodayDayKey(time);
  const scheduleData = piketSchedule || PIKET_SCHEDULE;
  const scheduleToday = scheduleData[currentDayKey];

  const currentSeconds = time.getHours() * 3600 + time.getMinutes() * 60 + time.getSeconds();

  let activePeriod = 'Luar Jam KBM';
  let nextBellTime = '-';
  let remainingSeconds = -1;
  let totalPeriodSeconds = 0;
  let progressPercent = 0;
  let countdownText = '';
  let isActiveSession = false;
  let currentPeriodObj: { periodNumber: number; timeRange: string; activityName?: string; startTime: string; endTime: string } | null = null;

  if (scheduleToday && scheduleToday.periods) {
    for (const p of scheduleToday.periods) {
      const [startH, startM] = p.startTime.split(':').map(Number);
      const [endH, endM] = p.endTime.split(':').map(Number);
      const startSec = startH * 3600 + startM * 60;
      const endSec = endH * 3600 + endM * 60;

      if (currentSeconds >= startSec && currentSeconds < endSec) {
        isActiveSession = true;
        currentPeriodObj = p;
        if (p.activityName) {
          activePeriod = p.activityName;
        } else {
          activePeriod = `Jam ke-${p.periodNumber} (${p.timeRange})`;
        }
        nextBellTime = p.endTime;
        remainingSeconds = endSec - currentSeconds;
        totalPeriodSeconds = endSec - startSec;
        progressPercent = Math.min(100, Math.max(0, Math.round(((currentSeconds - startSec) / totalPeriodSeconds) * 100)));
        
        const m = Math.floor(remainingSeconds / 60);
        const s = remainingSeconds % 60;
        countdownText = `Sisa Sesi: ${m}m ${s < 10 ? '0' : ''}${s}s lagi`;
        break;
      } else if (currentSeconds < startSec) {
        if (nextBellTime === '-') {
          nextBellTime = `Jam ke-${p.periodNumber === -1 || p.periodNumber === -2 ? 'Istirahat' : p.periodNumber} (${p.startTime})`;
          const untilSec = startSec - currentSeconds;
          const m = Math.floor(untilSec / 60);
          const s = untilSec % 60;
          countdownText = `Menuju Sesi: ${m}m ${s < 10 ? '0' : ''}${s}s`;
        }
      }
    }
  }

  // Check & trigger bell alerts automatically
  useEffect(() => {
    if (!autoBellEnabled || !isActiveSession || remainingSeconds < 0 || !currentPeriodObj) return;

    const dateStr = getTodayDateString();
    const periodId = currentPeriodObj.periodNumber;

    // Mobile Device Vibration
    const triggerVibration = () => {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([300, 100, 300, 100, 500]);
      }
    };

    // 1. Upcoming Bell Reminder (60 seconds before period change)
    if (remainingSeconds === 60) {
      const alertKey = `${dateStr}-P${periodId}-UPCOMING`;
      if (lastTriggeredKeyRef.current !== alertKey) {
        lastTriggeredKeyRef.current = alertKey;
        triggerVibration();

        // Native Notification
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('🔔 PENGINGAT BEL PIKET: 1 Menit Lagi Pergantian Jam!', {
            body: `Jam KBM (${activePeriod}) akan berakhir pada ${currentPeriodObj.endTime}. Bersiap bunyikan bel fisik sekolah!`,
            icon: '/favicon.ico'
          });
        }

        // In-App Alert Popup
        setActiveAlert({
          id: alertKey,
          title: '⚠️ 1 MENIT LAGI PERGANTIAN JAM KBM',
          message: `Sesi ${activePeriod} akan segera berakhir pada pukul ${currentPeriodObj.endTime}. Harap bersiap membunyikan bel fisik sekolah.`,
          periodName: activePeriod,
          timeStr: currentPeriodObj.endTime,
          isUpcoming: true
        });
      }
    }

    // 2. Exact Bell Time (0-1 seconds remaining)
    if (remainingSeconds <= 1 && remainingSeconds >= 0) {
      const alertKey = `${dateStr}-P${periodId}-EXACT`;
      if (lastTriggeredKeyRef.current !== alertKey) {
        lastTriggeredKeyRef.current = alertKey;
        triggerVibration();

        // Native Notification
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('🔔 WAKTUNYA MEMBUNYIKAN BEL SEKOLAH!', {
            body: `Jam KBM (${activePeriod}) telah usai (${currentPeriodObj.endTime}). Tekan bel fisik sekolah sekarang!`,
            icon: '/favicon.ico'
          });
        }

        // In-App Alert Popup
        setActiveAlert({
          id: alertKey,
          title: '🔔 WAKTUNYA MEMBUNYIKAN BEL SEKOLAH!',
          message: `Jam KBM (${activePeriod}) telah berganti pada pukul ${currentPeriodObj.endTime}. Segera bunyikan bel fisik sekolah!`,
          periodName: activePeriod,
          timeStr: currentPeriodObj.endTime,
          isUpcoming: false
        });
      }
    }
  }, [remainingSeconds, autoBellEnabled, isActiveSession, currentPeriodObj, activePeriod, time]);

  // Request browser notification permission
  const requestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      setNotificationPerm(perm);
      if (perm === 'granted') {
        new Notification('✅ Notifikasi Bel Piket Aktif!', {
          body: 'Anda akan menerima pengingat dan notifikasi saat pergantian jam KBM.',
          icon: '/favicon.ico'
        });
      }
    }
  };

  const toggleAutoBell = () => {
    const nextVal = !autoBellEnabled;
    setAutoBellEnabled(nextVal);
    localStorage.setItem('piket_auto_bell_enabled', String(nextVal));
  };

  return (
    <>
      {/* Floating Modal Alert for School Bell Reminder */}
      {activeAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-amber-300 relative space-y-4 overflow-hidden">
            {/* Top Accent Bar */}
            <div className={`absolute top-0 inset-x-0 h-2 ${activeAlert.isUpcoming ? 'bg-amber-400' : 'bg-emerald-500 animate-pulse'}`} />

            <button
              onClick={() => setActiveAlert(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start gap-3.5 pt-2">
              <div className={`p-3 rounded-2xl ${activeAlert.isUpcoming ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800 animate-bounce'}`}>
                <BellRing className="w-7 h-7" />
              </div>
              <div className="space-y-1 pr-6">
                <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${activeAlert.isUpcoming ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                  {activeAlert.isUpcoming ? 'Pengingat Waktu Bel' : 'Saatnya Bel Sekolah'}
                </span>
                <h3 className="text-lg font-black text-slate-900 leading-tight">
                  {activeAlert.title}
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              {activeAlert.message}
            </p>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setActiveAlert(null)}
                className="w-full py-3 px-5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-2xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span>Mengerti / Sudah Dibunyikan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Clock Card Bar */}
      <div className="bg-gradient-to-br from-blue-900 via-blue-950 to-indigo-950 text-white rounded-2xl p-4 sm:p-5 shadow-lg border border-blue-800/60 overflow-hidden max-w-full space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: Clock */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="p-2.5 bg-blue-500/20 rounded-xl border border-blue-400/30 text-amber-400 shrink-0">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black tracking-wider font-mono text-amber-300 drop-shadow">
                {timeString} <span className="text-xs font-sans text-blue-200 font-normal">WIB</span>
              </div>
              <div className="text-xs text-blue-200 font-medium capitalize">
                {dateString}
              </div>
            </div>
          </div>

          {/* Center: Current KBM Status & Running Countdown Timer */}
          <div className="bg-white/10 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-white/15 flex flex-col justify-between gap-1.5 shadow-xs flex-1 min-w-0 max-w-full">
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-blue-300 font-bold">
                  Sesi KBM Berlangsung
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                  {activePeriod}
                </div>
              </div>

              {countdownText && (
                <div className="px-2 py-0.5 bg-amber-400/20 text-amber-300 border border-amber-400/40 rounded-lg text-[11px] font-mono font-extrabold shrink-0">
                  {countdownText}
                </div>
              )}
            </div>

            {/* Progress Bar for Active Session */}
            {isActiveSession && (
              <div className="w-full bg-blue-950/60 rounded-full h-1.5 overflow-hidden border border-white/20 mt-0.5">
                <div
                  className="bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 h-full rounded-full transition-all duration-1000"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            )}

            {nextBellTime !== '-' && (
              <div className="text-[11px] text-blue-200 font-medium flex items-center justify-between border-t border-white/10 pt-1 mt-0.5 min-w-0">
                <span className="shrink-0">Pergantian Jam:</span>
                <span className="font-extrabold text-amber-300 truncate ml-2">{nextBellTime}</span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar: Auto Bell Switch & Device Notification Status */}
        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={toggleAutoBell}
              className={`flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer border ${
                autoBellEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <BellRing className={`w-3.5 h-3.5 ${autoBellEnabled ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span>Pengingat Bel Fisik: <strong>{autoBellEnabled ? 'AKTIF (Notifikasi & Pop-up)' : 'NONAKTIF'}</strong></span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {notificationPerm !== 'granted' ? (
              <button
                onClick={requestNotificationPermission}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-400/20 text-amber-300 hover:bg-amber-400/30 border border-amber-400/40 rounded-full text-[11px] font-extrabold transition-all cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                <span>Aktifkan Notifikasi Perangkat (PC/Mobile)</span>
              </button>
            ) : (
              <span className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Notifikasi Perangkat Siap
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  );
};


