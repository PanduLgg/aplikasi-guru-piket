import React, { useState, useEffect, useRef } from 'react';
import { 
  UserX, 
  Plus, 
  BookOpen, 
  Search, 
  Trash2, 
  Edit3, 
  Printer, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  School, 
  X, 
  Calendar,
  FileText,
  Filter,
  CalendarRange,
  BarChart3
} from 'lucide-react';
import { AbsentTeacher, Teacher, ClassModel, UserAccount, SchoolProfile } from '../types';
import { addAbsentTeacher, updateAbsentTeacher, deleteAbsentTeacher } from '../lib/firebase';
import { useTodayDate } from '../utils/date';
import { Pagination } from './Pagination';
import { KopSurat } from './KopSurat';
import { RekapGuruMingguanView } from './RekapGuruMingguanView';
import { RekapGuruBulananView } from './RekapGuruBulananView';

interface GuruAbsenViewProps {
  teachers: Teacher[];
  classes: ClassModel[];
  absentTeachers: AbsentTeacher[];
  currentUser: UserAccount | null;
  schoolProfile?: SchoolProfile;
}

export const GuruAbsenView: React.FC<GuruAbsenViewProps> = ({
  teachers,
  classes,
  absentTeachers,
  currentUser,
  schoolProfile
}) => {
  const isSuperadmin = currentUser?.role === 'superadmin';
  const todayStr = useTodayDate();
  const [guruSubTab, setGuruSubTab] = useState<'harian' | 'mingguan' | 'bulanan'>('harian');

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [showAllDates, setShowAllDates] = useState<boolean>(false);

  // Auto sync selectedDate when todayStr changes if user is on today's view
  const prevTodayRef = useRef(todayStr);
  useEffect(() => {
    if (prevTodayRef.current !== todayStr) {
      if (selectedDate === prevTodayRef.current) {
        setSelectedDate(todayStr);
      }
      prevTodayRef.current = todayStr;
    }
  }, [todayStr, selectedDate]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [reasonFilter, setReasonFilter] = useState<string>('all');

  // Form Modal State
  const [showForm, setShowForm] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form fields
  const [date, setDate] = useState<string>(todayStr);
  const [selectedTeacherName, setSelectedTeacherName] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [className, setClassName] = useState<string>('');
  const [periodRange, setPeriodRange] = useState<string>('Jam 1 - 4');
  const [customPeriod, setCustomPeriod] = useState<string>('');
  const [reason, setReason] = useState<string>('Sakit');
  const [customReason, setCustomReason] = useState<string>('');
  const [hasReplacementTask, setHasReplacementTask] = useState<boolean>(true);
  const [taskDetail, setTaskDetail] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Auto fill subject when teacher is selected
  const handleTeacherChange = (name: string) => {
    setSelectedTeacherName(name);
    const found = teachers.find((t) => t.name === name);
    if (found) {
      setSubject(found.subject);
    }
  };

  const handleOpenAddForm = () => {
    setEditingId(null);
    setDate(selectedDate || todayStr);
    setSelectedTeacherName('');
    setSubject('');
    setClassName('');
    setPeriodRange('Jam 1 - 4');
    setCustomPeriod('');
    setReason('Sakit');
    setCustomReason('');
    setHasReplacementTask(true);
    setTaskDetail('');
    setShowForm(true);
  };

  const handleOpenEditForm = (item: AbsentTeacher) => {
    setEditingId(item.id);
    setDate(item.date);
    setSelectedTeacherName(item.teacherName);
    setSubject(item.subject);
    setClassName(item.className);
    
    // Check standard period ranges
    const stdPeriods = ['Jam 1 - 2', 'Jam 1 - 4', 'Jam 3 - 6', 'Jam 5 - 8', 'Jam 7 - 10', 'Seharian Full'];
    if (item.periodRange && !stdPeriods.includes(item.periodRange)) {
      setPeriodRange('Lainnya');
      setCustomPeriod(item.periodRange);
    } else {
      setPeriodRange(item.periodRange || 'Jam 1 - 4');
      setCustomPeriod('');
    }

    // Check standard reasons
    const stdReasons = ['Sakit', 'Izin / Keperluan Keluarga', 'Dinas Luar / Pelatihan', 'Tugas Sekolah', 'Terlambat', 'Cuti'];
    if (item.reason && !stdReasons.includes(item.reason)) {
      setReason('Lainnya');
      setCustomReason(item.reason);
    } else {
      setReason(item.reason || 'Sakit');
      setCustomReason('');
    }

    setHasReplacementTask(item.hasReplacementTask);
    setTaskDetail(item.taskDetail || '');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherName || !subject || !className) {
      alert('Mohon isi nama guru, mata pelajaran, dan kelas yang diajar');
      return;
    }

    const finalPeriod = periodRange === 'Lainnya' ? customPeriod : periodRange;
    const finalReason = reason === 'Lainnya' ? customReason : reason;

    if (!finalPeriod || !finalReason) {
      alert('Mohon lengkapi jam pelajaran dan alasan berhalangan');
      return;
    }

    if (date < todayStr && !isSuperadmin) {
      alert('Akses Ditolak: Pencatatan guru berhalangan hadir untuk tanggal lampau (Input Susulan) hanya dapat dilakukan oleh Superadmin.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await updateAbsentTeacher(editingId, {
          date,
          teacherName: selectedTeacherName,
          subject,
          className,
          periodRange: finalPeriod,
          reason: finalReason,
          hasReplacementTask,
          taskDetail: hasReplacementTask ? taskDetail : 'Tidak ada tugas'
        });
      } else {
        await addAbsentTeacher({
          date,
          teacherName: selectedTeacherName,
          subject,
          className,
          periodRange: finalPeriod,
          reason: finalReason,
          hasReplacementTask,
          taskDetail: hasReplacementTask ? taskDetail : 'Tidak ada tugas'
        });
      }

      setShowForm(false);
    } catch (err) {
      console.error('Error saving absent teacher:', err);
      alert('Gagal menyimpan data guru berhalangan hadir');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Hapus catatan guru berhalangan hadir untuk "${name}"?`)) {
      try {
        await deleteAbsentTeacher(id);
      } catch (err) {
        console.error('Error deleting absent teacher:', err);
        alert('Gagal menghapus data');
      }
    }
  };

  // Filter list by date and search
  const filteredList = absentTeachers.filter((item) => {
    const matchDate = showAllDates || item.date === selectedDate;
    const matchSearch = item.teacherName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        item.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        item.className.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (item.taskDetail || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchReason = reasonFilter === 'all' || item.reason.toLowerCase().includes(reasonFilter.toLowerCase());
    return matchDate && matchSearch && matchReason;
  });

  // Pagination State
  const [absenPage, setAbsenPage] = useState(1);
  const [absenItemsPerPage, setAbsenItemsPerPage] = useState(25);

  useEffect(() => {
    setAbsenPage(1);
  }, [selectedDate, showAllDates, searchTerm, reasonFilter]);

  const paginatedList = React.useMemo(() => {
    const start = (absenPage - 1) * absenItemsPerPage;
    return filteredList.slice(start, start + absenItemsPerPage);
  }, [filteredList, absenPage, absenItemsPerPage]);

  const absenTotalPages = Math.max(1, Math.ceil(filteredList.length / absenItemsPerPage));

  // Calculate statistics for the selected date
  const selectedDateItems = absentTeachers.filter((t) => t.date === selectedDate);
  const totalTodayCount = selectedDateItems.length;
  const totalWithTask = selectedDateItems.filter((t) => t.hasReplacementTask).length;
  const totalNoTask = totalTodayCount - totalWithTask;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Print Styles Overlay */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-area, #print-area * {
            visibility: visible;
          }
          #print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Header Banner - Executive Education Atmosphere */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-7 border border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 overflow-hidden max-w-full">
        <div className="space-y-1.5 max-w-2xl">
          <span className="text-[11px] font-mono-num font-bold uppercase tracking-wider text-amber-400">
            {schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK'} • MONITORING GURU
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Data Guru Berhalangan Hadir
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed">
            Pencatatan resmi guru yang tidak hadir, mata pelajaran, kelas yang terdampak, jam KBM, serta ketersediaan tugas pengganti untuk piket harian.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-semibold text-xs rounded-xl transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-300" />
            <span className="hidden sm:inline">Cetak Laporan</span>
          </button>
          
          <button
            onClick={handleOpenAddForm}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Guru Absen</span>
          </button>
        </div>
      </div>

      {/* Subtab Navigation for Guru Absen */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 no-print">
        <button
          onClick={() => setGuruSubTab('harian')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
            guruSubTab === 'harian'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Catat & Data Harian</span>
        </button>

        <button
          onClick={() => setGuruSubTab('mingguan')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
            guruSubTab === 'mingguan'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <CalendarRange className="w-3.5 h-3.5" />
          <span>Rekap Mingguan Guru</span>
        </button>

        <button
          onClick={() => setGuruSubTab('bulanan')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
            guruSubTab === 'bulanan'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Rekap Bulanan Guru</span>
        </button>
      </div>

      {/* RENDER BASED ON GURU SUBTAB */}
      {guruSubTab === 'mingguan' && (
        <RekapGuruMingguanView
          absentTeachers={absentTeachers}
          teachers={teachers}
          classes={classes}
          schoolProfile={schoolProfile}
        />
      )}

      {guruSubTab === 'bulanan' && (
        <RekapGuruBulananView
          absentTeachers={absentTeachers}
          teachers={teachers}
          classes={classes}
          schoolProfile={schoolProfile}
        />
      )}

      {guruSubTab === 'harian' && (
        <>
          {/* Stat Cards summary - Harmonized colorway */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-rose-700 block mb-0.5">
              Guru Absen ({selectedDate === todayStr ? 'Hari Ini' : selectedDate})
            </span>
            <div className="text-2xl font-black text-slate-950">{totalTodayCount} <span className="text-xs font-bold text-slate-500">Guru</span></div>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
            <UserX className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-700 block mb-0.5">
              Ada Tugas Pengganti
            </span>
            <div className="text-2xl font-black text-emerald-700">{totalWithTask} <span className="text-xs font-bold text-slate-500">Kelas</span></div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-amber-700 block mb-0.5">
              Tanpa Tugas Pengganti
            </span>
            <div className="text-2xl font-black text-amber-700">{totalNoTask} <span className="text-xs font-bold text-slate-500">Kelas</span></div>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-blue-700 block mb-0.5">
              Total Riwayat Absen
            </span>
            <div className="text-2xl font-black text-blue-950">{absentTeachers.length} <span className="text-xs font-bold text-slate-500">Catatan</span></div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
            <FileText className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Control Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Date selector controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
              <Calendar className="w-4 h-4 text-blue-700" />
              <input
                type="date"
                value={selectedDate}
                disabled={showAllDates}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-slate-900 border-none outline-none disabled:opacity-50"
              />
            </div>

            <button
              onClick={() => setSelectedDate(todayStr)}
              disabled={selectedDate === todayStr && !showAllDates}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                selectedDate === todayStr && !showAllDates
                  ? 'bg-blue-900 text-white shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              Hari Ini
            </button>

            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-100">
              <input
                type="checkbox"
                checked={showAllDates}
                onChange={(e) => setShowAllDates(e.target.checked)}
                className="rounded text-blue-900 focus:ring-blue-500"
              />
              <span>Tampilkan Semua Riwayat</span>
            </label>
          </div>

          {/* Search & Reason Filter */}
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari nama guru, mapel, kelas, tugas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 w-full sm:w-auto">
              <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select
                value={reasonFilter}
                onChange={(e) => setReasonFilter(e.target.value)}
                className="w-full sm:w-auto px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="all">Semua Alasan</option>
                <option value="Sakit">Sakit</option>
                <option value="Izin">Izin</option>
                <option value="Dinas">Dinas Luar</option>
                <option value="Tugas">Tugas Sekolah</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] overflow-y-auto flex flex-col my-auto">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-slate-900 text-white rounded-t-2xl flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-800/80 rounded-xl text-amber-300">
                  <UserX className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black">
                    {editingId ? 'Edit Catatan Guru Berhalangan Hadir' : 'Form Catatan Guru Berhalangan Hadir'}
                  </h3>
                  <p className="text-[11px] text-blue-200">
                    Lengkapi informasi guru, kelas, jam mengajar, dan tugas pengganti.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-1.5 text-blue-200 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-xs font-medium">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Tanggal */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-extrabold text-slate-800">
                      Tanggal Berhalangan <span className="text-rose-500">*</span>
                    </label>
                    {!isSuperadmin && (
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                        Input Hari Ini (Susulan Terkunci)
                      </span>
                    )}
                  </div>
                  <input
                    type="date"
                    value={date}
                    min={isSuperadmin ? undefined : todayStr}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>

                {/* Nama Guru */}
                <div>
                  <label className="block font-extrabold text-slate-800 mb-1">
                    Nama Guru <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    list="teacher-suggestions"
                    placeholder="Pilih atau ketik nama guru..."
                    value={selectedTeacherName}
                    onChange={(e) => handleTeacherChange(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    required
                  />
                  <datalist id="teacher-suggestions">
                    {teachers.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.subject ? `${t.name} (${t.subject})` : t.name}
                      </option>
                    ))}
                  </datalist>
                </div>

                {/* Mata Pelajaran */}
                <div>
                  <label className="block font-extrabold text-slate-800 mb-1">
                    Mata Pelajaran <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Matematika, Bahasa Indonesia"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>

                {/* Mengajar Kelas Apa */}
                <div>
                  <label className="block font-extrabold text-slate-800 mb-1">
                    Mengajar Kelas Apa <span className="text-rose-500">*</span>
                  </label>
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      placeholder="e.g. X AKL 1, X DKV (Atau ketik kelas)"
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-bold focus:bg-white focus:border-blue-600 focus:outline-none"
                      required
                    />
                    {/* Quick Class Selector Chips */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {classes.slice(0, 8).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            if (!className) setClassName(c.name);
                            else if (!className.includes(c.name)) setClassName(`${className}, ${c.name}`);
                          }}
                          className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-md text-[10px] font-bold transition-all cursor-pointer"
                        >
                          + {c.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Jam Pelajaran Keberapa */}
                <div>
                  <label className="block font-extrabold text-slate-800 mb-1">
                    Jam Pelajaran Keberapa <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={periodRange}
                    onChange={(e) => setPeriodRange(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-bold focus:bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Jam 1 - 2">Jam Ke-1 s/d 2</option>
                    <option value="Jam 1 - 4">Jam Ke-1 s/d 4</option>
                    <option value="Jam 3 - 6">Jam Ke-3 s/d 6</option>
                    <option value="Jam 5 - 8">Jam Ke-5 s/d 8</option>
                    <option value="Jam 7 - 10">Jam Ke-7 s/d 10</option>
                    <option value="Seharian Full">Seharian Full (Semua Jam)</option>
                    <option value="Lainnya">Ketik Kustom Jam Pelajaran...</option>
                  </select>

                  {periodRange === 'Lainnya' && (
                    <input
                      type="text"
                      placeholder="e.g. Jam ke-2 & 3"
                      value={customPeriod}
                      onChange={(e) => setCustomPeriod(e.target.value)}
                      className="w-full mt-2 p-2.5 bg-amber-50/80 border border-amber-300 rounded-xl text-slate-900 font-bold focus:outline-none"
                      required
                    />
                  )}
                </div>

                {/* Alasan Berhalangan Hadir */}
                <div>
                  <label className="block font-extrabold text-slate-800 mb-1">
                    Alasan Berhalangan Hadir <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-bold focus:bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Sakit">Sakit</option>
                    <option value="Izin / Keperluan Keluarga">Izin / Keperluan Keluarga</option>
                    <option value="Dinas Luar / Pelatihan">Dinas Luar / Pelatihan</option>
                    <option value="Tugas Sekolah / Musyawarah">Tugas Sekolah / Musyawarah</option>
                    <option value="Cuti">Cuti Resmi</option>
                    <option value="Terlambat">Terlambat Datang</option>
                    <option value="Lainnya">Ketik Alasan Lain...</option>
                  </select>

                  {reason === 'Lainnya' && (
                    <input
                      type="text"
                      placeholder="Alasan berhalangan hadir..."
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      className="w-full mt-2 p-2.5 bg-amber-50/80 border border-amber-300 rounded-xl text-slate-900 font-bold focus:outline-none"
                      required
                    />
                  )}
                </div>
              </div>

              {/* Toggle Has Replacement Task */}
              <div className="p-4 bg-blue-50/80 rounded-2xl border border-blue-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-extrabold text-blue-950 text-xs block">
                      Apakah ada tugas pengganti untuk kelas yang ditinggalkan?
                    </span>
                    <span className="text-[11px] text-blue-700">
                      Jika ada, guru piket / ketua kelas dapat menyampaikan tugas ini.
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setHasReplacementTask(!hasReplacementTask)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                      hasReplacementTask ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        hasReplacementTask ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {hasReplacementTask ? (
                  <div>
                    <label className="block font-extrabold text-slate-800 mb-1">
                      Detail & Isi Tugas Pengganti <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Contoh: Kerjakan LKS Matematika Hal 45 No. 1-15 di buku latihan, dikumpulkan ke meja guru piket sebelum jam ke-4 berakhir."
                      value={taskDetail}
                      onChange={(e) => setTaskDetail(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 focus:border-blue-600 focus:outline-none font-sans"
                      required={hasReplacementTask}
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 italic bg-white/60 p-2 rounded-lg border border-blue-100">
                    Catatan: Guru tidak memberikan tugas pengganti khusus. Guru piket disarankan memberikan tugas membaca / materi mandiri.
                  </p>
                )}
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-xl text-xs shadow-md transition-all cursor-pointer"
                >
                  {isSubmitting ? 'Menyimpan...' : editingId ? 'Update Data Guru' : 'Simpan Catatan Guru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Table / Print Section */}
      <div id="print-area" className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Printable Header Notice */}
        <div className="hidden print:block p-4 border-b border-slate-300">
          <KopSurat 
            schoolProfile={schoolProfile}
            title="LAPORAN GURU BERHALANGAN HADIR"
            subtitle={`Tanggal: ${selectedDate} | Tanggal Cetak: ${new Date().toLocaleDateString('id-ID')}`}
          />
        </div>

        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between no-print">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <UserX className="w-5 h-5 text-rose-600" />
              Daftar Guru Berhalangan Hadir {showAllDates ? '(Semua Tanggal)' : `(${selectedDate})`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar guru yang berhalangan hadir beserta alasan, kelas, jam pelajaran, dan detail tugas.
            </p>
          </div>

          <span className="text-xs font-black text-blue-900 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
            Total {filteredList.length} Guru
          </span>
        </div>

        {filteredList.length === 0 ? (
          <div className="text-center py-12 px-4 bg-slate-50/50">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <div className="text-base font-extrabold text-slate-800">
              Tidak Ada Catatan Guru Berhalangan Hadir
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              {showAllDates
                ? 'Belum ada data guru berhalangan hadir yang tersimpan dalam sistem.'
                : `Tidak ada guru yang berhalangan hadir pada tanggal ${selectedDate}. Semua guru mengajar dengan normal.`}
            </p>
            <button
              onClick={handleOpenAddForm}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer no-print"
            >
              <Plus className="w-4 h-4" /> Tambah Catatan Sekarang
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-100 text-slate-700 uppercase text-[11px] font-black border-b border-slate-200">
                  <tr>
                    {showAllDates && <th className="px-4 py-3 whitespace-nowrap">Tanggal</th>}
                    <th className="px-4 py-3 whitespace-nowrap">Nama Guru</th>
                    <th className="px-4 py-3 whitespace-nowrap">Mata Pelajaran</th>
                    <th className="px-4 py-3 whitespace-nowrap">Kelas Terdampak</th>
                    <th className="px-4 py-3 whitespace-nowrap">Jam Pelajaran</th>
                    <th className="px-4 py-3 whitespace-nowrap">Alasan</th>
                    <th className="px-4 py-3 whitespace-nowrap">Status & Detail Tugas Pengganti</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap no-print">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {paginatedList.map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/40 transition-colors">
                      {showAllDates && (
                        <td className="px-4 py-3.5 font-bold text-slate-600 whitespace-nowrap">
                          {item.date}
                        </td>
                      )}
                      <td className="px-4 py-3.5">
                        <div className="font-extrabold text-slate-950 text-sm">{item.teacherName}</div>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-700">
                        {item.subject}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-900 border border-indigo-200 font-extrabold rounded-lg text-xs">
                          <School className="w-3 h-3 text-indigo-700" />
                          {item.className}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-900 border border-blue-200 font-bold rounded-lg text-xs whitespace-nowrap">
                          <Clock className="w-3 h-3 text-blue-600" />
                          {item.periodRange || 'Jam 1 - 4'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-block font-extrabold px-2.5 py-1 rounded-lg text-xs uppercase ${
                          item.reason.toLowerCase().includes('sakit')
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : item.reason.toLowerCase().includes('dinas')
                            ? 'bg-sky-100 text-sky-900 border border-sky-200'
                            : 'bg-rose-100 text-rose-900 border border-rose-200'
                        }`}>
                          {item.reason}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-xs">
                        {item.hasReplacementTask ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                              <BookOpen className="w-3 h-3" /> Ada Tugas Pengganti
                            </span>
                            <p className="text-xs text-slate-700 font-medium bg-slate-50 p-2 rounded-lg border border-slate-200 italic">
                              "{item.taskDetail || 'Tugas telah diberikan.'}"
                            </p>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                            <AlertCircle className="w-3.5 h-3.5 text-slate-400" /> Tidak Ada Tugas
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right no-print whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEditForm(item)}
                            className="p-1.5 text-blue-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Catatan"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id, item.teacherName)}
                            className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Catatan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Guru Absen Pagination Controls */}
            <div className="p-3 border-t border-slate-100 no-print">
              <Pagination
                currentPage={absenPage}
                totalPages={absenTotalPages}
                totalItems={filteredList.length}
                itemsPerPage={absenItemsPerPage}
                onPageChange={setAbsenPage}
                onItemsPerPageChange={(newVal) => {
                  setAbsenItemsPerPage(newVal);
                  setAbsenPage(1);
                }}
                itemLabel="catatan"
              />
            </div>
          </>
        )}
      </div>
      </>
      )}
    </div>
  );
};
