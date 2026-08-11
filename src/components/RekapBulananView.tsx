import React, { useState } from 'react';
import { 
  BarChart3, 
  Download, 
  Filter, 
  AlertTriangle, 
  Users, 
  Calendar,
  FileSpreadsheet,
  FileText,
  Printer,
  Copy,
  ExternalLink,
  CheckCircle2,
  Clock,
  ClipboardList
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { Student, ClassModel, ClassAttendanceDoc, KBMPermit } from '../types';

interface RekapBulananViewProps {
  students: Student[];
  classes: ClassModel[];
  attendance: ClassAttendanceDoc[];
  permits: KBMPermit[];
}

export const RekapBulananView: React.FC<RekapBulananViewProps> = ({
  students,
  classes,
  attendance,
  permits
}) => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1); // 1 - 12
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const monthLabel = monthNames[selectedMonth - 1];
  const classNameLabel = selectedClassId === 'all' 
    ? 'Semua Kelas' 
    : classes.find(c => c.id === selectedClassId)?.name || 'Kelas';

  // Filter attendance docs by month & year & class
  const filteredDocs = attendance.filter((doc) => {
    const [y, m] = doc.date.split('-').map(Number);
    const matchDate = y === selectedYear && m === selectedMonth;
    const matchClass = selectedClassId === 'all' || doc.classId === selectedClassId;
    return matchDate && matchClass;
  });

  // Filter permits (Izin KBM) by month & year
  const filteredPermits = permits.filter((p) => {
    const [y, m] = p.date.split('-').map(Number);
    return y === selectedYear && m === selectedMonth;
  });

  // Calculate statistics per student
  interface StudentMonthlyStat {
    studentId: string;
    studentName: string;
    className: string;
    sakitCount: number;
    izinCount: number;
    alfaCount: number;
    totalAbsence: number;
    kbmPermitCount: number;
    notesList: string[];
  }

  const studentMap: Record<string, StudentMonthlyStat> = {};

  filteredDocs.forEach((doc) => {
    doc.records.forEach((r) => {
      if (!studentMap[r.studentId]) {
        studentMap[r.studentId] = {
          studentId: r.studentId,
          studentName: r.studentName,
          className: doc.className,
          sakitCount: 0,
          izinCount: 0,
          alfaCount: 0,
          totalAbsence: 0,
          kbmPermitCount: 0,
          notesList: []
        };
      }

      if (r.status === 'sakit') studentMap[r.studentId].sakitCount++;
      if (r.status === 'izin') studentMap[r.studentId].izinCount++;
      if (r.status === 'alfa') studentMap[r.studentId].alfaCount++;
      studentMap[r.studentId].totalAbsence++;

      if (r.note && r.note.trim() !== '') {
        studentMap[r.studentId].notesList.push(`${r.status.toUpperCase()}: ${r.note}`);
      }
    });
  });

  // Add permit counts
  filteredPermits.forEach((p) => {
    if (studentMap[p.studentId]) {
      studentMap[p.studentId].kbmPermitCount++;
    }
  });

  const sortedStats = Object.values(studentMap).sort((a, b) => b.totalAbsence - a.totalAbsence);

  // Summary Totals
  const totalSakit = sortedStats.reduce((sum, s) => sum + s.sakitCount, 0);
  const totalIzin = sortedStats.reduce((sum, s) => sum + s.izinCount, 0);
  const totalAlfa = sortedStats.reduce((sum, s) => sum + s.alfaCount, 0);
  const totalKeseluruhan = totalSakit + totalIzin + totalAlfa;

  // EXPORT 1: Excel (.xlsx)
  const handleExportExcel = () => {
    const dataRows = sortedStats.map((stat, idx) => {
      const studentObj = students.find(s => s.id === stat.studentId);
      return {
        'NO': idx + 1,
        'NIS': studentObj ? studentObj.nis : '-',
        'NAMA SISWA': stat.studentName,
        'KELAS': stat.className,
        'SAKIT': stat.sakitCount,
        'IZIN': stat.izinCount,
        'ALFA': stat.alfaCount,
        'TOTAL TIDAK MASUK': stat.totalAbsence,
        'IZIN KBM (DISPEN/PULANG)': stat.kbmPermitCount,
        'CATATAN ALASAN': stat.notesList.join(' | ')
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(dataRows);

    // Set column widths
    worksheet['!cols'] = [
      { wch: 5 },  // NO
      { wch: 12 }, // NIS
      { wch: 28 }, // NAMA SISWA
      { wch: 12 }, // KELAS
      { wch: 8 },  // SAKIT
      { wch: 8 },  // IZIN
      { wch: 8 },  // ALFA
      { wch: 18 }, // TOTAL
      { wch: 22 }, // IZIN KBM
      { wch: 40 }  // CATATAN
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Bulanan');

    XLSX.writeFile(
      workbook,
      `Rekap_Absensi_SMK_Ekonomika_${monthLabel}_${selectedYear}_${classNameLabel.replace(/\s+/g, '_')}.xlsx`
    );
  };

  // EXPORT 2: PDF Document
  const handleExportPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Header KOP Surat SMK Ekonomika
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('SMK EKONOMIKA DEPOK', 105, 15, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('SISTEM INFORMASI REKAPITULASI KETIDAKHADIRAN GURU PIKET', 105, 21, { align: 'center' });
    doc.text('Jl. Raya Sawangan No. 12, Depok, Jawa Barat | Telp: (021) 7751234', 105, 26, { align: 'center' });

    doc.setLineWidth(0.5);
    doc.line(15, 29, 195, 29);
    doc.setLineWidth(0.2);
    doc.line(15, 30, 195, 30);

    // Report Meta Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`LAPORAN REKAPITULASI ABSENSI BULAN ${monthLabel.toUpperCase()} ${selectedYear}`, 105, 38, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Filter Kelas: ${classNameLabel}`, 15, 45);
    doc.text(`Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, 195, 45, { align: 'right' });

    // Table Header
    let startY = 52;
    doc.setFillColor(30, 58, 138); // Dark blue header
    doc.rect(15, startY, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);

    doc.text('NO', 18, startY + 5.5);
    doc.text('NAMA SISWA', 32, startY + 5.5);
    doc.text('KELAS', 92, startY + 5.5);
    doc.text('S', 122, startY + 5.5);
    doc.text('I', 135, startY + 5.5);
    doc.text('A', 148, startY + 5.5);
    doc.text('TOTAL', 160, startY + 5.5);
    doc.text('KET', 178, startY + 5.5);

    startY += 8;
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');

    if (sortedStats.length === 0) {
      doc.text('Tidak ada data rekapitulasi untuk bulan dan kelas ini.', 105, startY + 10, { align: 'center' });
      startY += 20;
    } else {
      sortedStats.forEach((stat, idx) => {
        if (startY > 260) {
          doc.addPage();
          startY = 20;
        }

        if (idx % 2 === 1) {
          doc.setFillColor(245, 247, 250);
          doc.rect(15, startY, 180, 7, 'F');
        }

        doc.text(`${idx + 1}`, 18, startY + 5);
        doc.text(stat.studentName.substring(0, 28), 32, startY + 5);
        doc.text(stat.className.substring(0, 12), 92, startY + 5);
        doc.text(`${stat.sakitCount}`, 123, startY + 5);
        doc.text(`${stat.izinCount}`, 136, startY + 5);
        doc.text(`${stat.alfaCount}`, 149, startY + 5);
        doc.setFont('helvetica', 'bold');
        doc.text(`${stat.totalAbsence} hr`, 160, startY + 5);
        doc.setFont('helvetica', 'normal');
        
        const noteStr = stat.notesList.length > 0 ? stat.notesList[0].substring(0, 18) : '-';
        doc.text(noteStr, 178, startY + 5);

        startY += 7;
      });
    }

    // Total Footer Summary Row
    doc.setLineWidth(0.3);
    doc.line(15, startY, 195, startY);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL KETIDAKHADIRAN BULAN INI:', 32, startY + 6);
    doc.text(`Sakit: ${totalSakit} | Izin: ${totalIzin} | Alfa: ${totalAlfa} | Total: ${totalKeseluruhan} Hari`, 120, startY + 6);
    startY += 15;

    // Signature Area
    if (startY > 240) {
      doc.addPage();
      startY = 30;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Mengetahui,', 25, startY);
    doc.text('Kepala SMK Ekonomika Depok', 25, startY + 5);
    doc.text('......................................................', 25, startY + 25);

    doc.text('Depok, ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 140, startY);
    doc.text('Koordinator Guru Piket', 140, startY + 5);
    doc.text('......................................................', 140, startY + 25);

    doc.save(`Rekap_Absensi_SMK_Ekonomika_${monthLabel}_${selectedYear}.pdf`);
  };

  // EXPORT 3: Google Spreadsheet Ready Format (Copy TSV to Clipboard)
  const handleCopyForGoogleSheets = () => {
    let tsv = `REKAP ABSENSI SISWA BULAN ${monthLabel.toUpperCase()} ${selectedYear} - SMK EKONOMIKA DEPOK\t\t\t\t\t\t\t\t\n`;
    tsv += `Kelas: ${classNameLabel}\t\t\t\t\t\t\t\t\n\n`;
    tsv += `NO\tNIS\tNAMA SISWA\tKELAS\tSAKIT\tIZIN\tALFA\tTOTAL TIDAK MASUK\tCATATAN ALASAN\n`;

    sortedStats.forEach((stat, idx) => {
      const studentObj = students.find(s => s.id === stat.studentId);
      const nis = studentObj ? studentObj.nis : '-';
      const notesClean = stat.notesList.join(' | ');
      tsv += `${idx + 1}\t${nis}\t${stat.studentName}\t${stat.className}\t${stat.sakitCount}\t${stat.izinCount}\t${stat.alfaCount}\t${stat.totalAbsence}\t${notesClean}\n`;
    });

    navigator.clipboard.writeText(tsv).then(() => {
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 3500);
    });
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Header Banner & Multi-format Export Actions */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-blue-800/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4 overflow-hidden max-w-full">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Laporan Rekapitulasi Bulanan
            </h1>
          </div>
          <p className="text-xs text-blue-200 max-w-xl">
            Sistem rekap ketidakhadiran siswa per bulan dengan fitur ekspor instan ke format Excel, dokumen PDF siap cetak, dan Google Spreadsheet.
          </p>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-wrap items-center gap-2.5 bg-white/10 backdrop-blur-md p-2.5 rounded-2xl border border-white/15">
          {/* Month */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-1.5 bg-slate-900 text-white border border-slate-700 rounded-xl text-xs font-bold focus:ring-2 focus:ring-amber-400 cursor-pointer"
          >
            {monthNames.map((m, idx) => (
              <option key={idx} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          {/* Year */}
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-1.5 bg-slate-900 text-white border border-slate-700 rounded-xl text-xs font-bold focus:ring-2 focus:ring-amber-400 cursor-pointer"
          >
            <option value={2026}>2026</option>
            <option value={2027}>2027</option>
          </select>

          {/* Class */}
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="px-3 py-1.5 bg-slate-900 text-white border border-slate-700 rounded-xl text-xs font-bold focus:ring-2 focus:ring-amber-400 cursor-pointer"
          >
            <option value="all">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Export Action Bar (Excel, PDF, Google Spreadsheet) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-black text-slate-800">
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span>Pilih Format Ekspor Laporan ({monthLabel} {selectedYear}):</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Export Excel (.xlsx) */}
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            title="Download file Excel (.xlsx) dengan tabel dan susunan kolom lengkap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          {/* Export PDF */}
          <button
            onClick={handleExportPDF}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            title="Cetak/Simpan Dokumen Laporan Resmi Format PDF"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / PDF</span>
          </button>

          {/* Export Google Spreadsheet */}
          <div className="flex items-center gap-1">
            <button
              onClick={handleCopyForGoogleSheets}
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
              title="Salin data tabel ke Clipboard untuk langsung di-Paste (Ctrl+V) di Google Spreadsheet"
            >
              <Copy className="w-4 h-4" />
              <span>Salin ke Google Spreadsheet</span>
            </button>

            <a
              href="https://sheets.new"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center cursor-pointer"
              title="Buka Google Spreadsheet Baru (sheets.new)"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Copy Notification Alert */}
      {copiedNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-950 font-black text-xs flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Data rekapitulasi berhasil disalin ke Clipboard! Buka Google Spreadsheet (`sheets.new`) lalu tekan <strong>Ctrl + V</strong> untuk menempelkan data.</span>
          </div>
          <a
            href="https://sheets.new"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 flex items-center gap-1"
          >
            <span>Buka Google Sheets</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Stat KPI Cards - 1 Unified Container */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="text-xs font-black uppercase text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            Kumpulan Rekap Ketidakhadiran & Dispensasi Siswa ({monthLabel} {selectedYear})
          </h3>
          <span className="text-[11px] font-bold text-slate-500">
            {classNameLabel}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-amber-50/90 border border-amber-200 p-3 rounded-xl space-y-0.5 text-center">
            <div className="text-[10px] font-extrabold uppercase text-amber-800">Sakit (S)</div>
            <div className="text-xl font-black text-amber-950">{totalSakit} <span className="text-[10px] text-amber-700">Hari</span></div>
          </div>
          <div className="bg-blue-50/90 border border-blue-200 p-3 rounded-xl space-y-0.5 text-center">
            <div className="text-[10px] font-extrabold uppercase text-blue-800">Izin (I)</div>
            <div className="text-xl font-black text-blue-950">{totalIzin} <span className="text-[10px] text-blue-700">Hari</span></div>
          </div>
          <div className="bg-rose-50/90 border border-rose-200 p-3 rounded-xl space-y-0.5 text-center">
            <div className="text-[10px] font-extrabold uppercase text-rose-800">Alfa (A)</div>
            <div className="text-xl font-black text-rose-950">{totalAlfa} <span className="text-[10px] text-rose-700">Hari</span></div>
          </div>
          <div className="bg-purple-50/90 border border-purple-200 p-3 rounded-xl space-y-0.5 text-center">
            <div className="text-[10px] font-extrabold uppercase text-purple-800">Dispen / Izin KBM</div>
            <div className="text-xl font-black text-purple-950">{filteredPermits.length} <span className="text-[10px] text-purple-700">Kali</span></div>
          </div>
          <div className="bg-slate-100 border border-slate-300 p-3 rounded-xl space-y-0.5 text-center col-span-2 sm:col-span-1">
            <div className="text-[10px] font-extrabold uppercase text-slate-700">Akumulasi Total</div>
            <div className="text-xl font-black text-slate-950">{totalKeseluruhan} <span className="text-[10px] text-slate-700">Hari</span></div>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Detail Peringkat Ketidakhadiran Siswa ({monthLabel} {selectedYear})
          </h2>
          <span className="text-xs text-slate-500 font-bold">
            Total {sortedStats.length} Siswa Tersebab Tidak Masuk
          </span>
        </div>

        {sortedStats.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-sm font-extrabold text-slate-700">Tidak Ada Record Ketidakhadiran</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Seluruh siswa tercatat hadir dengan baik atau belum ada laporan absensi pada periode {monthLabel} {selectedYear}.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-800 uppercase text-[11px] font-extrabold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Peringkat</th>
                  <th className="px-4 py-3 whitespace-nowrap">Nama Siswa</th>
                  <th className="px-4 py-3 whitespace-nowrap">Kelas</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Sakit (S)</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Izin (I)</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Alfa (A)</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Total KBM</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Total Tidak Masuk</th>
                  <th className="px-4 py-3 whitespace-nowrap">Ringkasan Alasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {sortedStats.map((stat, idx) => (
                  <tr key={stat.studentId} className={idx < 3 ? 'bg-amber-50/50 hover:bg-amber-100/60 font-bold' : 'hover:bg-slate-50'}>
                    <td className="px-4 py-3 font-black text-slate-500">#{idx + 1}</td>
                    <td className="px-4 py-3 font-black text-slate-900">{stat.studentName}</td>
                    <td className="px-4 py-3 font-extrabold text-blue-900">{stat.className}</td>
                    <td className="px-4 py-3 text-center font-bold text-amber-700">{stat.sakitCount}</td>
                    <td className="px-4 py-3 text-center font-bold text-blue-700">{stat.izinCount}</td>
                    <td className="px-4 py-3 text-center font-bold text-rose-700">{stat.alfaCount}</td>
                    <td className="px-4 py-3 text-center font-bold text-indigo-700">
                      {stat.kbmPermitCount > 0 ? `${stat.kbmPermitCount} Izin` : '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="bg-rose-100 text-rose-950 font-black px-3 py-1 rounded-full text-xs">
                        {stat.totalAbsence} Hari
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate italic">
                      {stat.notesList.length > 0 ? stat.notesList.join('; ') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

