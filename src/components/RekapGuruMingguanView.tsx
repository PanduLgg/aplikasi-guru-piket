import React, { useState, useMemo, useEffect } from 'react';
import { 
  UserX, 
  Printer, 
  Copy, 
  FileSpreadsheet, 
  Search 
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { AbsentTeacher, Teacher, ClassModel, SchoolProfile } from '../types';
import { Pagination } from './Pagination';
import { formatDayShortDate, formatIndonesianDate } from '../utils/date';

interface RekapGuruMingguanViewProps {
  absentTeachers: AbsentTeacher[];
  teachers: Teacher[];
  classes: ClassModel[];
  schoolProfile?: SchoolProfile;
}

export interface TeacherWeeklySession {
  date: string;
  className: string;
  periodRange?: string;
  reason: string;
  hasReplacementTask: boolean;
  taskDetail?: string;
}

export interface TeacherWeeklyStat {
  teacherName: string;
  subject: string;
  totalSessions: number;
  sakitCount: number;
  dinasCount: number;
  izinCount: number;
  taskProvidedCount: number;
  dates: string[];
  sessions: TeacherWeeklySession[];
}

export const RekapGuruMingguanView: React.FC<RekapGuruMingguanViewProps> = ({
  absentTeachers,
  teachers,
  classes,
  schoolProfile
}) => {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'per_guru' | 'log_harian'>('per_guru');
  const [reasonFilter, setReasonFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const monthLabel = monthNames[selectedMonth - 1];
  const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();

  const weekRanges = useMemo(() => {
    return [
      { week: 1, startDay: 1, endDay: 7, label: `Minggu 1 (Tgl 1 - 7 ${monthLabel})` },
      { week: 2, startDay: 8, endDay: 14, label: `Minggu 2 (Tgl 8 - 14 ${monthLabel})` },
      { week: 3, startDay: 15, endDay: 21, label: `Minggu 3 (Tgl 15 - 21 ${monthLabel})` },
      { week: 4, startDay: 22, endDay: 28, label: `Minggu 4 (Tgl 22 - 28 ${monthLabel})` },
      { 
        week: 5, 
        startDay: 29, 
        endDay: daysInMonth, 
        label: `Minggu 5 (Tgl 29 - ${daysInMonth} ${monthLabel})` 
      }
    ];
  }, [selectedMonth, selectedYear, monthLabel, daysInMonth]);

  const currentWeekObj = weekRanges.find(w => w.week === selectedWeek) || weekRanges[0];

  // Filter records by week & month & year & filters
  const filteredRecords = useMemo(() => {
    return absentTeachers.filter((item) => {
      const [y, m, d] = item.date.split('-').map(Number);
      if (y !== selectedYear || m !== selectedMonth) return false;
      if (d < currentWeekObj.startDay || d > currentWeekObj.endDay) return false;

      const matchReason = reasonFilter === 'all' || item.reason.toLowerCase().includes(reasonFilter.toLowerCase());
      const matchSearch = item.teacherName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.className.toLowerCase().includes(searchTerm.toLowerCase());

      return matchReason && matchSearch;
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [absentTeachers, selectedYear, selectedMonth, currentWeekObj, reasonFilter, searchTerm]);

  // Aggregate stats per teacher
  const teacherStatsList = useMemo(() => {
    const map: Record<string, TeacherWeeklyStat> = {};

    filteredRecords.forEach((item) => {
      if (!map[item.teacherName]) {
        map[item.teacherName] = {
          teacherName: item.teacherName,
          subject: item.subject,
          totalSessions: 0,
          sakitCount: 0,
          dinasCount: 0,
          izinCount: 0,
          taskProvidedCount: 0,
          dates: [],
          sessions: []
        };
      }

      map[item.teacherName].totalSessions++;
      const lower = item.reason.toLowerCase();
      if (lower.includes('sakit')) {
        map[item.teacherName].sakitCount++;
      } else if (lower.includes('dinas')) {
        map[item.teacherName].dinasCount++;
      } else {
        map[item.teacherName].izinCount++;
      }

      if (item.hasReplacementTask) {
        map[item.teacherName].taskProvidedCount++;
      }

      if (!map[item.teacherName].dates.includes(item.date)) {
        map[item.teacherName].dates.push(item.date);
      }

      map[item.teacherName].sessions.push({
        date: item.date,
        className: item.className,
        periodRange: item.periodRange,
        reason: item.reason,
        hasReplacementTask: item.hasReplacementTask,
        taskDetail: item.taskDetail
      });
    });

    return Object.values(map).sort((a, b) => b.totalSessions - a.totalSessions);
  }, [filteredRecords]);

  // Pagination for teacher weekly table
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  useEffect(() => {
    setPage(1);
  }, [selectedYear, selectedMonth, selectedWeek, reasonFilter, searchTerm, activeTab]);

  const paginatedTeacherStats = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return teacherStatsList.slice(start, start + itemsPerPage);
  }, [teacherStatsList, page, itemsPerPage]);

  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredRecords.slice(start, start + itemsPerPage);
  }, [filteredRecords, page, itemsPerPage]);

  const totalPages = Math.max(
    1, 
    Math.ceil((activeTab === 'per_guru' ? teacherStatsList.length : filteredRecords.length) / itemsPerPage)
  );

  // Key stats
  const totalAbsenceSessions = filteredRecords.length;
  const totalTasksGiven = filteredRecords.filter(r => r.hasReplacementTask).length;
  const taskPercentage = totalAbsenceSessions > 0 ? Math.round((totalTasksGiven / totalAbsenceSessions) * 100) : 0;
  const sakitCount = filteredRecords.filter(r => r.reason.toLowerCase().includes('sakit')).length;
  const dinasCount = filteredRecords.filter(r => r.reason.toLowerCase().includes('dinas')).length;
  const izinCount = filteredRecords.filter(r => r.reason.toLowerCase().includes('izin')).length;

  // EXPORT 1: Excel (.xlsx)
  const handleExportExcel = () => {
    const dataRows = teacherStatsList.map((stat, idx) => ({
      'NO': idx + 1,
      'NAMA GURU': stat.teacherName,
      'MATA PELAJARAN': stat.subject,
      'TOTAL SESI': stat.totalSessions,
      'SAKIT': stat.sakitCount,
      'DINAS LUAR': stat.dinasCount,
      'IZIN': stat.izinCount,
      'TUGAS PENGGANTI DIBERIKAN': `${stat.taskProvidedCount} / ${stat.totalSessions}`,
      'RINCIAN TANGGAL & KELAS': stat.sessions.map(s => `${s.date} (${s.className} - ${s.reason})`).join('; ')
    }));

    
      // Inject Kop Surat
      const schoolNameKop = (schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK').toUpperCase();
      const schoolAddressKop = schoolProfile?.address || 'Jl. Raya Sawangan No. 34, Depok, Jawa Barat';
      const postalCodeKop = schoolProfile?.postalCode ? `Kode Pos ${schoolProfile.postalCode}` : '';
      const schoolPhoneKop = schoolProfile?.phone ? `Telp: ${schoolProfile.phone}` : '';
      const schoolEmailKop = schoolProfile?.email ? `Email: ${schoolProfile.email}` : '';
      const contactLineKop = [schoolAddressKop, postalCodeKop, schoolPhoneKop, schoolEmailKop].filter(Boolean).join(' | ');
      
      const kopRows = [
        [schoolProfile?.letterheadSubHeader?.toUpperCase() || ''],
        [schoolProfile?.branchOfficeName?.toUpperCase() || ''],
        [schoolNameKop],
        [contactLineKop],
        [''],
        ['LAPORAN DATA REKAPITULASI']
      ].filter(row => row[0] !== '');

      const worksheet = XLSX.utils.json_to_sheet([]);
      XLSX.utils.sheet_add_aoa(worksheet, kopRows, { origin: 'A1' });
      XLSX.utils.sheet_add_json(worksheet, dataRows, { origin: 'A' + (kopRows.length + 2), skipHeader: false });
  
    worksheet['!cols'] = [
      { wch: 5 },  // NO
      { wch: 28 }, // NAMA GURU
      { wch: 20 }, // MAPEL
      { wch: 12 }, // TOTAL SESI
      { wch: 8 },  // SAKIT
      { wch: 12 }, // DINAS
      { wch: 8 },  // IZIN
      { wch: 20 }, // TUGAS
      { wch: 55 }  // RINCIAN TANGGAL
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `Rekap Guru W${selectedWeek}`);

    XLSX.writeFile(
      workbook,
      `Rekap_Guru_Piket_Mingguan_${monthLabel}_W${selectedWeek}_${selectedYear}.xlsx`
    );
  };

  // EXPORT 2: PDF Document
  const handleExportPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // KOP Surat
    const schoolName = (schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK').toUpperCase();
    const schoolAddress = schoolProfile?.address || 'Jl. Raya Sawangan No. 34, Depok, Jawa Barat';
    const postalCode = schoolProfile?.postalCode ? `Kode Pos ${schoolProfile.postalCode}` : '';
    const schoolPhone = schoolProfile?.phone ? `Telp: ${schoolProfile.phone}` : '';
    const schoolEmail = schoolProfile?.email ? `Email: ${schoolProfile.email}` : '';
    const contactLine = [schoolAddress, postalCode, schoolPhone, schoolEmail].filter(Boolean).join(' | ');
    const city = schoolProfile?.city || 'Depok';
    const headmaster = schoolProfile?.headmasterName || 'Kepala Sekolah';
    const piketLeader = schoolProfile?.piketLeaderName || 'Koordinator Guru Piket';
    const headmasterNip = schoolProfile?.headmasterNip || '-';
    
    const letterheadSubHeader = schoolProfile?.letterheadSubHeader || '';
    const branchOfficeName = schoolProfile?.branchOfficeName || '';
    let currentY = 14;

    if (schoolProfile?.logoUrl) {
      try {
        const imgType = schoolProfile.logoUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        doc.addImage(schoolProfile.logoUrl, imgType, 15, 10, 22, 22);
      } catch (e) {
        console.warn('Failed to add logo to PDF', e);
      }
    }

    if (letterheadSubHeader) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(letterheadSubHeader.toUpperCase(), 105, currentY, { align: 'center' });
      currentY += 4;
    }
    if (branchOfficeName) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(branchOfficeName.toUpperCase(), 105, currentY, { align: 'center' });
      currentY += 4;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(schoolName, 105, currentY, { align: 'center' });
    currentY += 5;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('SISTEM INFORMASI REKAPITULASI KETIDAKHADIRAN GURU PIKET MINGGUAN', 105, currentY, { align: 'center' });
    currentY += 5;
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(contactLine.substring(0, 110), 105, currentY, { align: 'center' });
    currentY += 3;

    doc.setLineWidth(0.5);
    doc.line(15, currentY, 195, currentY);
    doc.setLineWidth(0.2);
    doc.line(15, currentY + 1, 195, currentY + 1);
    currentY += 8;

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`LAPORAN KETIDAKHADIRAN GURU MINGGUAN`, 105, currentY, { align: 'center' });
    currentY += 6;
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Periode: ${currentWeekObj.label} (${selectedYear})`, 105, currentY, { align: 'center' });
    currentY += 6;

    // Table Header
    let startY = currentY;
    doc.setFillColor(30, 41, 59);
    doc.rect(15, startY, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);

    doc.text('NO', 18, startY + 5.5);
    doc.text('NAMA GURU', 30, startY + 5.5);
    doc.text('MATA PELAJARAN', 75, startY + 5.5);
    doc.text('SESI', 115, startY + 5.5);
    doc.text('TUGAS', 128, startY + 5.5);
    doc.text('TANGGAL & RINCIAN', 145, startY + 5.5);

    startY += 8;
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');

    if (teacherStatsList.length === 0) {
      doc.text('Nihil. Seluruh guru hadir penuh pada pekan ini.', 105, startY + 10, { align: 'center' });
      startY += 20;
    } else {
      teacherStatsList.forEach((stat, idx) => {
        if (startY > 260) {
          doc.addPage();
          startY = 20;
        }

        if (idx % 2 === 1) {
          doc.setFillColor(245, 247, 250);
          doc.rect(15, startY, 180, 7, 'F');
        }

        doc.text(`${idx + 1}`, 18, startY + 5);
        doc.text(stat.teacherName.substring(0, 22), 30, startY + 5);
        doc.text(stat.subject.substring(0, 18), 75, startY + 5);
        doc.text(`${stat.totalSessions} sesi`, 115, startY + 5);
        doc.text(`${stat.taskProvidedCount}/${stat.totalSessions}`, 128, startY + 5);
        
        const dateStr = stat.sessions.map(s => `${s.date.slice(8)}/${s.date.slice(5, 7)}(${s.reason[0]})`).join(', ');
        doc.text(dateStr.substring(0, 26), 145, startY + 5);

        startY += 7;
      });
    }

    // Summary footer
    doc.setLineWidth(0.3);
    doc.line(15, startY, 195, startY);
    doc.setFont('helvetica', 'bold');
    doc.text(`TOTAL: ${totalAbsenceSessions} Sesi (Sakit: ${sakitCount}, Dinas: ${dinasCount}, Izin: ${izinCount}) | Tugas: ${taskPercentage}%`, 25, startY + 6);
    startY += 15;

    // Signature Area
    if (startY > 240) {
      doc.addPage();
      startY = 30;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Mengetahui,', 25, startY);
    doc.text(`Kepala ${schoolName}`, 25, startY + 5);
    doc.text(headmaster, 25, startY + 23);
    doc.text(`NIP: ${headmasterNip}`, 25, startY + 28);

    doc.text(`${city}, ` + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 140, startY);
    doc.text('Koordinator Guru Piket', 140, startY + 5);
    doc.text(piketLeader, 140, startY + 23);
    doc.text('NIP: -', 140, startY + 28);

    doc.save(`Rekap_Guru_Mingguan_${monthLabel}_W${selectedWeek}_${selectedYear}.pdf`);
  };

  // EXPORT 3: Google Sheets TSV
  const handleCopyForGoogleSheets = () => {
    let tsv = `REKAP KETIDAKHADIRAN GURU MINGGUAN - ${currentWeekObj.label.toUpperCase()} ${selectedYear}\t\t\t\t\t\t\n\n`;
    tsv += `NO\tNAMA GURU\tMATA PELAJARAN\tTOTAL SESI\tSAKIT\tDINAS\tIZIN\tTUGAS DIBERIKAN\tRINCIAN TANGGAL & KELAS\n`;

    teacherStatsList.forEach((stat, idx) => {
      const datesDetail = stat.sessions.map(s => `${s.date} (${s.className} - ${s.reason})`).join('; ');
      tsv += `${idx + 1}\t${stat.teacherName}\t${stat.subject}\t${stat.totalSessions}\t${stat.sakitCount}\t${stat.dinasCount}\t${stat.izinCount}\t${stat.taskProvidedCount}/${stat.totalSessions}\t${datesDetail}\n`;
    });

    navigator.clipboard.writeText(tsv).then(() => {
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 3500);
    });
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-xl p-5 sm:p-6 border border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-amber-400">
              {schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK'} • REKAP GURU PIKET
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Laporan Rekapitulasi Guru Tidak Hadir (Mingguan)
          </h1>
          <p className="text-xs text-slate-300 max-w-xl">
            Mencatat dan menganalisis tanggal guru tidak hadir, distribusi alasan, serta kepatuhan pemberian tugas pengganti per pekan.
          </p>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-800/90 p-2.5 rounded-lg border border-slate-700">
          <select
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(Number(e.target.value))}
            className="px-3 py-1.5 bg-slate-900 text-amber-400 font-bold border border-slate-700 rounded text-xs cursor-pointer"
          >
            {weekRanges.map((w) => (
              <option key={w.week} value={w.week}>
                {w.label}
              </option>
            ))}
          </select>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-1.5 bg-slate-900 text-white border border-slate-700 rounded text-xs font-bold cursor-pointer"
          >
            {monthNames.map((m, idx) => (
              <option key={idx} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-1.5 bg-slate-900 text-white border border-slate-700 rounded text-xs font-bold cursor-pointer"
          >
            <option value={2026}>2026</option>
            <option value={2027}>2027</option>
          </select>

          <select
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-900 text-white border border-slate-700 rounded text-xs font-bold cursor-pointer"
          >
            <option value="all">Semua Alasan</option>
            <option value="sakit">Sakit</option>
            <option value="dinas">Dinas Luar</option>
            <option value="izin">Izin / Cuti</option>
          </select>
        </div>
      </div>

      {/* Export Action Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs font-bold text-slate-800">
          Ekspor Laporan ({currentWeekObj.label}):
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
            title="Download file Excel (.xlsx)"
          >
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
            title="Cetak Dokumen Laporan Format PDF"
          >
            <span>Cetak / PDF</span>
          </button>

          <button
            onClick={handleCopyForGoogleSheets}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 border border-slate-300 cursor-pointer"
            title="Salin data tabel ke Clipboard"
          >
            <span>Salin ke Sheets</span>
          </button>
        </div>
      </div>

      {copiedNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-lg text-emerald-950 font-bold text-xs flex items-center justify-between shadow-xs">
          <span>Data rekap guru mingguan berhasil disalin ke Clipboard! Tekan <strong>Ctrl + V</strong> di Google Spreadsheet.</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Total Sesi Terlewat</span>
          <div className="text-2xl font-black font-mono text-slate-900">{totalAbsenceSessions} <span className="text-xs font-sans text-slate-500 font-normal">Sesi</span></div>
        </div>

        <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 block">Sakit</span>
          <div className="text-2xl font-black font-mono text-amber-950">{sakitCount} <span className="text-xs font-sans text-amber-800 font-normal">Sesi</span></div>
        </div>

        <div className="bg-sky-50 p-3.5 rounded-xl border border-sky-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-900 block">Dinas Luar</span>
          <div className="text-2xl font-black font-mono text-sky-950">{dinasCount} <span className="text-xs font-sans text-sky-800 font-normal">Sesi</span></div>
        </div>

        <div className="bg-rose-50 p-3.5 rounded-xl border border-rose-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-900 block">Izin / Cuti</span>
          <div className="text-2xl font-black font-mono text-rose-950">{izinCount} <span className="text-xs font-sans text-rose-800 font-normal">Sesi</span></div>
        </div>

        <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200 shadow-2xs space-y-1 col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 block">Tugas Pengganti</span>
          <div className="text-2xl font-black font-mono text-emerald-950">{taskPercentage}% <span className="text-xs font-sans text-emerald-800 font-normal">({totalTasksGiven}/{totalAbsenceSessions})</span></div>
        </div>
      </div>

      {/* Sub Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('per_guru')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'per_guru'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <span>Rekap Per Guru & Tanggal ({teacherStatsList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('log_harian')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'log_harian'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <span>Log Kronologis Sesi ({filteredRecords.length})</span>
        </button>
      </div>

      {/* MAIN TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
              {activeTab === 'per_guru'
                ? `Akumulasi & Rincian Tanggal Per Guru (${currentWeekObj.label})`
                : `Daftar Kronologis Sesi Guru Tidak Hadir (${currentWeekObj.label})`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap catatan mencakup tanggal, kelas, mata pelajaran, alasan, dan tugas pengganti KBM.
            </p>
          </div>

          {/* Search Input */}
          <div className="w-full sm:w-64">
            <input
              type="text"
              placeholder="Cari guru, mapel, kelas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-lg border border-dashed border-slate-200 space-y-1">
            <div className="text-xs font-bold text-slate-700">Nihil / Seluruh Guru Hadir</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Tidak ada catatan guru berhalangan hadir pada periode {currentWeekObj.label}.
            </p>
          </div>
        ) : activeTab === 'per_guru' ? (
          /* TAB 1: PER GURU STATS WITH DETAILED DATES */
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 whitespace-nowrap">No</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Nama Guru</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Mata Pelajaran</th>
                    <th className="px-3 py-2.5 text-center whitespace-nowrap">Total Sesi</th>
                    <th className="px-3 py-2.5 text-center whitespace-nowrap">S</th>
                    <th className="px-3 py-2.5 text-center whitespace-nowrap">D</th>
                    <th className="px-3 py-2.5 text-center whitespace-nowrap">I</th>
                    <th className="px-3 py-2.5 text-center whitespace-nowrap">Tugas</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Tanggal & Rincian Sesi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {paginatedTeacherStats.map((stat, idx) => {
                    const globalIndex = (page - 1) * itemsPerPage + idx;
                    return (
                      <tr key={stat.teacherName} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-bold text-slate-500">{globalIndex + 1}</td>
                        <td className="px-3 py-2.5 font-bold text-slate-900">{stat.teacherName}</td>
                        <td className="px-3 py-2.5 font-medium text-slate-700">{stat.subject}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span className="bg-slate-100 text-slate-900 font-black font-mono px-2 py-0.5 rounded text-xs">
                            {stat.totalSessions} sesi
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold text-amber-700 font-mono">{stat.sakitCount}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-sky-700 font-mono">{stat.dinasCount}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-rose-700 font-mono">{stat.izinCount}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            stat.taskProvidedCount === stat.totalSessions
                              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                              : 'bg-amber-50 text-amber-900 border border-amber-200'
                          }`}>
                            {stat.taskProvidedCount}/{stat.totalSessions}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1.5 max-w-lg">
                            {stat.sessions.map((s, sIdx) => (
                              <span
                                key={sIdx}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-bold border ${
                                  s.reason.toLowerCase().includes('sakit')
                                    ? 'bg-amber-50 text-amber-950 border-amber-200'
                                    : s.reason.toLowerCase().includes('dinas')
                                    ? 'bg-sky-50 text-sky-950 border-sky-200'
                                    : 'bg-rose-50 text-rose-950 border-rose-200'
                                }`}
                                title={s.taskDetail ? `Tugas: ${s.taskDetail}` : `Alasan: ${s.reason}`}
                              >
                                <span>{formatDayShortDate(s.date)}</span>
                                <span className="font-sans font-bold text-[10px] text-slate-700">({s.className})</span>
                                <span className="font-sans font-black uppercase text-[10px]">[{s.reason[0]}]</span>
                                {s.hasReplacementTask && <span className="text-emerald-700 text-[10px]">✓Tugas</span>}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={teacherStatsList.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setPage}
              onItemsPerPageChange={(newVal) => {
                setItemsPerPage(newVal);
                setPage(1);
              }}
              itemLabel="guru"
            />
          </div>
        ) : (
          /* TAB 2: LOG KRONOLOGIS */
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 whitespace-nowrap">Tanggal</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Nama Guru</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Mata Pelajaran</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Kelas</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Jam</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Alasan</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Tugas Pengganti</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {paginatedRecords.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-bold font-mono text-slate-800 whitespace-nowrap">
                        {formatDayShortDate(item.date)}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-slate-900">{item.teacherName}</td>
                      <td className="px-3 py-2.5 text-slate-700">{item.subject}</td>
                      <td className="px-3 py-2.5 font-bold text-slate-800">
                        <span className="px-2 py-0.5 bg-slate-100 rounded text-[11px]">
                          {item.className}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 font-mono whitespace-nowrap">
                        {item.periodRange || 'Jam 1 - 4'}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`inline-block font-bold px-2 py-0.5 rounded text-[11px] uppercase ${
                          item.reason.toLowerCase().includes('sakit')
                            ? 'bg-amber-50 text-amber-900 border border-amber-200'
                            : item.reason.toLowerCase().includes('dinas')
                            ? 'bg-sky-50 text-sky-900 border border-sky-200'
                            : 'bg-rose-50 text-rose-900 border border-rose-200'
                        }`}>
                          {item.reason}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 max-w-xs">
                        {item.hasReplacementTask ? (
                          <div className="space-y-0.5">
                            <span className="inline-block text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                              ✓ Ada Tugas
                            </span>
                            {item.taskDetail && (
                              <p className="text-[11px] text-slate-600 italic truncate max-w-xs">
                                "{item.taskDetail}"
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            Nihil Tugas
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={filteredRecords.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setPage}
              onItemsPerPageChange={(newVal) => {
                setItemsPerPage(newVal);
                setPage(1);
              }}
              itemLabel="sesi"
            />
          </div>
        )}
      </div>
    </div>
  );
};
