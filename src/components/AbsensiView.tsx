import React, { useState, useEffect } from 'react';
import { 
  ClipboardCheck, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  UserX, 
  Save, 
  Search, 
  Check, 
  RotateCcw, 
  School, 
  ChevronDown, 
  UserCheck, 
  PlusCircle, 
  Trash2, 
  BookOpen, 
  Calendar, 
  Clock, 
  Sparkles, 
  ShieldCheck, 
  CheckSquare, 
  History, 
  CalendarDays,
  Lock,
  ShieldAlert
} from 'lucide-react';
import { Student, ClassModel, Teacher, ClassAttendanceDoc, StudentAbsenceRecord, AbsentTeacher, UserAccount, PiketScheduleDay } from '../types';
import { saveClassAttendance, addAbsentTeacher, deleteAbsentTeacher } from '../lib/firebase';
import { PIKET_SCHEDULE } from '../data/initialData';
import { 
  useTodayDate, 
  getTodayDateString,
  getYesterdayDateString, 
  getDayKeyFromDateString, 
  formatIndonesianDate,
  getRecentDatesList
} from '../utils/date';

interface AbsensiViewProps {
  students: Student[];
  classes: ClassModel[];
  teachers: Teacher[];
  attendance: ClassAttendanceDoc[];
  absentTeachers: AbsentTeacher[];
  initialSelectedClassId?: string;
  initialSelectedDate?: string;
  currentUser?: UserAccount | null;
  piketSchedule?: Record<string, PiketScheduleDay>;
}

export const AbsensiView: React.FC<AbsensiViewProps> = ({
  students,
  classes,
  teachers,
  attendance,
  absentTeachers,
  initialSelectedClassId,
  initialSelectedDate,
  currentUser,
  piketSchedule
}) => {
  const [activeTab, setActiveTab] = useState<'siswa' | 'guru'>('siswa');

  const isSuperadmin = currentUser?.role === 'superadmin';

  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialSelectedClassId || (classes[0]?.id || '')
  );

  const todayStr = useTodayDate();
  const [selectedDate, setSelectedDate] = useState<string>(
    isSuperadmin ? (initialSelectedDate || todayStr) : todayStr
  );

  // When initialSelectedDate or initialSelectedClassId prop changes from parent, sync state
  useEffect(() => {
    if (isSuperadmin && initialSelectedDate) {
      setSelectedDate(initialSelectedDate);
    } else if (!isSuperadmin) {
      setSelectedDate(todayStr);
    }
  }, [initialSelectedDate, isSuperadmin, todayStr]);

  useEffect(() => {
    if (initialSelectedClassId) {
      setSelectedClassId(initialSelectedClassId);
    }
  }, [initialSelectedClassId]);

  const scheduleData = piketSchedule || PIKET_SCHEDULE;

  // Determine piket teachers for the chosen date based on day-of-week
  const currentDayKey = getDayKeyFromDateString(selectedDate);
  const scheduleOnDate = scheduleData[currentDayKey];
  const defaultPiketTeachersForDate = scheduleOnDate && scheduleOnDate.teachers.length > 0 
    ? scheduleOnDate.teachers.join(', ') 
    : (currentUser ? currentUser.name : 'Guru Piket SMK EKONOMIKA');

  const [piketTeacherName, setPiketTeacherName] = useState(defaultPiketTeachersForDate);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Local state for students who are marked absent (Sakit / Izin / Alfa)
  const [nonPresentState, setNonPresentState] = useState<Record<string, { status: 'sakit' | 'izin' | 'alfa'; note: string }>>({});

  // Form State for Guru Tidak Hadir
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [teacherNameInput, setTeacherNameInput] = useState<string>('');
  const [subjectInput, setSubjectInput] = useState<string>('');
  const [targetClassInput, setTargetClassInput] = useState<string>('');
  const [reasonInput, setReasonInput] = useState<'Sakit' | 'Izin' | 'Tugas Luar / Dinas' | 'Tanpa Keterangan'>('Sakit');
  const [periodRangeInput, setPeriodRangeInput] = useState<string>('Jam Ke-1 s/d Jam Ke-3');
  const [hasSubTask, setHasSubTask] = useState<boolean>(true);
  const [taskDetailInput, setTaskDetailInput] = useState<string>('');
  const [savingTeacher, setSavingTeacher] = useState<boolean>(false);
  const [teacherSaveSuccess, setTeacherSaveSuccess] = useState<boolean>(false);

  // Sync state when class, attendance, or selectedDate changes
  useEffect(() => {
    if (!selectedClassId) return;

    const existingDoc = attendance.find(
      (a) => a.date === selectedDate && a.classId === selectedClassId
    );

    if (existingDoc) {
      const stateMap: Record<string, { status: 'sakit' | 'izin' | 'alfa'; note: string }> = {};
      existingDoc.records.forEach((r) => {
        stateMap[r.studentId] = {
          status: r.status,
          note: r.note || ''
        };
      });
      setNonPresentState(stateMap);
      if (existingDoc.piketTeacher) {
        setPiketTeacherName(existingDoc.piketTeacher);
      }
    } else {
      setNonPresentState({});
      setPiketTeacherName(defaultPiketTeachersForDate);
    }
    setSaveSuccess(false);
  }, [selectedClassId, attendance, selectedDate, defaultPiketTeachersForDate]);

  // Handle teacher selection change in Absent Teacher Form
  const handleTeacherSelectChange = (teacherId: string) => {
    setSelectedTeacherId(teacherId);
    const found = teachers.find((t) => t.id === teacherId);
    if (found) {
      setTeacherNameInput(found.name);
      setSubjectInput(found.subject);
    } else {
      setTeacherNameInput('');
      setSubjectInput('');
    }
  };

  const handleResetPiketTeacherName = () => {
    setPiketTeacherName(defaultPiketTeachersForDate);
  };

  const currentClass = classes.find((c) => c.id === selectedClassId);
  const currentClassStudents = students.filter((s) => s.classId === selectedClassId);

  const filteredStudents = currentClassStudents.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.nis.includes(searchTerm)
  );

  const handleSetStatus = (studentId: string, status: 'hadir' | 'sakit' | 'izin' | 'alfa') => {
    setNonPresentState((prev) => {
      const copy = { ...prev };
      if (status === 'hadir') {
        delete copy[studentId]; // Removal means Hadir (Auto Hadir)
      } else {
        copy[studentId] = {
          status,
          note: copy[studentId]?.note || ''
        };
      }
      return copy;
    });
    setSaveSuccess(false);
  };

  const handleNoteChange = (studentId: string, note: string) => {
    setNonPresentState((prev) => {
      if (!prev[studentId]) return prev;
      return {
        ...prev,
        [studentId]: {
          ...prev[studentId],
          note
        }
      };
    });
    setSaveSuccess(false);
  };

  const handleResetAllToHadir = () => {
    if (confirm('Reset semua siswa ke status HADIR?')) {
      setNonPresentState({});
      setSaveSuccess(false);
    }
  };

  const handleSaveAttendance = async () => {
    if (!currentClass) return;

    if (selectedDate !== todayStr && !isSuperadmin) {
      alert('Akses Ditolak: Fitur input absensi susulan untuk tanggal lampau hanya dapat dilakukan oleh akun Superadmin.');
      setSelectedDate(todayStr);
      return;
    }

    setSaving(true);
    try {
      const records: StudentAbsenceRecord[] = [];
      Object.entries(nonPresentState).forEach(([studentId, valData]) => {
        const val = valData as { status: 'sakit' | 'izin' | 'alfa'; note: string };
        const s = students.find((st) => st.id === studentId);
        records.push({
          studentId,
          studentName: s ? s.name : 'Siswa',
          status: val.status,
          note: val.note
        });
      });

      await saveClassAttendance({
        date: selectedDate,
        classId: currentClass.id,
        className: currentClass.name,
        records,
        piketTeacher: piketTeacherName,
        updatedAt: new Date().toISOString()
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      console.error('Error saving attendance:', err);
      alert('Gagal menyimpan absensi ke database');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAbsentTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherNameInput.trim()) {
      alert('Silakan pilih atau masukkan nama guru');
      return;
    }

    if (selectedDate !== todayStr && !isSuperadmin) {
      alert('Akses Ditolak: Pencatatan guru tidak hadir untuk tanggal lampau hanya dapat dilakukan oleh akun Superadmin.');
      setSelectedDate(todayStr);
      return;
    }

    setSavingTeacher(true);
    try {
      await addAbsentTeacher({
        date: selectedDate,
        teacherName: teacherNameInput,
        subject: subjectInput || 'Mata Pelajaran',
        className: targetClassInput || 'Semua Kelas Target',
        reason: reasonInput,
        hasReplacementTask: hasSubTask,
        taskDetail: hasSubTask ? (taskDetailInput || 'Tugas mandiri terlampir') : 'Tidak ada tugas pengganti',
        periodRange: periodRangeInput
      });

      setTeacherSaveSuccess(true);
      setTimeout(() => setTeacherSaveSuccess(false), 4000);

      // Reset form
      setSelectedTeacherId('');
      setTeacherNameInput('');
      setSubjectInput('');
      setTargetClassInput('');
      setTaskDetailInput('');
    } catch (err) {
      console.error('Error adding absent teacher:', err);
      alert('Gagal menyimpan catatan guru tidak hadir');
    } finally {
      setSavingTeacher(false);
    }
  };

  const handleDeleteAbsentTeacherClick = async (id: string, name: string) => {
    if (confirm(`Hapus catatan guru tidak hadir untuk "${name}"?`)) {
      try {
        await deleteAbsentTeacher(id);
      } catch (err) {
        console.error('Error deleting absent teacher record:', err);
      }
    }
  };

  // Counts
  const totalCount = currentClassStudents.length;
  const nonPresentCount = Object.keys(nonPresentState).length;
  const hadirCount = Math.max(0, totalCount - nonPresentCount);

  const selectedDateAbsentTeachersList = absentTeachers.filter((t) => t.date === selectedDate);
  const isPastDate = selectedDate < todayStr;
  const isFutureDate = selectedDate > todayStr;
  const isToday = selectedDate === todayStr;
  const yesterdayStr = getYesterdayDateString(todayStr);

  const recentDates = getRecentDatesList(6);

  return (
    <div className="space-y-5">
      {/* Top Tab Navigation Header */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-blue-800/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4 overflow-hidden max-w-full">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="w-6 h-6 text-amber-400 shrink-0" />
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Absensi Siswa & Guru Piket
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-blue-200 max-w-2xl">
            Pencatatan absensi harian siswa per kelas dan pendataan guru yang berhalangan hadir. Mendukung input langsung hari ini maupun input susulan untuk tanggal sebelumnya.
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/15 flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            onClick={() => setActiveTab('siswa')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
              activeTab === 'siswa'
                ? 'bg-amber-400 text-slate-950 shadow-md'
                : 'text-white hover:bg-white/10'
            }`}
          >
            Absensi Siswa Kelas
          </button>

          <button
            onClick={() => setActiveTab('guru')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
              activeTab === 'guru'
                ? 'bg-amber-400 text-slate-950 shadow-md'
                : 'text-white hover:bg-white/10'
            }`}
          >
            Guru Tidak Hadir ({selectedDateAbsentTeachersList.length})
          </button>
        </div>
      </div>

      {/* DATE SELECTOR & BACKDATE CONTROL BAR */}
      {isSuperadmin ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-900 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900">
                    Pilih Tanggal Presensi: <span className="text-blue-900">{formatIndonesianDate(selectedDate)}</span>
                  </h3>
                  <span className="text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-900 border border-purple-200 px-2 py-0.5 rounded-full">
                    Akses Superadmin
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  Sebagai Superadmin, Anda memiliki hak akses penuh untuk melakukan input absensi susulan tanggal lampau.
                </p>
              </div>
            </div>

            {/* Quick Date Shortcuts & Custom Date Input */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isToday 
                    ? 'bg-blue-900 text-white shadow-xs' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Hari Ini</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedDate(yesterdayStr)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  selectedDate === yesterdayStr 
                    ? 'bg-amber-500 text-slate-950 font-black shadow-xs' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <History className="w-3.5 h-3.5 text-amber-700" />
                <span>Kemarin (H-1)</span>
              </button>

              {/* Custom Date Picker */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1">
                <span className="text-[11px] font-bold text-slate-600">Pilih Tanggal:</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedDate(e.target.value);
                    }
                  }}
                  className="text-xs font-bold text-slate-900 bg-transparent focus:outline-hidden cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Quick Date Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1">Riwayat Cepat:</span>
            {recentDates.map((item) => (
              <button
                key={item.dateStr}
                type="button"
                onClick={() => setSelectedDate(item.dateStr)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedDate === item.dateStr
                    ? 'bg-blue-100 text-blue-950 font-black border border-blue-300'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Mode Indicator Banner */}
          {isPastDate && (
            <div className="bg-amber-50 border border-amber-300 text-amber-950 p-3 rounded-xl flex items-start sm:items-center gap-2.5 animate-fadeIn">
              <History className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
              <div className="text-xs">
                <span className="font-black">Mode Input Susulan / Hari Sebelumnya ({formatIndonesianDate(selectedDate)}):</span>{' '}
                <span className="text-amber-900 font-medium">
                  Anda sedang mengisi/mengedit absensi untuk tanggal yang telah berlalu. Data akan tersimpan otomatis ke Cloud Firestore dan terhubung langsung dengan Rekap Harian, Mingguan, & Bulanan.
                </span>
              </div>
            </div>
          )}

          {isFutureDate && (
            <div className="bg-sky-50 border border-sky-300 text-sky-950 p-3 rounded-xl flex items-start sm:items-center gap-2.5">
              <Clock className="w-4 h-4 text-sky-700 shrink-0 mt-0.5 sm:mt-0" />
              <div className="text-xs">
                <span className="font-black">Mode Tanggal Mendatang ({formatIndonesianDate(selectedDate)}):</span>{' '}
                <span className="text-sky-900 font-medium">
                  Pencatatan rencana kehadiran di masa depan.
                </span>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Regular User / Guru Piket: Locked Today's Date */
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-900 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-slate-900">
                  Tanggal Presensi: <span className="text-blue-900">{formatIndonesianDate(todayStr)}</span>
                </h3>
                <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Hari Ini
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Pencatatan absensi harian aktif untuk Guru Piket pada hari ini.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className="text-[11px] text-slate-600">
              <span className="font-bold text-slate-700">Input Susulan:</span> Khusus akun Superadmin
            </div>
          </div>
        </div>
      )}

      {activeTab === 'siswa' && (
        <>
          {/* SECTION: Status Absensi Per Kelas pada Tanggal Terpilih */}
          <div className="bg-white rounded-2xl border border-blue-100 p-4 sm:p-5 shadow-xs space-y-3 max-w-full overflow-hidden">
            <div className="flex items-center justify-between border-b border-blue-100 pb-2.5">
              <div>
                <h2 className="text-sm sm:text-base font-black text-blue-950">
                  Status Absensi Kelas ({formatIndonesianDate(selectedDate)})
                </h2>
                <p className="text-[11px] text-slate-500 font-medium">
                  Klik kartu kelas di bawah untuk membuka daftar siswa dan melakukan absensi.
                </p>
              </div>
              <span className="text-[11px] font-bold flex items-center text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                {classes.filter((c) => attendance.some((a) => a.date === selectedDate && a.classId === c.id)).length} / {classes.length} Terisi
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {classes.map((c) => {
                const classDoc = attendance.find((a) => a.date === selectedDate && a.classId === c.id);
                const isAbsenDone = Boolean(classDoc);
                const classStudentCount = students.filter((s) => s.classId === c.id).length;
                const isCurrentSelected = c.id === selectedClassId;

                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedClassId(c.id)}
                    className={`p-3 rounded-xl border text-left transition-all hover:scale-101 hover:shadow-xs cursor-pointer ${
                      isCurrentSelected
                        ? 'ring-2 ring-blue-600 bg-blue-50/90 border-blue-400 shadow-xs'
                        : isAbsenDone
                        ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950 hover:bg-emerald-50'
                        : 'bg-slate-50/80 border-slate-200 text-slate-800 hover:border-blue-300 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between font-extrabold text-xs">
                      <span className="text-blue-950">{c.name}</span>
                      {isAbsenDone ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                      <span>{classStudentCount} Siswa</span>
                      <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${
                        isAbsenDone ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {isAbsenDone ? 'Selesai' : 'Belum'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Header & Minimalist Class Selector */}
          <div className="bg-white rounded-2xl border border-blue-100 p-4 sm:p-5 shadow-xs space-y-3 max-w-full overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-black text-blue-950 truncate">
                    Absensi Kelas: {currentClass?.name}
                  </h2>
                  {isPastDate && (
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 rounded text-[10px] font-black uppercase">
                      Susulan
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tanggal: <strong className="text-slate-800">{formatIndonesianDate(selectedDate)}</strong> • Siswa berstatus Auto-Hadir. Tandai siswa Sakit, Izin, atau Alfa.
                </p>
              </div>

              {/* Teacher Name Input with Auto Scheduled Piket Teachers */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 bg-blue-50/60 p-2 rounded-xl border border-blue-100 max-w-full overflow-hidden shrink-0">
                <div className="text-xs font-bold text-blue-900 shrink-0">
                  <span>Petugas Piket ({currentDayKey}):</span>
                </div>
                <div className="flex items-center gap-1.5 w-full sm:w-auto min-w-0">
                  <input
                    type="text"
                    value={piketTeacherName}
                    onChange={(e) => setPiketTeacherName(e.target.value)}
                    className="w-full sm:w-64 px-2.5 py-1 bg-white border border-blue-300 rounded-lg text-xs font-extrabold text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-500/30 truncate"
                    placeholder="Nama Guru Piket"
                  />
                  <button
                    onClick={handleResetPiketTeacherName}
                    title="Reset ke Jadwal Piket Hari Tersebut"
                    className="p-1.5 bg-blue-200 hover:bg-blue-300 text-blue-900 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Dropdown Class Bar */}
            <div className="border-t border-slate-100 pt-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200 min-w-0">
                <div className="text-xs font-bold text-slate-700 shrink-0">
                  <span>Pilih Kelas:</span>
                </div>

                <div className="relative flex-1 max-w-md min-w-0">
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-full appearance-none pl-3 pr-8 py-2 bg-white border border-blue-300 hover:border-blue-500 rounded-lg text-xs font-bold text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-500 shadow-2xs transition-all cursor-pointer truncate"
                  >
                    {classes.map((c) => {
                      const classStudentCount = students.filter((s) => s.classId === c.id).length;
                      const hasDoc = attendance.some((a) => a.date === selectedDate && a.classId === c.id);
                      const statusLabel = hasDoc ? '✓ Sudah' : ' Belum';
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} ({classStudentCount} Siswa) - {statusLabel}
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown className="w-4 h-4 text-blue-700 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {currentClass && (
                  <div className="flex items-center gap-1 text-xs font-bold shrink-0 self-start sm:self-auto">
                    {attendance.some((a) => a.date === selectedDate && a.classId === currentClass.id) ? (
                      <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg flex items-center gap-1 border border-emerald-200 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Sudah Diabsen ({formatIndonesianDate(selectedDate)})
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-lg flex items-center gap-1 border border-amber-200 text-[11px]">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Belum Diabsen ({formatIndonesianDate(selectedDate)})
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Absensi Action & Student List */}
          {currentClass && (
            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="text-lg sm:text-2xl font-black text-blue-950 whitespace-nowrap shrink-0">{currentClass.name}</span>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                    <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[11px] sm:text-xs font-extrabold whitespace-nowrap">
                      {hadirCount} Hadir
                    </span>
                    <span className="bg-rose-100 text-rose-800 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[11px] sm:text-xs font-extrabold whitespace-nowrap">
                      {nonPresentCount} Tidak Hadir
                    </span>
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[11px] sm:text-xs font-extrabold whitespace-nowrap">
                      Total {totalCount}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetAllToHadir}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Hadir All</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAttendance}
                    disabled={saving}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Menyimpan...' : `Simpan Absensi (${selectedDate})`}</span>
                  </button>
                </div>
              </div>

              {saveSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Absensi kelas {currentClass.name} tanggal {formatIndonesianDate(selectedDate)} berhasil disimpan otomatis ke Cloud Firestore!</span>
                </div>
              )}

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama siswa / NIS..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              {filteredStudents.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 font-medium bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  Tidak ada siswa ditemukan di kelas {currentClass.name}.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-100 text-slate-800 uppercase text-[11px] font-black tracking-wider">
                      <tr>
                        <th className="px-3.5 py-3 whitespace-nowrap">NIS</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Nama Siswa</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Status Absensi</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Alasan / Catatan (Optional)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {filteredStudents.map((student) => {
                        const currentStatusObj = nonPresentState[student.id];
                        const currentStatus = currentStatusObj ? currentStatusObj.status : 'hadir';

                        return (
                          <tr 
                            key={student.id} 
                            className={
                              currentStatus === 'hadir' 
                                ? 'hover:bg-slate-50 text-slate-900' 
                                : 'bg-rose-50/40 hover:bg-rose-50 text-slate-900 font-semibold'
                            }
                          >
                            <td className="px-3.5 py-3 font-mono text-slate-500">{student.nis}</td>
                            <td className="px-3.5 py-3 font-bold text-slate-900">
                              {student.name}
                              <span className="text-[10px] text-slate-400 font-normal ml-1.5">
                                ({student.gender})
                              </span>
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="flex flex-wrap gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleSetStatus(student.id, 'hadir')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                    currentStatus === 'hadir'
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Hadir</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetStatus(student.id, 'sakit')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                    currentStatus === 'sakit'
                                      ? 'bg-amber-500 text-white shadow-xs'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  <AlertCircle className="w-3.5 h-3.5" />
                                  <span>Sakit</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetStatus(student.id, 'izin')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                    currentStatus === 'izin'
                                      ? 'bg-blue-600 text-white shadow-xs'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>Izin</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetStatus(student.id, 'alfa')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                    currentStatus === 'alfa'
                                      ? 'bg-rose-600 text-white shadow-xs'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>Alfa</span>
                                </button>
                              </div>
                            </td>
                            <td className="px-3.5 py-3">
                              {currentStatus !== 'hadir' ? (
                                <input
                                  type="text"
                                  placeholder="e.g. Surat dokter / Demam"
                                  value={currentStatusObj?.note || ''}
                                  onChange={(e) => handleNoteChange(student.id, e.target.value)}
                                  className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-normal focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                                />
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">- Auto Hadir -</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* TAB 2: FITUR ABSENSI GURU TIDAK HADIR */}
      {activeTab === 'guru' && (
        <div className="space-y-6">
          {/* Form Input Guru Tidak Hadir */}
          <div className="bg-white rounded-3xl border border-blue-100 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="border-b border-blue-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-blue-950 flex items-center gap-2">
                  <UserX className="w-5 h-5 text-rose-600" /> Catat Guru Tidak Hadir ({formatIndonesianDate(selectedDate)})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Input data guru berhalangan hadir beserta alasan, jam pelajaran, dan tugas pengganti untuk tanggal terpilih.
                </p>
              </div>
              <span className="text-xs font-bold text-rose-800 bg-rose-50 px-3 py-1 rounded-full border border-rose-200 self-start sm:self-auto">
                Laporan Tanggal {selectedDate}
              </span>
            </div>

            {teacherSaveSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Catatan guru tidak hadir untuk tanggal {formatIndonesianDate(selectedDate)} berhasil disimpan dan disinkronkan ke Cloud Firestore!</span>
              </div>
            )}

            <form onSubmit={handleAddAbsentTeacherSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Select Teacher from master list */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pilih Nama Guru (Master Data):
                  </label>
                  <select
                    value={selectedTeacherId}
                    onChange={(e) => handleTeacherSelectChange(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="">-- Pilih dari Daftar Guru --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.subject})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Nama Guru Manual (or autofilled) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Guru Lengkap:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Drs. H. Ahmad, M.Pd"
                    value={teacherNameInput}
                    onChange={(e) => setTeacherNameInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                {/* Mata Pelajaran */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mata Pelajaran:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Matematika / Bahasa Indonesia"
                    value={subjectInput}
                    onChange={(e) => setSubjectInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                {/* Kelas Target */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kelas Target KBM:
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. X DKV, XI AKL, XII MPLB 1"
                    value={targetClassInput}
                    onChange={(e) => setTargetClassInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                {/* Alasan Tidak Hadir */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alasan Tidak Hadir:
                  </label>
                  <select
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="Sakit">Sakit</option>
                    <option value="Izin">Izin Personal</option>
                    <option value="Tugas Luar / Dinas">Tugas Luar / Dinas Sekolah</option>
                    <option value="Tanpa Keterangan">Tanpa Keterangan (Alfa)</option>
                  </select>
                </div>

                {/* Jam Pelajaran */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jam Pelajaran (Sesi):
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Jam Ke-1 s/d Jam Ke-3 (07.00 - 09.00)"
                    value={periodRangeInput}
                    onChange={(e) => setPeriodRangeInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Tugas Pengganti Option */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-extrabold text-slate-900">
                    <input
                      type="checkbox"
                      checked={hasSubTask}
                      onChange={(e) => setHasSubTask(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <span>Ada Tugas Pengganti / Instruksi Mandiri dari Guru</span>
                  </label>
                </div>

                {hasSubTask && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Detail Tugas / Instruksi Pembelajaran untuk Siswa:
                    </label>
                    <textarea
                      rows={3}
                      placeholder="e.g. Buka LKS Halaman 45-48, kerjakan soal No. 1-15 di buku catatan. Dikumpulkan di meja piket."
                      value={taskDetailInput}
                      onChange={(e) => setTaskDetailInput(e.target.value)}
                      className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingTeacher}
                  className="px-6 py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-black text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-amber-400" />
                  <span>{savingTeacher ? 'Menyimpan...' : `Simpan Catatan Guru (${selectedDate})`}</span>
                </button>
              </div>
            </form>
          </div>

          {/* List Guru Tidak Hadir pada Tanggal Terpilih */}
          <div className="bg-white rounded-3xl border border-blue-100 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-blue-950 flex items-center gap-2">
                <UserX className="w-5 h-5 text-rose-600" /> Daftar Guru Tidak Hadir: {formatIndonesianDate(selectedDate)} ({selectedDateAbsentTeachersList.length})
              </h3>
              <span className="text-xs text-slate-500 font-semibold">Tersimpan di Firestore Realtime</span>
            </div>

            {selectedDateAbsentTeachersList.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-500 font-medium bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                Alhamdulillah, belum ada catatan guru yang tidak hadir untuk tanggal {formatIndonesianDate(selectedDate)}.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-100 text-slate-800 uppercase text-[11px] font-black tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Guru & Mapel</th>
                      <th className="px-4 py-3">Kelas & Jam</th>
                      <th className="px-4 py-3">Alasan Keterangan</th>
                      <th className="px-4 py-3">Tugas Pengganti Siswa</th>
                      <th className="px-4 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {selectedDateAbsentTeachersList.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50 text-slate-900">
                        <td className="px-4 py-3">
                          <div className="font-extrabold text-blue-950">{t.teacherName}</div>
                          <div className="text-[11px] text-slate-500">{t.subject}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold text-[11px] mr-1.5">
                            {t.className || 'Semua Kelas'}
                          </span>
                          <span className="text-[11px] text-slate-600 font-mono">
                            {t.periodRange || 'Jam KBM'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-md text-[11px] font-black uppercase ${
                            t.reason === 'Sakit'
                              ? 'bg-amber-100 text-amber-800'
                              : t.reason === 'Izin'
                              ? 'bg-blue-100 text-blue-800'
                              : t.reason === 'Tugas Luar / Dinas'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}>
                            {t.reason}
                          </span>
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          <div className="text-xs font-semibold text-slate-800 bg-slate-50 p-2 rounded-lg border border-slate-200">
                            {t.taskDetail || (t.hasReplacementTask ? 'Ada tugas pengganti' : 'Tidak ada tugas pengganti')}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleDeleteAbsentTeacherClick(t.id, t.teacherName)}
                            title="Hapus catatan"
                            className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

