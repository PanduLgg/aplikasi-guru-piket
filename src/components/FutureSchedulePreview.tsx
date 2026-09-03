import React, { useState, useEffect, useRef } from 'react';
import { PIKET_SCHEDULE } from '../data/initialData';
import { PiketScheduleDay } from '../types';
import { useTodayDate, getTodayDayKey } from '../utils/date';

interface FutureSchedulePreviewProps {
  piketSchedule?: Record<string, PiketScheduleDay>;
}

export const FutureSchedulePreview: React.FC<FutureSchedulePreviewProps> = ({ piketSchedule }) => {
  const scheduleData = piketSchedule || PIKET_SCHEDULE;
  const todayStr = useTodayDate();

  // Determine today & default upcoming day
  const currentDayKey = getTodayDayKey();

  // Determine tomorrow's day
  const daysList = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
  const currentIndex = daysList.indexOf(currentDayKey);
  const nextIndex = currentIndex >= 0 && currentIndex < daysList.length - 1 ? currentIndex + 1 : 0;
  const tomorrowKey = daysList[nextIndex];

  const [selectedDay, setSelectedDay] = useState<string>(currentDayKey);

  // When day changes (e.g. midnight rollover), update selectedDay if it was set to currentDayKey
  const prevDayKeyRef = useRef(currentDayKey);
  useEffect(() => {
    if (prevDayKeyRef.current !== currentDayKey) {
      if (selectedDay === prevDayKeyRef.current) {
        setSelectedDay(currentDayKey);
      }
      prevDayKeyRef.current = currentDayKey;
    }
  }, [currentDayKey, selectedDay]);

  const activeSchedule = scheduleData[selectedDay];

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-black text-slate-900">
            Jadwal KBM & Petugas Guru Piket Harian
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pilih hari untuk melihat susunan jam bel KBM dan petugas piket yang bertugas.
          </p>
        </div>

        <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded">
          JADWAL MINGGUAN
        </span>
      </div>

      {/* Day Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {daysList.map((day) => {
          const isToday = day === currentDayKey;
          const isSelected = day === selectedDay;
          return (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>{day}</span>
              {isToday && (
                <span className="px-1.5 py-0.2 bg-amber-400 text-slate-950 rounded text-[9px] uppercase font-black">
                  Hari Ini
                </span>
              )}
              {day === tomorrowKey && !isToday && (
                <span className="px-1.5 py-0.2 bg-slate-700 text-slate-200 rounded text-[9px] uppercase font-bold">
                  Besok
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Info Card */}
      {activeSchedule && (
        <div className="space-y-4">
          {/* Guru Piket Banner */}
          <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 border border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Guru Piket Hari {activeSchedule.dayName} ({activeSchedule.teachers?.length || 0} Petugas):
              </span>
              <span className="text-xs font-mono text-slate-400">
                Total {activeSchedule.periods.length} Sesi KBM
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeSchedule.teachers.map((t, idx) => (
                <div
                  key={idx}
                  className="bg-slate-800 px-3 py-1 rounded-md text-xs font-bold text-slate-200 border border-slate-700"
                >
                  {t}
                </div>
              ))}
            </div>
          </div>

          {/* Periods Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-3 sm:px-4 py-2.5 whitespace-nowrap">Jam Ke</th>
                  <th className="px-3 sm:px-4 py-2.5 whitespace-nowrap">Waktu Pelaksanaan</th>
                  <th className="px-3 sm:px-4 py-2.5 whitespace-nowrap sm:whitespace-normal">Deskripsi Kegiatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {activeSchedule.periods.map((p, idx) => {
                  const isSpecial = p.periodNumber < 0;
                  return (
                    <tr
                      key={idx}
                      className={
                        isSpecial
                          ? 'bg-amber-50/60 text-amber-950 font-semibold'
                          : 'hover:bg-slate-50 text-slate-800'
                      }
                    >
                      <td className="px-3 sm:px-4 py-2.5 whitespace-nowrap">
                        {p.periodNumber === 0 ? (
                          <span className="px-2 py-0.5 bg-slate-200 text-slate-800 rounded font-semibold text-xs inline-block whitespace-nowrap">
                            Jam 0
                          </span>
                        ) : p.periodNumber > 0 ? (
                          <span className="font-semibold text-slate-900 whitespace-nowrap font-mono-num">
                            Ke-{p.periodNumber}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded font-bold text-[10px] uppercase inline-block whitespace-nowrap">
                            Kegiatan Khusus
                          </span>
                        )}
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 font-mono-num text-slate-900 font-semibold whitespace-nowrap">
                        {p.startTime && p.endTime ? `${p.startTime.replace(':', '.')} - ${p.endTime.replace(':', '.')}` : p.timeRange}
                      </td>
                      <td className="px-3 sm:px-4 py-2.5">
                        {p.activityName ? (
                          <span className="font-bold text-slate-900">
                            {p.activityName}
                          </span>
                        ) : (
                          <span className="text-slate-600">
                            Proses Belajar Mengajar (KBM)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

