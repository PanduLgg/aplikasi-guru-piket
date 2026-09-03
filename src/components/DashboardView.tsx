import React from 'react';
import { DigitalClock } from './DigitalClock';
import { FutureSchedulePreview } from './FutureSchedulePreview';
import { Student, ClassModel, ClassAttendanceDoc, KBMPermit, AbsentTeacher, PiketScheduleDay, SchoolProfile } from '../types';
import { PIKET_SCHEDULE } from '../data/initialData';
import { TabType } from './Navbar';
import { useTodayDate, getTodayDayKey } from '../utils/date';

interface DashboardViewProps {
  students: Student[];
  classes: ClassModel[];
  attendance: ClassAttendanceDoc[];
  permits: KBMPermit[];
  absentTeachers: AbsentTeacher[];
  piketSchedule?: Record<string, PiketScheduleDay>;
  setActiveTab: (tab: TabType) => void;
  schoolProfile?: SchoolProfile;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  students,
  classes,
  attendance,
  permits,
  absentTeachers,
  piketSchedule,
  setActiveTab,
  schoolProfile
}) => {
  const todayStr = useTodayDate();
  const schoolName = schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK';

  // Calculate today's stats
  const totalStudentsCount = students.length;

  // Absences today
  const todayAttendanceDocs = attendance.filter((a) => a.date === todayStr);
  
  let totalSakit = 0;
  let totalIzin = 0;
  let totalAlfa = 0;

  todayAttendanceDocs.forEach((doc) => {
    doc.records.forEach((r) => {
      if (r.status === 'sakit') totalSakit++;
      if (r.status === 'izin') totalIzin++;
      if (r.status === 'alfa') totalAlfa++;
    });
  });

  const totalNotPresent = totalSakit + totalIzin + totalAlfa;
  const totalHadirEstimated = Math.max(0, totalStudentsCount - totalNotPresent);
  const attendanceRate = totalStudentsCount > 0 ? Math.round((totalHadirEstimated / totalStudentsCount) * 1000) / 10 : 100;

  // Active Dispen / Izin KBM today
  const todayPermits = permits.filter((p) => p.date === todayStr && p.status === 'aktif');

  // Absent teachers today
  const todayAbsentTeachers = absentTeachers.filter((t) => t.date === todayStr);

  // Day Name for Piket Schedule
  const currentDayKey = getTodayDayKey();
  const scheduleData = piketSchedule || PIKET_SCHEDULE;
  const scheduleToday = scheduleData[currentDayKey];

  return (
    <div className="space-y-6">
      {/* Header Banner - Executive Education Atmosphere */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-7 border border-slate-800 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <span className="text-[11px] font-mono-num font-bold uppercase tracking-wider text-amber-400">
              {schoolName} • SISTEM GURU PIKET
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Ringkasan KBM & Presensi Harian
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed">
              Monitoring kehadiran siswa, pergantian jam belajar, dan perizinan dispen terintegrasi sinkronisasi Cloud Firestore realtime.
            </p>
          </div>

          <div className="shrink-0 bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col items-center justify-center text-center min-w-[170px]">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Est. Kehadiran Siswa</span>
            <span className="text-3xl font-bold font-mono-num text-amber-400 my-0.5">{attendanceRate}%</span>
            <span className="text-[11px] text-slate-300 font-mono-num">
              {totalHadirEstimated} / {totalStudentsCount} Siswa
            </span>
          </div>
        </div>
      </div>

      {/* Realtime Clock & School Bell Bar */}
      <DigitalClock piketSchedule={piketSchedule} />

      {/* Stats Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Total Siswa & Est. Hadir */}
        <div className="lg:col-span-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Kehadiran Siswa
            </span>
            <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
              {classes.length} Rombel
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Total Siswa</span>
              <span className="text-2xl font-bold font-mono-num text-slate-900">{totalStudentsCount}</span>
            </div>
            <div className="p-3.5 bg-emerald-50 rounded-lg border border-emerald-200">
              <span className="text-[11px] font-semibold text-emerald-800 block mb-0.5">Est. Hadir</span>
              <span className="text-2xl font-bold font-mono-num text-emerald-700">{totalHadirEstimated}</span>
            </div>
          </div>
        </div>

        {/* Right: Sakit, Izin, Alfa, Dispen */}
        <div className="lg:col-span-8 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Ketidakhadiran & Perizinan Hari Ini
            </span>
            <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded">
              {totalSakit + totalIzin + totalAlfa + todayPermits.length} Catatan
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Sakit */}
            <div className="p-3.5 bg-amber-50 rounded-lg border border-amber-200 text-center">
              <span className="text-[11px] font-bold text-amber-900 block mb-1">
                Sakit (S)
              </span>
              <div className="text-2xl font-bold font-mono-num text-amber-950">{totalSakit}</div>
              <span className="text-[11px] text-amber-800 font-medium block mt-0.5">Siswa</span>
            </div>

            {/* Izin */}
            <div className="p-3.5 bg-sky-50 rounded-lg border border-sky-200 text-center">
              <span className="text-[11px] font-bold text-sky-900 block mb-1">
                Izin (I)
              </span>
              <div className="text-2xl font-bold font-mono-num text-sky-950">{totalIzin}</div>
              <span className="text-[11px] text-sky-800 font-medium block mt-0.5">Siswa</span>
            </div>

            {/* Alfa */}
            <div className="p-3.5 bg-rose-50 rounded-lg border border-rose-200 text-center">
              <span className="text-[11px] font-bold text-rose-900 block mb-1">
                Alfa (A)
              </span>
              <div className="text-2xl font-bold font-mono-num text-rose-950">{totalAlfa}</div>
              <span className="text-[11px] text-rose-800 font-medium block mt-0.5">Siswa</span>
            </div>

            {/* Dispen */}
            <div className="p-3.5 bg-slate-100 rounded-lg border border-slate-300 text-center">
              <span className="text-[11px] font-bold text-slate-900 block mb-1">
                Dispensasi / Dispen
              </span>
              <div className="text-2xl font-bold font-mono-num text-slate-900">{todayPermits.length}</div>
              <span className="text-[11px] text-slate-600 font-medium block mt-0.5">Siswa Aktif</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Schedule KBM & Guru Piket */}
        <div className="lg:col-span-2 space-y-6">
          <FutureSchedulePreview piketSchedule={piketSchedule} />
        </div>

        {/* Right 1 Col: Quick Actions Hub & Real-time Feeds */}
        <div className="space-y-6">
          {/* Quick Actions Card */}
          <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-wider text-amber-400 mb-1">
              Pintasan Guru Piket
            </h3>
            <p className="text-xs text-slate-300 mb-4 leading-relaxed font-medium">
              Lakukan pencatatan absensi kelas atau terbitkan surat izin dispensasi KBM.
            </p>

            <div className="space-y-2">
              <button
                onClick={() => setActiveTab('pelanggaran')}
                className="w-full py-2.5 px-3.5 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs rounded-lg transition-all flex items-center justify-between cursor-pointer shadow-xs"
              >
                <span>Catat Pelanggaran & Poin Siswa</span>
                <span className="font-mono text-xs">→</span>
              </button>

              <button
                onClick={() => setActiveTab('absensi')}
                className="w-full py-2.5 px-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-lg transition-all flex items-center justify-between cursor-pointer"
              >
                <span>Input Absensi Pagi Kelas</span>
                <span className="font-mono text-xs">→</span>
              </button>

              <button
                onClick={() => setActiveTab('izin_kbm')}
                className="w-full py-2.5 px-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-lg transition-all border border-slate-700 flex items-center justify-between cursor-pointer"
              >
                <span>Surat Izin KBM / Dispen</span>
                <span className="font-mono text-xs">→</span>
              </button>

              <button
                onClick={() => setActiveTab('guru_absen')}
                className="w-full py-2.5 px-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-lg transition-all border border-slate-700 flex items-center justify-between cursor-pointer"
              >
                <span>Data Guru Tidak Hadir</span>
                <span className="font-mono text-xs">→</span>
              </button>

              <button
                onClick={() => setActiveTab('rekap_harian')}
                className="w-full py-2.5 px-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-lg transition-all border border-slate-700 flex items-center justify-between cursor-pointer"
              >
                <span>Lihat Rekap Harian Piket</span>
                <span className="font-mono text-xs">→</span>
              </button>
            </div>
          </div>

          {/* Daftar Guru Tidak Hadir Hari Ini */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Guru Tidak Hadir ({todayAbsentTeachers.length})
              </h4>
              <button
                onClick={() => setActiveTab('guru_absen')}
                className="text-[11px] font-bold text-blue-900 hover:underline cursor-pointer"
              >
                Kelola →
              </button>
            </div>

            {todayAbsentTeachers.length === 0 ? (
              <p className="text-xs text-slate-500 italic bg-slate-50 p-3 rounded-lg border border-slate-100">
                Tidak ada data guru tidak hadir hari ini.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {todayAbsentTeachers.map((teacher) => (
                  <div key={teacher.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-950 font-black">{teacher.teacherName}</span>
                      <span className="text-rose-800 bg-rose-100 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
                        {teacher.reason}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>Mapel: <strong className="text-slate-800">{teacher.subject}</strong></span>
                      {teacher.periodRange && (
                        <span className="text-slate-600 font-semibold bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[10px]">
                          {teacher.periodRange}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-600">
                      Kelas: <span className="font-bold text-slate-800">{teacher.className || '-'}</span>
                    </div>

                    {teacher.hasReplacementTask && (
                      <div className="mt-1 pt-1.5 border-t border-slate-200 text-[11px] text-slate-700">
                        <span className="font-bold text-slate-900">Tugas:</span>
                        <p className="text-slate-600 mt-0.5 italic bg-white p-1.5 rounded border border-slate-200">
                          {teacher.taskDetail || 'Tugas telah diberikan ke kelas.'}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sync Status Banner */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 mb-1">
              Sinkronisasi Realtime Terhubung
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Seluruh data absensi siswa, izin KBM, dan absensi guru tersinkronisasi otomatis secara realtime ke seluruh perangkat guru piket melalui Firebase Firestore.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

