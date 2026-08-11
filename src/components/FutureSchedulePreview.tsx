import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Clock, ShieldCheck, Sparkles, ChevronRight, Info } from 'lucide-react';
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
    <div className="bg-white rounded-3xl border border-blue-100 p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-100 pb-3">
        <div>
          <h2 className="text-base sm:text-lg font-black text-blue-950">
            Jadwal KBM & Petugas Guru Piket Harian
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pilih hari untuk melihat susunan jam bel KBM dan petugas piket.
          </p>
        </div>

        <span className="px-3 py-1 bg-amber-100 text-amber-900 border border-amber-200 text-xs font-extrabold rounded-full self-start sm:self-auto">
          Jadwal Harian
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
              className={`px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isSelected
                  ? 'bg-blue-950 text-white shadow-md ring-2 ring-blue-600/50'
                  : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-900'
              }`}
            >
              <span>{day}</span>
              {isToday && (
                <span className="px-1.5 py-0.5 bg-amber-400 text-slate-950 rounded text-[9px] uppercase font-black">
                  Hari Ini
                </span>
              )}
              {day === tomorrowKey && !isToday && (
                <span className="px-1.5 py-0.5 bg-emerald-500 text-white rounded text-[9px] uppercase font-extrabold">
                  Soon
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Info Card */}
      {activeSchedule && (
        <div className="space-y-4">
          {/* Guru Piket & Morning Routine Banner */}
          <div className="bg-gradient-to-r from-blue-900 via-blue-950 to-indigo-950 text-white rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <span className="text-sm font-extrabold uppercase tracking-wide text-amber-300">
                  Guru Piket Bertugas Hari {activeSchedule.dayName} ({activeSchedule.teachers?.length || 0} Orang):
                </span>
              </div>
              <span className="text-xs font-mono text-blue-200">
                Total {activeSchedule.periods.length} Sesi KBM
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeSchedule.teachers.map((t, idx) => (
                <div
                  key={idx}
                  className="bg-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-xl text-xs font-extrabold text-white border border-white/20 flex items-center gap-1.5 shadow-2xs"
                >
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>{t}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Periods Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-800 uppercase text-[11px] font-extrabold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-3 sm:px-4 py-3 whitespace-nowrap">Jam Ke-</th>
                  <th className="px-3 sm:px-4 py-3 whitespace-nowrap">Waktu Pelaksanaan</th>
                  <th className="px-3 sm:px-4 py-3 whitespace-nowrap sm:whitespace-normal">Deskripsi kegiatan</th>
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
                          ? 'bg-amber-50/80 text-amber-950 font-bold'
                          : 'hover:bg-blue-50/50 text-slate-800'
                      }
                    >
                      <td className="px-3 sm:px-4 py-2.5 whitespace-nowrap">
                        {p.periodNumber === 0 ? (
                          <span className="px-2.5 py-0.5 bg-blue-100 text-blue-900 rounded-md font-extrabold text-xs inline-block whitespace-nowrap">
                            Jam 0
                          </span>
                        ) : p.periodNumber > 0 ? (
                          <span className="font-extrabold text-blue-950 whitespace-nowrap">
                            Jam Ke-{p.periodNumber}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-amber-200 text-amber-900 rounded-md font-bold text-[11px] inline-block whitespace-nowrap">
                            Kegiatan Khusus
                          </span>
                        )}
                      </td>
                      <td className="px-3 sm:px-4 py-2.5 font-mono text-blue-900 font-extrabold whitespace-nowrap">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>{p.startTime && p.endTime ? `${p.startTime.replace(':', '.')} - ${p.endTime.replace(':', '.')}` : p.timeRange}</span>
                        </div>
                      </td>
                      <td className="px-3 sm:px-4 py-2.5">
                        {p.activityName ? (
                          <span className="font-extrabold text-slate-900">
                            {p.activityName}
                          </span>
                        ) : (
                          <span className="text-slate-600">
                            Proses Kegiatan Belajar Mengajar (KBM)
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
