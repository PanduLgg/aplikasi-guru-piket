import React from 'react';
import { DigitalClock } from './DigitalClock';
import { FutureSchedulePreview } from './FutureSchedulePreview';
import { 
  Users, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Calendar, 
  UserX, 
  FileText, 
  ArrowRight,
  ClipboardList,
  Sparkles,
  School,
  ChevronRight,
  ShieldCheck,
  Award
} from 'lucide-react';
import { Student, ClassModel, ClassAttendanceDoc, KBMPermit, AbsentTeacher, PiketScheduleDay } from '../types';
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
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  students,
  classes,
  attendance,
  permits,
  absentTeachers,
  piketSchedule,
  setActiveTab
}) => {
  const todayStr = useTodayDate();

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
      {/* Luxury Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white p-6 sm:p-8 shadow-xl border border-blue-800/60">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-xs font-extrabold tracking-wide uppercase shadow-2xs">
              <Award className="w-3.5 h-3.5 text-amber-400" /> Dashboard Guru Piket
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white leading-tight">
              SMK EKONOMIKA DEPOK
            </h1>
            <p className="text-xs sm:text-sm text-blue-200 leading-relaxed font-medium">
              Sistem Pengawasan Kehadiran Siswa, Jam Belajar KBM, & Dispensasi Terintegrasi Cloud Firestore real-time.
            </p>
          </div>

          <div className="shrink-0 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15 flex flex-col items-center justify-center text-center shadow-lg min-w-[160px]">
            <span className="text-xs uppercase tracking-wider text-blue-200 font-bold">Est. Kehadiran</span>
            <span className="text-3xl font-black text-amber-300 my-0.5">{attendanceRate}%</span>
            <div className="w-full bg-blue-950/60 rounded-full h-1.5 overflow-hidden border border-white/20 mt-1">
              <div className="bg-gradient-to-r from-amber-400 to-emerald-400 h-full rounded-full transition-all duration-500" style={{ width: `${attendanceRate}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Realtime Clock & School Bell Bar */}
      <DigitalClock piketSchedule={piketSchedule} />

      {/* Ringkasan Dashboard Stats - Unified Containers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Total Siswa & Est. Hadir */}
        <div className="lg:col-span-4 bg-white p-4 rounded-2xl border border-blue-100 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-black uppercase text-slate-800 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-700" /> Kehadiran Total Siswa
            </span>
            <span className="text-[11px] font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md">
              {classes.length} Kelas
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-100">
              <span className="text-[10px] font-extrabold uppercase text-slate-600 block mb-0.5">Total Siswa</span>
              <span className="text-2xl font-black text-blue-950">{totalStudentsCount}</span>
            </div>
            <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-100">
              <span className="text-[10px] font-extrabold uppercase text-emerald-800 block mb-0.5">Est. Hadir</span>
              <span className="text-2xl font-black text-emerald-700">{totalHadirEstimated}</span>
            </div>
          </div>
        </div>

        {/* Right: Kumpulan Kolom Sakit, Izin, Alfa, & Dispen/Izin KBM (1 Kontainer Utama) */}
        <div className="lg:col-span-8 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-black uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-500" /> Kumpulan Ketidakhadiran & Dispensasi Siswa Hari Ini
            </h3>
            <span className="text-[11px] font-black text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
              Total {totalSakit + totalIzin + totalAlfa + todayPermits.length} Catatan
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* Kolom Sakit */}
            <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200/80 hover:border-amber-300 transition-all text-center">
              <div className="flex items-center justify-center gap-1 text-amber-800 mb-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span className="text-[11px] font-extrabold uppercase">Sakit</span>
              </div>
              <div className="text-2xl font-black text-amber-950">{totalSakit}</div>
              <span className="text-[10px] text-amber-800/80 font-bold block mt-0.5">Siswa</span>
            </div>

            {/* Kolom Izin */}
            <div className="p-3 bg-sky-50/80 rounded-xl border border-sky-200/80 hover:border-sky-300 transition-all text-center">
              <div className="flex items-center justify-center gap-1 text-sky-800 mb-1">
                <FileText className="w-3.5 h-3.5" />
                <span className="text-[11px] font-extrabold uppercase">Izin</span>
              </div>
              <div className="text-2xl font-black text-sky-950">{totalIzin}</div>
              <span className="text-[10px] text-sky-800/80 font-bold block mt-0.5">Siswa</span>
            </div>

            {/* Kolom Alfa */}
            <div className="p-3 bg-rose-50/80 rounded-xl border border-rose-200/80 hover:border-rose-300 transition-all text-center">
              <div className="flex items-center justify-center gap-1 text-rose-800 mb-1">
                <UserX className="w-3.5 h-3.5" />
                <span className="text-[11px] font-extrabold uppercase">Alfa</span>
              </div>
              <div className="text-2xl font-black text-rose-950">{totalAlfa}</div>
              <span className="text-[10px] text-rose-800/80 font-bold block mt-0.5">Siswa</span>
            </div>

            {/* Kolom Siswa Dispen / Izin KBM */}
            <div className="p-3 bg-purple-50/80 rounded-xl border border-purple-200/80 hover:border-purple-300 transition-all text-center">
              <div className="flex items-center justify-center gap-1 text-purple-800 mb-1">
                <Clock className="w-3.5 h-3.5" />
                <span className="text-[11px] font-extrabold uppercase">Dispen / Izin KBM</span>
              </div>
              <div className="text-2xl font-black text-purple-950">{todayPermits.length}</div>
              <span className="text-[10px] text-purple-800/80 font-bold block mt-0.5">Siswa Aktif</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Unified Schedule KBM & Guru Piket */}
        <div className="lg:col-span-2 space-y-6">
          <FutureSchedulePreview piketSchedule={piketSchedule} />
        </div>

        {/* Right 1 Col: Quick Actions Hub & Real-time Feeds */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-blue-900 via-blue-950 to-indigo-950 text-white rounded-2xl p-5 shadow-md border border-blue-800/80">
            <h3 className="text-base font-extrabold mb-2 flex items-center gap-2 text-white">
              <ClipboardList className="w-5 h-5 text-amber-400" /> Pintasan Guru Piket
            </h3>
            <p className="text-xs text-blue-200 mb-4 leading-relaxed font-medium">
              Lakukan absensi kelas pagi hari ini atau input siswa izin KBM / dispen secara efisien.
            </p>

            <div className="space-y-2.5">
              <button
                onClick={() => setActiveTab('absensi')}
                className="w-full py-3 px-4 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 text-slate-950 font-black text-xs sm:text-sm rounded-xl transition-all flex items-center justify-between shadow-md active:scale-98"
              >
                <span>Input Absensi Pagi Kelas</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setActiveTab('izin_kbm')}
                className="w-full py-3 px-4 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm rounded-xl transition-all border border-white/20 flex items-center justify-between"
              >
                <span>Izin KBM / Dispen Siswa</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setActiveTab('rekap_harian')}
                className="w-full py-3 px-4 bg-blue-800/80 hover:bg-blue-800 text-blue-100 font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-between border border-blue-600/50"
              >
                <span>Lihat Rekap Harian Hari Ini</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Daftar Guru Tidak Hadir Hari Ini */}
          <div className="bg-white rounded-2xl border border-rose-100 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-rose-900 flex items-center gap-2">
                <UserX className="w-4 h-4 text-rose-600" /> Daftar Guru Tidak Hadir ({todayAbsentTeachers.length})
              </h4>
              <button
                onClick={() => setActiveTab('guru_absen')}
                className="text-[11px] font-bold text-blue-700 hover:text-blue-900 hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <span>Kelola Guru Absen</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {todayAbsentTeachers.length === 0 ? (
              <p className="text-xs text-slate-500 italic bg-slate-50 p-3 rounded-xl border border-slate-100">
                Tidak ada data guru yang tidak hadir hari ini. Semua guru hadir.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {todayAbsentTeachers.map((teacher) => (
                  <div key={teacher.id} className="p-3 bg-rose-50/60 rounded-xl border border-rose-100 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span className="text-slate-950 font-black">{teacher.teacherName}</span>
                      <span className="text-rose-800 bg-rose-100/90 font-extrabold px-2 py-0.5 rounded text-[10px] uppercase">
                        {teacher.reason}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>Mata Pelajaran: <strong className="text-slate-800">{teacher.subject}</strong></span>
                      {teacher.periodRange && (
                        <span className="text-slate-500 font-semibold bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[10px]">
                          Jam: {teacher.periodRange}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-600">
                      Kelas: <span className="font-bold text-slate-800">{teacher.className || '-'}</span>
                    </div>

                    {teacher.hasReplacementTask && (
                      <div className="mt-1 pt-1.5 border-t border-rose-200/60 text-[11px] text-indigo-900 font-medium">
                        <span className="font-bold text-indigo-950 flex items-center gap-1">
                          <FileText className="w-3 h-3 text-indigo-600 inline" /> Tugas Pengganti:
                        </span>
                        <p className="text-slate-700 mt-0.5 italic pl-4 bg-white/70 p-1.5 rounded border border-rose-100">
                          {teacher.taskDetail || 'Tugas telah diberikan ke kelas.'}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cloud Database Info Box */}
          <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-xs">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-900 mb-2">
              Informasi Sinkronisasi Database
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Semua data absensi, izin dispen, dan catatan guru tersimpan secara terpusat di <strong className="text-blue-900 font-bold">Cloud Firestore</strong> dan tersinkronisasi otomatis antar HP & Laptop guru piket.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
