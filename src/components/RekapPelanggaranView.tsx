import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Calendar, 
  Download, 
  Printer, 
  Search, 
  Filter, 
  TrendingUp, 
  ShieldAlert, 
  Award, 
  Users, 
  Layers, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle, 
  ArrowUpDown, 
  ArrowUp, 
  ArrowDown 
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  Student, 
  ClassModel, 
  StudentViolationRecord, 
  ViolationRule, 
  SANCTION_TIERS,
  AcademicYearConfig,
  SchoolProfile
} from '../types';
import { Pagination } from './Pagination';
import { KopSurat } from './KopSurat';

interface RekapPelanggaranViewProps {
  students: Student[];
  classes: ClassModel[];
  violations: StudentViolationRecord[];
  violationRules: ViolationRule[];
  academicConfig?: AcademicYearConfig;
  schoolProfile?: SchoolProfile;
}

type PeriodType = 'mingguan' | 'bulanan' | 'tahunan' | 'kustom';

export const RekapPelanggaranView: React.FC<RekapPelanggaranViewProps> = ({
  students,
  classes,
  violations,
  violationRules,
  academicConfig,
  schoolProfile
}) => {
  // Period filter mode: 'mingguan' | 'bulanan' | 'tahunan' | 'kustom'
  const [periodType, setPeriodType] = useState<PeriodType>('bulanan');

  // Selected date / month / year
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const [selectedWeekDate, setSelectedWeekDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [selectedYear, setSelectedYear] = useState<string>(() => String(new Date().getFullYear()));
  const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState<'points_desc' | 'points_asc' | 'count_desc' | 'name_asc'>('points_desc');

  // Pagination for Leaderboard
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Class Map for quick lookup
  const classMap = useMemo(() => {
    const map = new Map<string, string>();
    classes.forEach(c => map.set(c.id, c.name));
    return map;
  }, [classes]);

  // Calculate Date Range based on selected period
  const computedDateRange = useMemo(() => {
    if (periodType === 'mingguan') {
      // Calculate Monday to Saturday/Sunday for selected week date
      const curr = new Date(selectedWeekDate);
      const day = curr.getDay(); // 0 is Sunday, 1 is Monday
      const diffToMonday = curr.getDate() - (day === 0 ? 6 : day - 1);
      
      const monday = new Date(curr.setDate(diffToMonday));
      const saturday = new Date(curr.setDate(diffToMonday + 5));

      const startStr = monday.toISOString().split('T')[0];
      const endStr = saturday.toISOString().split('T')[0];
      return { start: startStr, end: endStr, label: `Minggu (${startStr} s/d ${endStr})` };
    } else if (periodType === 'bulanan') {
      const [y, m] = selectedMonth.split('-');
      const startStr = `${selectedMonth}-01`;
      const lastDay = new Date(Number(y), Number(m), 0).getDate();
      const endStr = `${selectedMonth}-${String(lastDay).padStart(2, '0')}`;
      
      const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const monthLabel = `${monthNames[Number(m) - 1]} ${y}`;
      return { start: startStr, end: endStr, label: `Bulan ${monthLabel}` };
    } else if (periodType === 'tahunan') {
      const startStr = `${selectedYear}-01-01`;
      const endStr = `${selectedYear}-12-31`;
      return { start: startStr, end: endStr, label: `Tahun ${selectedYear}` };
    } else {
      return { start: startDate, end: endDate, label: `Rentang ${startDate} s/d ${endDate}` };
    }
  }, [periodType, selectedWeekDate, selectedMonth, selectedYear, startDate, endDate]);

  // Filter violations matching the computed date range and filters
  const periodViolations = useMemo(() => {
    return violations.filter(v => {
      const inDateRange = v.date >= computedDateRange.start && v.date <= computedDateRange.end;
      const matchCategory = !selectedCategoryFilter || v.category === selectedCategoryFilter;
      const matchClass = !selectedClassFilter || v.classId === selectedClassFilter;
      return inDateRange && matchCategory && matchClass;
    });
  }, [violations, computedDateRange, selectedCategoryFilter, selectedClassFilter]);

  // Aggregate stats per student for the selected period
  const studentPeriodStats = useMemo(() => {
    const statsMap = new Map<string, {
      studentId: string;
      nis: string;
      studentName: string;
      classId: string;
      className: string;
      periodPoints: number;
      periodViolationsCount: number;
      allTimePoints: number;
      records: StudentViolationRecord[];
    }>();

    // Calculate all-time points first
    const allTimePointsMap = new Map<string, number>();
    violations.forEach(v => {
      const key = v.nis && !v.nis.startsWith('NIS') ? `nis_${v.nis}` : v.studentId;
      allTimePointsMap.set(key, (allTimePointsMap.get(key) || 0) + (v.points || 0));
    });

    // Populate from period violations
    periodViolations.forEach(v => {
      const studentObj = students.find(s => s.id === v.studentId || (v.nis && s.nis === v.nis));
      const key = (studentObj?.nis && !studentObj.nis.startsWith('NIS')) 
        ? `nis_${studentObj.nis}` 
        : (studentObj?.id || v.studentId);

      let entry = statsMap.get(key);
      if (!entry) {
        entry = {
          studentId: studentObj?.id || v.studentId,
          nis: studentObj?.nis || v.nis || '',
          studentName: studentObj?.name || v.studentName,
          classId: studentObj?.classId || v.classId,
          className: studentObj?.className || classMap.get(studentObj?.classId || v.classId) || v.className,
          periodPoints: 0,
          periodViolationsCount: 0,
          allTimePoints: allTimePointsMap.get(key) || 0,
          records: []
        };
        statsMap.set(key, entry);
      }

      entry.periodPoints += (v.points || 0);
      entry.periodViolationsCount += 1;
      entry.records.push(v);
    });

    let list = Array.from(statsMap.values());

    // Search query filter
    if (searchQuery) {
      list = list.filter(item => 
        item.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.nis.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.className.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Sort leaderboard
    list.sort((a, b) => {
      if (sortBy === 'points_desc') {
        return b.periodPoints - a.periodPoints || b.allTimePoints - a.allTimePoints;
      } else if (sortBy === 'points_asc') {
        return a.periodPoints - b.periodPoints;
      } else if (sortBy === 'count_desc') {
        return b.periodViolationsCount - a.periodViolationsCount;
      } else {
        return a.studentName.localeCompare(b.studentName);
      }
    });

    return list;
  }, [students, violations, periodViolations, classMap, searchQuery, sortBy]);

  // Paginated Leaderboard
  const paginatedLeaderboard = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return studentPeriodStats.slice(start, start + itemsPerPage);
  }, [studentPeriodStats, currentPage, itemsPerPage]);

  // Aggregate Breakdown per Class for this period
  const classBreakdown = useMemo(() => {
    const map = new Map<string, {
      classId: string;
      className: string;
      totalViolations: number;
      totalPoints: number;
      studentCount: number;
    }>();

    classes.forEach(c => {
      map.set(c.id, {
        classId: c.id,
        className: c.name,
        totalViolations: 0,
        totalPoints: 0,
        studentCount: 0
      });
    });

    periodViolations.forEach(v => {
      const entry = map.get(v.classId);
      if (entry) {
        entry.totalViolations += 1;
        entry.totalPoints += (v.points || 0);
      }
    });

    // Count students with violations per class
    studentPeriodStats.forEach(s => {
      const entry = map.get(s.classId);
      if (entry) {
        entry.studentCount += 1;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalPoints - a.totalPoints);
  }, [classes, periodViolations, studentPeriodStats]);

  // Category Breakdown
  const categoryBreakdown = useMemo(() => {
    const categories = ['Kedisiplinan', 'Kerapihan', 'Etika & Perilaku', 'Pelanggaran Berat'];
    return categories.map(cat => {
      const catViolations = periodViolations.filter(v => v.category === cat);
      const points = catViolations.reduce((sum, v) => sum + (v.points || 0), 0);
      return {
        category: cat,
        count: catViolations.length,
        points: points
      };
    });
  }, [periodViolations]);

  // Helper for Sanction Tier
  const getSanctionTier = (points: number) => {
    if (points <= 0) return null;
    return SANCTION_TIERS.find(t => points >= t.minPoints && points <= t.maxPoints) || SANCTION_TIERS[SANCTION_TIERS.length - 1];
  };

  // Export to Excel (XLSX)
  const handleExportExcel = () => {
    const headers = [
      'No',
      'Peringkat Poin',
      'NIS Siswa',
      'Nama Siswa',
      'Kelas / Rombel',
      `Poin Pelanggaran (${computedDateRange.label})`,
      'Frekuensi Pelanggaran',
      'Total Poin Akumulatif (Semua Waktu)',
      'Status Tindakan / Sanksi Sekolah'
    ];

    const rows = studentPeriodStats.map((item, idx) => {
      const tier = getSanctionTier(item.allTimePoints);
      return [
        idx + 1,
        `#${idx + 1}`,
        item.nis || '-',
        item.studentName,
        item.className,
        item.periodPoints,
        `${item.periodViolationsCount} Kali`,
        item.allTimePoints,
        tier ? tier.sanctionName : 'Bersih'
      ];
    });

    const worksheet = XLSX.utils.aoa_to_sheet([
      [`REKAP LAPORAN PELANGGARAN SISWA - SMK EKONOMIKA DEPOK`],
      [`Periode: ${computedDateRange.label}`],
      [`Dicetak pada: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}`],
      [],
      headers,
      ...rows
    ]);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Pelanggaran');
    XLSX.writeFile(workbook, `Rekap_Pelanggaran_SMK_Ekonomika_${periodType}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Print Only Official Kop Surat */}
      <div className="hidden print:block mb-6">
        <KopSurat 
          schoolProfile={schoolProfile} 
          title="LAPORAN REKAPITULASI PELANGGARAN & POIN KEDISIPLINAN SISWA" 
        />
        <div className="text-xs text-slate-700 mt-2 pb-2 border-b border-slate-300 flex justify-between">
          <span>Periode: <strong>{periodType.toUpperCase()}</strong></span>
          <span>Dicetak Pada: <strong>{new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}</strong></span>
        </div>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs print:hidden">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-950 text-white flex items-center justify-center shadow-xs">
              <TrendingUp className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Rekap Laporan Pelanggaran & Poin Siswa
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-100 text-blue-900 border border-blue-200">
                  Laporan & Evaluasi
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-0.5">
                Monitoring berkala mingguan, bulanan, dan tahunan serta pemeringkatan siswa dengan akumulasi poin terbanyak.
              </p>
            </div>
          </div>

          {/* Export & Print Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Excel (.xlsx)</span>
            </button>

            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-blue-950 hover:bg-blue-900 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Laporan</span>
            </button>
          </div>
        </div>

        {/* Period Selector Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-6 border-t border-slate-100">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-bold">
            <button
              onClick={() => setPeriodType('mingguan')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                periodType === 'mingguan'
                  ? 'bg-blue-950 text-white font-black shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mingguan
            </button>

            <button
              onClick={() => setPeriodType('bulanan')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                periodType === 'bulanan'
                  ? 'bg-blue-950 text-white font-black shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bulanan
            </button>

            <button
              onClick={() => setPeriodType('tahunan')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                periodType === 'tahunan'
                  ? 'bg-blue-950 text-white font-black shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tahunan
            </button>

            <button
              onClick={() => setPeriodType('kustom')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                periodType === 'kustom'
                  ? 'bg-blue-950 text-white font-black shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kustom Rentang
            </button>
          </div>

          {/* Period Specific Control */}
          <div className="flex items-center gap-2">
            {periodType === 'mingguan' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Pilih Minggu dari Tanggal:</span>
                <input
                  type="date"
                  value={selectedWeekDate}
                  onChange={(e) => setSelectedWeekDate(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden"
                />
              </div>
            )}

            {periodType === 'bulanan' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Pilih Bulan:</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden"
                />
              </div>
            )}

            {periodType === 'tahunan' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Pilih Tahun:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden"
                >
                  <option value="2027">2027</option>
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                </select>
              </div>
            )}

            {periodType === 'kustom' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900"
                />
                <span className="text-xs font-bold text-slate-400">s/d</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Summary KPI Widgets for Selected Period */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 print:grid-cols-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Kejadian Pelanggaran</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-slate-900">{periodViolations.length}</span>
            <span className="text-xs font-bold text-slate-500">Kasus</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">{computedDateRange.label}</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Poin Diberikan</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-rose-900">
              {periodViolations.reduce((sum, v) => sum + (v.points || 0), 0)}
            </span>
            <span className="text-xs font-bold text-rose-800">Poin</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">{computedDateRange.label}</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Siswa Terlibat</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-amber-800">{studentPeriodStats.length}</span>
            <span className="text-xs font-bold text-slate-500">Siswa</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">Dalam periode ini</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Kategori Terbanyak</span>
          <div className="mt-1">
            {(() => {
              const topCat = [...categoryBreakdown].sort((a, b) => b.count - a.count)[0];
              return (
                <div className="text-base font-black text-slate-900 truncate" title={topCat?.category || '-'}>
                  {topCat?.count ? `${topCat.category} (${topCat.count})` : 'Nihil Pelanggaran'}
                </div>
              );
            })()}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">Kategori pelanggaran dominan</p>
        </div>
      </div>

      {/* PRINT-ONLY HEADER */}
      <div className="hidden print:block text-center border-b-2 border-slate-900 pb-4 mb-6">
        <h2 className="text-lg font-black text-slate-900 uppercase tracking-wide">
          SMK EKONOMIKA DEPOK
        </h2>
        <p className="text-xs text-slate-600 font-medium">
          Jl. Al-Muhtadin No. 1, Cipayung Jaya, Kec. Cipayung, Kota Depok, Jawa Barat 16437
        </p>
        <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-900 mt-2 bg-slate-100 py-1">
          LAPORAN REKAPITULASI PELANGGARAN & POIN SISWA ({computedDateRange.label.toUpperCase()})
        </h3>
      </div>

      {/* LEADERBOARD & PERINGKAT SISWA PELANGGARAN TERBANYAK */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center font-black">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">
                Peringkat Siswa dengan Poin Pelanggaran Terbanyak
              </h2>
              <p className="text-xs text-slate-500">
                Urutan siswa berdasarkan perolehan poin pada periode: {computedDateRange.label}
              </p>
            </div>
          </div>

          {/* Filters and Sorting Control */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {/* Search */}
            <div className="relative min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari siswa / NIS..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:bg-white focus:outline-hidden"
              />
            </div>

            {/* Class Filter */}
            <select
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:bg-white focus:outline-hidden"
            >
              <option value="">Semua Kelas</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:bg-white focus:outline-hidden"
            >
              <option value="points_desc">Poin Terbanyak (Tinggi ke Rendah)</option>
              <option value="points_asc">Poin Terendah</option>
              <option value="count_desc">Jumlah Pelanggaran Terbanyak</option>
              <option value="name_asc">Nama Siswa (A - Z)</option>
            </select>
          </div>
        </div>

        {/* Leaderboard Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase tracking-wider font-extrabold">
                <th className="py-3 px-4 text-center w-14">Rank</th>
                <th className="py-3 px-4">Nama Siswa & NIS</th>
                <th className="py-3 px-4">Kelas / Rombel</th>
                <th className="py-3 px-4 text-center">Jumlah Kejadian</th>
                <th className="py-3 px-4 text-center">Poin Periode Ini</th>
                <th className="py-3 px-4 text-center">Akumulasi Total Poin</th>
                <th className="py-3 px-4">Tingkatan Sanksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {studentPeriodStats.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    <p className="font-bold text-sm text-slate-800">Tidak ada data pelanggaran pada periode ini</p>
                    <p className="text-xs text-slate-400 mt-0.5">Semua siswa tertib dan tidak tercatat melanggar pada rentang waktu ini.</p>
                  </td>
                </tr>
              ) : (
                paginatedLeaderboard.map((item, idx) => {
                  const rank = (currentPage - 1) * itemsPerPage + idx + 1;
                  const tier = getSanctionTier(item.allTimePoints);

                  return (
                    <tr 
                      key={item.studentId} 
                      className={`hover:bg-slate-50 transition-colors ${rank <= 3 ? 'bg-rose-50/20' : ''}`}
                    >
                      {/* Rank Badge */}
                      <td className="py-3 px-4 text-center">
                        {rank === 1 ? (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-rose-600 text-white font-black text-xs shadow-xs">
                            #1
                          </span>
                        ) : rank === 2 ? (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-600 text-white font-black text-xs shadow-xs">
                            #2
                          </span>
                        ) : rank === 3 ? (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white font-black text-xs shadow-xs">
                            #3
                          </span>
                        ) : (
                          <span className="font-black text-slate-500">#{rank}</span>
                        )}
                      </td>

                      {/* Student Info */}
                      <td className="py-3 px-4">
                        <div className="font-black text-slate-900">{item.studentName}</div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          NIS: {item.nis || '-'}
                        </div>
                      </td>

                      {/* Class */}
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {item.className}
                        </span>
                      </td>

                      {/* Violations Count */}
                      <td className="py-3 px-4 text-center">
                        <span className="font-black text-slate-800 bg-slate-50 px-2 py-1 rounded-md border border-slate-200">
                          {item.periodViolationsCount} Kali
                        </span>
                      </td>

                      {/* Points in Period */}
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center justify-center min-w-[36px] px-2.5 py-1 bg-rose-100 border border-rose-300 text-rose-950 font-black rounded-lg">
                          +{item.periodPoints}
                        </span>
                      </td>

                      {/* All-time cumulative points */}
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center justify-center min-w-[36px] px-2.5 py-1 rounded-lg font-black text-xs ${
                          item.allTimePoints >= 100 
                            ? 'bg-rose-700 text-white font-black' 
                            : item.allTimePoints >= 50 
                            ? 'bg-rose-50 text-rose-900 border border-rose-200' 
                            : 'bg-slate-100 text-slate-800 border border-slate-200'
                        }`}>
                          {item.allTimePoints} Poin
                        </span>
                      </td>

                      {/* Sanction Tier */}
                      <td className="py-3 px-4">
                        {tier ? (
                          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${
                            tier.tierLevel >= 4 
                              ? 'bg-rose-100 text-rose-900 border-rose-300' 
                              : tier.tierLevel >= 3 
                              ? 'bg-orange-100 text-orange-900 border-orange-300' 
                              : 'bg-amber-50 text-amber-900 border-amber-200'
                          }`}>
                            {tier.sanctionName}
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-bold text-xs">Bersih</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {studentPeriodStats.length > 0 && (
          <div className="p-4 border-t border-slate-100 print:hidden">
            <Pagination
              currentPage={currentPage}
              totalItems={studentPeriodStats.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={setItemsPerPage}
            />
          </div>
        )}
      </div>

      {/* CLASS BREAKDOWN SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
          <h3 className="text-base font-black text-slate-900 mb-1">
            Rekapitulasi Pelanggaran per Kelas / Rombel
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Distribusi total poin dan jumlah siswa dengan pelanggaran pada masing-masing kelas.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase tracking-wider font-extrabold">
                  <th className="py-2.5 px-3">Nama Kelas</th>
                  <th className="py-2.5 px-3 text-center">Siswa Tercatat</th>
                  <th className="py-2.5 px-3 text-center">Total Pelanggaran</th>
                  <th className="py-2.5 px-3 text-center">Total Poin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {classBreakdown.map((c) => (
                  <tr key={c.classId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{c.className}</td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-700">{c.studentCount} Siswa</td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-700">{c.totalViolations} Kasus</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-lg font-black ${
                        c.totalPoints > 0 ? 'bg-rose-100 text-rose-900 border border-rose-200' : 'bg-emerald-50 text-emerald-800'
                      }`}>
                        {c.totalPoints} Poin
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category Breakdown Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-black text-slate-900">
              Distribusi Kategori Pelanggaran
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Komposisi jenis pelanggaran pada periode ini.
            </p>
          </div>

          <div className="space-y-3">
            {categoryBreakdown.map((cat) => {
              const totalPeriodPts = periodViolations.reduce((sum, v) => sum + (v.points || 0), 0);
              const pct = totalPeriodPts > 0 ? Math.round((cat.points / totalPeriodPts) * 100) : 0;

              return (
                <div key={cat.category} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span className="text-slate-900">{cat.category}</span>
                    <span className="text-rose-900 font-black">{cat.points} Poin ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-rose-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 font-medium">
                    {cat.count} kejadian tercatat
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* PRINT-ONLY SIGNATURE SECTION */}
      <div className="hidden print:grid grid-cols-2 gap-12 pt-10 text-center text-xs">
        <div className="space-y-16">
          <div>
            <p className="text-slate-600">Mengetahui,</p>
            <p className="font-bold text-slate-900 mt-0.5">Kepala {schoolProfile?.schoolName || 'SMK Ekonomika Depok'}</p>
          </div>
          <div className="space-y-1">
            <p className="font-bold text-slate-900 border-b border-slate-900 w-3/4 mx-auto pb-0.5">
              {schoolProfile?.headmasterName ? `( ${schoolProfile.headmasterName} )` : '( .................................................. )'}
            </p>
            {schoolProfile?.headmasterNip && (
              <p className="text-[11px] text-slate-600">NIP. {schoolProfile.headmasterNip}</p>
            )}
          </div>
        </div>

        <div className="space-y-16">
          <div>
            <p className="text-slate-600">{schoolProfile?.city || 'Depok'}, {new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
            <p className="font-bold text-slate-900 mt-0.5">Koordinator Guru Piket / Tata Tertib</p>
          </div>
          <div className="space-y-1">
            <p className="font-bold text-slate-900 border-b border-slate-900 w-3/4 mx-auto pb-0.5">
              ( {schoolProfile?.piketLeaderName || 'Koordinator Guru Piket'} )
            </p>
            <p className="text-[11px] text-slate-600">{schoolProfile?.schoolName || 'SMK Ekonomika Depok'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
