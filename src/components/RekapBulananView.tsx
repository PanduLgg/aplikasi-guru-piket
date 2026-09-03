import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { Student, ClassModel, Teacher, ClassAttendanceDoc, KBMPermit, AbsentTeacher, SchoolProfile } from '../types';
import { Pagination } from './Pagination';
import { getStudentsInClass } from '../utils/classMatching';
import { formatShortDate, formatDayShortDate, formatIndonesianDate } from '../utils/date';

interface RekapBulananViewProps {
  students: Student[];
  classes: ClassModel[];
  teachers?: Teacher[];
  attendance: ClassAttendanceDoc[];
  permits: KBMPermit[];
  absentTeachers?: AbsentTeacher[];
  schoolProfile?: SchoolProfile;
}

export interface StudentMonthlyOccurrence {
  date: string;
  status: 'sakit' | 'izin' | 'alfa';
  note?: string;
}

export interface StudentMonthlyStat {
  studentId: string;
  studentName: string;
  className: string;
  nis: string;
  sakitCount: number;
  izinCount: number;
  alfaCount: number;
  totalAbsence: number;
  kbmPermitCount: number;
  occurrences: StudentMonthlyOccurrence[];
  notesList: string[];
}

export interface TeacherMonthlyStat {
  teacherId?: string;
  teacherName: string;
  subject: string;
  classesList: string[];
  totalDays: number;
  sakitCount: number;
  izinCount: number;
  dinasCount: number;
  alfaCount: number;
  occurrences: {
    id: string;
    date: string;
    reason: string;
    className: string;
    periodRange?: string;
    taskDetail?: string;
    hasReplacementTask: boolean;
  }[];
}

export interface ClassMonthlyStat {
  classId: string;
  className: string;
  grade: string;
  totalStudents: number;
  sakitCount: number;
  izinCount: number;
  alfaCount: number;
  totalAbsence: number;
  daysRecorded: number;
}

export const RekapBulananView: React.FC<RekapBulananViewProps> = ({
  students,
  classes,
  teachers = [],
  attendance,
  permits,
  absentTeachers = [],
  schoolProfile
}) => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1); // 1 - 12
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [activeSubTab, setActiveSubTab] = useState<'siswa' | 'guru' | 'kelas'>('siswa');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const schoolName = schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK';
  const schoolAddress = schoolProfile?.address || 'Jl. Raya Sawangan No. 34, Depok, Jawa Barat';
  const postalCode = schoolProfile?.postalCode ? `Kode Pos ${schoolProfile.postalCode}` : '';
  const schoolPhone = schoolProfile?.phone ? `Telp: ${schoolProfile.phone}` : '';
  const schoolEmail = schoolProfile?.email ? `Email: ${schoolProfile.email}` : '';
  const contactLine = [schoolAddress, postalCode, schoolPhone, schoolEmail].filter(Boolean).join(' | ');
  const city = schoolProfile?.city || 'Depok';
  const headmasterName = schoolProfile?.headmasterName || 'Kepala Sekolah';
  const headmasterNip = schoolProfile?.headmasterNip || '-';

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const monthLabel = monthNames[selectedMonth - 1];
  const classNameLabel = selectedClassId === 'all' 
    ? 'Semua Kelas' 
    : classes.find(c => c.id === selectedClassId)?.name || 'Kelas';

  // Filter attendance docs by month & year & class
  const filteredDocs = useMemo(() => {
    return attendance.filter((doc) => {
      const [y, m] = doc.date.split('-').map(Number);
      const matchDate = y === selectedYear && m === selectedMonth;
      const matchClass = selectedClassId === 'all' || doc.classId === selectedClassId;
      return matchDate && matchClass;
    });
  }, [attendance, selectedYear, selectedMonth, selectedClassId]);

  // Filter permits (Izin KBM) by month & year
  const filteredPermits = useMemo(() => {
    return permits.filter((p) => {
      const [y, m] = p.date.split('-').map(Number);
      return y === selectedYear && m === selectedMonth;
    });
  }, [permits, selectedYear, selectedMonth]);

  // Aggregate statistics per student
  const studentStatsList = useMemo(() => {
    const studentMap: Record<string, StudentMonthlyStat> = {};

    filteredDocs.forEach((doc) => {
      doc.records.forEach((r) => {
        if (!studentMap[r.studentId]) {
          const stObj = students.find(s => s.id === r.studentId);
          studentMap[r.studentId] = {
            studentId: r.studentId,
            studentName: r.studentName || stObj?.name || 'Siswa',
            className: doc.className || stObj?.className || 'Kelas',
            nis: stObj?.nis || '-',
            sakitCount: 0,
            izinCount: 0,
            alfaCount: 0,
            totalAbsence: 0,
            kbmPermitCount: 0,
            occurrences: [],
            notesList: []
          };
        }

        if (r.status === 'sakit') studentMap[r.studentId].sakitCount++;
        if (r.status === 'izin') studentMap[r.studentId].izinCount++;
        if (r.status === 'alfa') studentMap[r.studentId].alfaCount++;
        studentMap[r.studentId].totalAbsence++;

        studentMap[r.studentId].occurrences.push({
          date: doc.date,
          status: r.status,
          note: r.note
        });

        if (r.note && r.note.trim() !== '') {
          studentMap[r.studentId].notesList.push(`${doc.date} (${r.status.toUpperCase()}): ${r.note}`);
        }
      });
    });

    // Add permit counts
    filteredPermits.forEach((p) => {
      if (p.studentId && studentMap[p.studentId]) {
        studentMap[p.studentId].kbmPermitCount++;
      }
    });

    // Sort occurrences by date ascending for each student
    Object.values(studentMap).forEach((st) => {
      st.occurrences.sort((a, b) => a.date.localeCompare(b.date));
    });

    let list = Object.values(studentMap);
    if (searchTerm.trim() && activeSubTab === 'siswa') {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        s => s.studentName.toLowerCase().includes(q) ||
             s.nis.toLowerCase().includes(q) ||
             s.className.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => b.totalAbsence - a.totalAbsence);
  }, [filteredDocs, filteredPermits, students, searchTerm, activeSubTab]);

  // Aggregate teacher stats for selected month
  const filteredTeacherAbsences = useMemo(() => {
    return absentTeachers.filter((item) => {
      if (!item.date) return false;
      const [y, m] = item.date.split('-').map(Number);
      return y === selectedYear && m === selectedMonth;
    });
  }, [absentTeachers, selectedYear, selectedMonth]);

  const teacherMonthlyStatsList = useMemo<TeacherMonthlyStat[]>(() => {
    const map: Record<string, TeacherMonthlyStat> = {};

    filteredTeacherAbsences.forEach((t) => {
      const key = (t.teacherName || 'Guru').trim().toLowerCase();
      if (!map[key]) {
        map[key] = {
          teacherId: t.teacherId,
          teacherName: t.teacherName || 'Guru',
          subject: t.subject || '-',
          classesList: [],
          totalDays: 0,
          sakitCount: 0,
          izinCount: 0,
          dinasCount: 0,
          alfaCount: 0,
          occurrences: []
        };
      }

      if (t.className && !map[key].classesList.includes(t.className)) {
        map[key].classesList.push(t.className);
      }

      const rLower = (t.reason || '').toLowerCase();
      if (rLower.includes('sakit')) map[key].sakitCount++;
      else if (rLower.includes('dinas') || rLower.includes('tugas luar')) map[key].dinasCount++;
      else if (rLower.includes('izin')) map[key].izinCount++;
      else map[key].alfaCount++;

      map[key].totalDays++;

      map[key].occurrences.push({
        id: t.id,
        date: t.date,
        reason: t.reason,
        className: t.className,
        periodRange: t.periodRange,
        taskDetail: t.taskDetail,
        hasReplacementTask: t.hasReplacementTask
      });
    });

    Object.values(map).forEach((item) => {
      item.occurrences.sort((a, b) => a.date.localeCompare(b.date));
    });

    let list = Object.values(map);
    if (searchTerm.trim() && activeSubTab === 'guru') {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        t => t.teacherName.toLowerCase().includes(q) ||
             t.subject.toLowerCase().includes(q) ||
             t.classesList.some(c => c.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => b.totalDays - a.totalDays);
  }, [filteredTeacherAbsences, searchTerm, activeSubTab]);

  // Aggregate monthly stats per class
  const classMonthlyStatsList = useMemo<ClassMonthlyStat[]>(() => {
    const targetClasses = selectedClassId === 'all'
      ? classes
      : classes.filter(c => c.id === selectedClassId);

    return targetClasses.map(cls => {
      const classDocs = filteredDocs.filter(
        d => d.classId === cls.id || d.className.toLowerCase() === cls.name.toLowerCase()
      );

      let sCount = 0;
      let iCount = 0;
      let aCount = 0;
      const datesSet = new Set<string>();

      classDocs.forEach(d => {
        datesSet.add(d.date);
        d.records.forEach(r => {
          if (r.status === 'sakit') sCount++;
          if (r.status === 'izin') iCount++;
          if (r.status === 'alfa') aCount++;
        });
      });

      const classStudents = getStudentsInClass(students, cls);

      return {
        classId: cls.id,
        className: cls.name,
        grade: cls.grade,
        totalStudents: classStudents.length,
        sakitCount: sCount,
        izinCount: iCount,
        alfaCount: aCount,
        totalAbsence: sCount + iCount + aCount,
        daysRecorded: datesSet.size
      };
    }).sort((a, b) => b.totalAbsence - a.totalAbsence);
  }, [classes, selectedClassId, students, filteredDocs]);

  // Pagination State for Monthly Rekap
  const [monthlyPage, setMonthlyPage] = useState(1);
  const [monthlyItemsPerPage, setMonthlyItemsPerPage] = useState(25);

  useEffect(() => {
    setMonthlyPage(1);
  }, [selectedMonth, selectedYear, selectedClassId, searchTerm, activeSubTab]);

  const paginatedStats = useMemo(() => {
    const start = (monthlyPage - 1) * monthlyItemsPerPage;
    return studentStatsList.slice(start, start + monthlyItemsPerPage);
  }, [studentStatsList, monthlyPage, monthlyItemsPerPage]);

  const monthlyTotalPages = Math.max(1, Math.ceil(studentStatsList.length / monthlyItemsPerPage));

  // Summary Totals
  const totalSakit = studentStatsList.reduce((sum, s) => sum + s.sakitCount, 0);
  const totalIzin = studentStatsList.reduce((sum, s) => sum + s.izinCount, 0);
  const totalAlfa = studentStatsList.reduce((sum, s) => sum + s.alfaCount, 0);
  const totalKeseluruhan = totalSakit + totalIzin + totalAlfa;
  const totalGuruAbsenDays = teacherMonthlyStatsList.reduce((sum, t) => sum + t.totalDays, 0);

  // EXPORT 1: Excel (.xlsx)
  const handleExportExcel = () => {
    if (activeSubTab === 'guru') {
      const dataRows = teacherMonthlyStatsList.map((stat, idx) => ({
        'NO': idx + 1,
        'NAMA GURU': stat.teacherName,
        'MATA PELAJARAN': stat.subject,
        'KELAS TERDAMPAK': stat.classesList.join(', '),
        'TOTAL HARI TIDAK HADIR': stat.totalDays,
        'RINCIAN TANGGAL & ALASAN': stat.occurrences.map(o => `${o.date} [${o.reason} | ${o.className || 'Semua'} | ${o.taskDetail ? 'Tugas: ' + o.taskDetail : 'Tanpa Tugas'}]`).join('; ')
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
        { wch: 22 }, // MATA PELAJARAN
        { wch: 25 }, // KELAS
        { wch: 18 }, // TOTAL HARI
        { wch: 60 }  // RINCIAN TANGGAL
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, `Guru ${monthLabel}`);
      XLSX.writeFile(
        workbook,
        `Rekap_Guru_Tidak_Hadir_Bulanan_${monthLabel}_${selectedYear}.xlsx`
      );
      return;
    }

    const dataRows = studentStatsList.map((stat, idx) => ({
      'NO': idx + 1,
      'NIS': stat.nis,
      'NAMA SISWA': stat.studentName,
      'KELAS': stat.className,
      'SAKIT': stat.sakitCount,
      'IZIN': stat.izinCount,
      'ALFA': stat.alfaCount,
      'TOTAL TIDAK MASUK': stat.totalAbsence,
      'RINCIAN TANGGAL & STATUS': stat.occurrences.map(o => `${o.date} [${o.status.toUpperCase()}${o.note ? ': ' + o.note : ''}]`).join('; '),
      'CATATAN ALASAN': stat.notesList.join(' | ')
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
      { wch: 12 }, // NIS
      { wch: 28 }, // NAMA SISWA
      { wch: 12 }, // KELAS
      { wch: 8 },  // SAKIT
      { wch: 8 },  // IZIN
      { wch: 8 },  // ALFA
      { wch: 18 }, // TOTAL
      { wch: 50 }, // RINCIAN TANGGAL
      { wch: 40 }  // CATATAN
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Bulanan');

    XLSX.writeFile(
      workbook,
      `Rekap_Absensi_Bulanan_${monthLabel}_${selectedYear}_${classNameLabel.replace(/\s+/g, '_')}.xlsx`
    );
  };

  // EXPORT 2: PDF Document
  const handleExportPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Header KOP Surat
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
    doc.text(schoolName.toUpperCase(), 105, currentY, { align: 'center' });
    currentY += 5;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('SISTEM INFORMASI REKAPITULASI KETIDAKHADIRAN BULANAN GURU PIKET', 105, currentY, { align: 'center' });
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

    if (activeSubTab === 'guru') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`LAPORAN REKAPITULASI GURU TIDAK HADIR BULAN ${monthLabel.toUpperCase()} ${selectedYear}`, 105, currentY, { align: 'center' });
      currentY += 8;

      let startY = currentY;
      doc.setFillColor(30, 41, 59);
      doc.rect(15, startY, 180, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);

      doc.text('NO', 18, startY + 5.5);
      doc.text('NAMA GURU', 30, startY + 5.5);
      doc.text('MAPEL', 80, startY + 5.5);
      doc.text('HARI', 120, startY + 5.5);
      doc.text('RINCIAN TANGGAL & ALASAN', 135, startY + 5.5);

      startY += 8;
      doc.setTextColor(0, 0, 0);
      doc.setFont('helvetica', 'normal');

      if (teacherMonthlyStatsList.length === 0) {
        doc.text('Tidak ada catatan guru tidak hadir untuk bulan ini.', 105, startY + 10, { align: 'center' });
        startY += 20;
      } else {
        teacherMonthlyStatsList.forEach((stat, idx) => {
          if (startY > 260) {
            doc.addPage();
            startY = 20;
          }
          if (idx % 2 === 1) {
            doc.setFillColor(245, 247, 250);
            doc.rect(15, startY, 180, 7, 'F');
          }
          doc.text(`${idx + 1}`, 18, startY + 5);
          doc.text(stat.teacherName.substring(0, 24), 30, startY + 5);
          doc.text(stat.subject.substring(0, 18), 80, startY + 5);
          doc.setFont('helvetica', 'bold');
          doc.text(`${stat.totalDays} hr`, 120, startY + 5);
          doc.setFont('helvetica', 'normal');
          const dateDetailStr = stat.occurrences.map(o => `${o.date.slice(8)}/${o.date.slice(5, 7)} (${o.reason})`).join(', ');
          doc.text(dateDetailStr.substring(0, 30), 135, startY + 5);
          startY += 7;
        });
      }

      doc.setLineWidth(0.3);
      doc.line(15, startY, 195, startY);
      doc.setFont('helvetica', 'bold');
      doc.text('TOTAL KEJADIAN GURU TIDAK HADIR BULAN INI:', 30, startY + 6);
      doc.text(`${totalGuruAbsenDays} Hari / Sesi`, 130, startY + 6);
      startY += 15;

      // Signatures
      if (startY > 240) {
        doc.addPage();
        startY = 30;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text('Mengetahui,', 25, startY);
      doc.text(`Kepala ${schoolName}`, 25, startY + 5);
      doc.text(headmasterName, 25, startY + 23);
      doc.text(`NIP: ${headmasterNip}`, 25, startY + 28);

      doc.text(`${city}, ` + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 140, startY);
      doc.text('Koordinator Guru Piket', 140, startY + 5);
      doc.text('......................................................', 140, startY + 23);
      doc.text('NIP: -', 140, startY + 28);

      const schoolClean = schoolName.replace(/\s+/g, '_');
      doc.save(`Rekap_Bulanan_Guru_${schoolClean}_${monthLabel}_${selectedYear}.pdf`);
      return;
    }

    // Report Meta Title for Students
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`LAPORAN REKAPITULASI ABSENSI BULAN ${monthLabel.toUpperCase()} ${selectedYear}`, 105, currentY, { align: 'center' });
    currentY += 6;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Filter Kelas: ${classNameLabel}`, 15, currentY);
    doc.text(`Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, 195, currentY, { align: 'right' });
    currentY += 6;

    // Table Header
    let startY = currentY;
    doc.setFillColor(30, 41, 59);
    doc.rect(15, startY, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);

    doc.text('NO', 18, startY + 5.5);
    doc.text('NAMA SISWA', 30, startY + 5.5);
    doc.text('KELAS', 75, startY + 5.5);
    doc.text('S', 100, startY + 5.5);
    doc.text('I', 110, startY + 5.5);
    doc.text('A', 120, startY + 5.5);
    doc.text('TOTAL', 130, startY + 5.5);
    doc.text('TANGGAL TIDAK HADIR', 145, startY + 5.5);

    startY += 8;
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');

    if (studentStatsList.length === 0) {
      doc.text('Tidak ada data rekapitulasi untuk bulan dan kelas ini.', 105, startY + 10, { align: 'center' });
      startY += 20;
    } else {
      studentStatsList.forEach((stat, idx) => {
        if (startY > 260) {
          doc.addPage();
          startY = 20;
        }

        if (idx % 2 === 1) {
          doc.setFillColor(245, 247, 250);
          doc.rect(15, startY, 180, 7, 'F');
        }

        doc.text(`${idx + 1}`, 18, startY + 5);
        doc.text(stat.studentName.substring(0, 22), 30, startY + 5);
        doc.text(stat.className.substring(0, 10), 75, startY + 5);
        doc.text(`${stat.sakitCount}`, 101, startY + 5);
        doc.text(`${stat.izinCount}`, 111, startY + 5);
        doc.text(`${stat.alfaCount}`, 121, startY + 5);
        doc.setFont('helvetica', 'bold');
        doc.text(`${stat.totalAbsence} hr`, 130, startY + 5);
        doc.setFont('helvetica', 'normal');
        
        const dateDetailStr = stat.occurrences.map(o => `${o.date.slice(8)}/${o.date.slice(5, 7)}(${o.status[0].toUpperCase()})`).join(', ');
        doc.text(dateDetailStr.substring(0, 26), 145, startY + 5);

        startY += 7;
      });
    }

    // Total Footer Summary Row
    doc.setLineWidth(0.3);
    doc.line(15, startY, 195, startY);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL KETIDAKHADIRAN BULAN INI:', 30, startY + 6);
    doc.text(`Sakit: ${totalSakit} | Izin: ${totalIzin} | Alfa: ${totalAlfa} | Total: ${totalKeseluruhan} Hari`, 110, startY + 6);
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
    doc.text(headmasterName, 25, startY + 23);
    doc.text(`NIP: ${headmasterNip}`, 25, startY + 28);

    doc.text(`${city}, ` + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 140, startY);
    doc.text('Koordinator Guru Piket', 140, startY + 5);
    doc.text('......................................................', 140, startY + 23);
    doc.text('NIP: -', 140, startY + 28);

    const schoolClean = schoolName.replace(/\s+/g, '_');
    doc.save(`Rekap_Absensi_Bulanan_${schoolClean}_${monthLabel}_${selectedYear}.pdf`);
  };

  // EXPORT 3: TSV Clipboard
  const handleCopyForGoogleSheets = () => {
    if (activeSubTab === 'guru') {
      let tsv = `REKAP GURU TIDAK HADIR BULAN ${monthLabel.toUpperCase()} ${selectedYear} - ${schoolName.toUpperCase()}\t\t\t\t\t\n\n`;
      tsv += `NO\tNAMA GURU\tMAPEL\tKELAS\tTOTAL HARI\tRINCIAN TANGGAL & ALASAN\n`;
      teacherMonthlyStatsList.forEach((stat, idx) => {
        const datesDetail = stat.occurrences.map(o => `${o.date} (${o.reason} | ${o.className || 'Semua'} | ${o.taskDetail || 'Tanpa Tugas'})`).join('; ');
        tsv += `${idx + 1}\t${stat.teacherName}\t${stat.subject}\t${stat.classesList.join(', ')}\t${stat.totalDays}\t${datesDetail}\n`;
      });
      navigator.clipboard.writeText(tsv).then(() => {
        setCopiedNotice(true);
        setTimeout(() => setCopiedNotice(false), 3500);
      });
      return;
    }

    let tsv = `REKAP ABSENSI SISWA BULAN ${monthLabel.toUpperCase()} ${selectedYear} - ${schoolName.toUpperCase()}\t\t\t\t\t\t\t\t\t\n`;
    tsv += `Kelas: ${classNameLabel}\t\t\t\t\t\t\t\t\t\n\n`;
    tsv += `NO\tNIS\tNAMA SISWA\tKELAS\tSAKIT\tIZIN\tALFA\tTOTAL TIDAK MASUK\tTANGGAL RINCIAN\tCATATAN ALASAN\n`;

    studentStatsList.forEach((stat, idx) => {
      const datesDetail = stat.occurrences.map(o => `${o.date} (${o.status.toUpperCase()}${o.note ? ': ' + o.note : ''})`).join('; ');
      tsv += `${idx + 1}\t${stat.nis}\t${stat.studentName}\t${stat.className}\t${stat.sakitCount}\t${stat.izinCount}\t${stat.alfaCount}\t${stat.totalAbsence}\t${datesDetail}\t${stat.notesList.join(' | ')}\n`;
    });

    navigator.clipboard.writeText(tsv).then(() => {
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 3500);
    });
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 border border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-amber-400 block">
            {schoolName} • REKAPITULASI BULANAN
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Laporan Rekapitulasi Bulanan
          </h1>
          <p className="text-xs text-slate-300 max-w-xl">
            Menampilkan seluruh rekapitulasi ketidakhadiran siswa dan guru dalam 1 bulan penuh secara detail per tanggal dari database realtime.
          </p>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-800/90 p-2.5 rounded-xl border border-slate-700">
          {/* Month */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-1.5 bg-slate-900 text-white border border-slate-700 rounded-lg text-xs font-bold cursor-pointer"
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
            className="px-3 py-1.5 bg-slate-900 text-white border border-slate-700 rounded-lg text-xs font-bold cursor-pointer"
          >
            <option value={2026}>2026</option>
            <option value={2027}>2027</option>
          </select>

          {/* Class (only active when in student tab) */}
          {activeSubTab !== 'guru' && (
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="px-3 py-1.5 bg-slate-900 text-white border border-slate-700 rounded-lg text-xs font-bold cursor-pointer"
            >
              <option value="all">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Export Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs font-bold text-slate-800">
          Ekspor Laporan {activeSubTab === 'guru' ? 'Guru Tidak Hadir' : 'Siswa'} ({monthLabel} {selectedYear}):
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-xs"
            title="Download file Excel (.xlsx) dengan tanggal detail"
          >
            Ekspor Excel (.xlsx)
          </button>

          <button
            onClick={handleExportPDF}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-xs"
            title="Cetak Dokumen Laporan Bulanan Format PDF"
          >
            Cetak / PDF
          </button>

          <button
            onClick={handleCopyForGoogleSheets}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all border border-slate-300 cursor-pointer"
            title="Salin data tabel bulanan ke Clipboard"
          >
            Salin ke Sheets
          </button>
        </div>
      </div>

      {/* Copy Notification Alert */}
      {copiedNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-950 font-bold text-xs shadow-xs">
          Data rekapitulasi bulanan dengan tanggal detail berhasil disalin ke Clipboard! Tekan <strong>Ctrl + V</strong> di Google Spreadsheet.
        </div>
      )}

      {/* Stat KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 block">Sakit (S)</span>
          <div className="text-2xl font-black font-mono text-amber-950">{totalSakit} <span className="text-xs font-sans text-amber-800 font-normal">Hari</span></div>
        </div>
        <div className="bg-sky-50 p-3.5 rounded-2xl border border-sky-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-900 block">Izin (I)</span>
          <div className="text-2xl font-black font-mono text-sky-950">{totalIzin} <span className="text-xs font-sans text-sky-800 font-normal">Hari</span></div>
        </div>
        <div className="bg-rose-50 p-3.5 rounded-2xl border border-rose-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-900 block">Alfa (A)</span>
          <div className="text-2xl font-black font-mono text-rose-950">{totalAlfa} <span className="text-xs font-sans text-rose-800 font-normal">Hari</span></div>
        </div>
        <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 block">Total Siswa Absen</span>
          <div className="text-2xl font-black font-mono text-slate-900">{totalKeseluruhan} <span className="text-xs font-sans text-slate-600 font-normal">Hari</span></div>
        </div>
        <div className="bg-purple-50 p-3.5 rounded-2xl border border-purple-200 shadow-2xs space-y-1 col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-900 block">Guru Tidak Hadir</span>
          <div className="text-2xl font-black font-mono text-purple-950">{totalGuruAbsenDays} <span className="text-xs font-sans text-purple-800 font-normal">Sesi</span></div>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab('siswa')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeSubTab === 'siswa'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Detail Per Siswa ({studentStatsList.length})
        </button>

        <button
          onClick={() => setActiveSubTab('guru')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeSubTab === 'guru'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Guru Tidak Hadir ({teacherMonthlyStatsList.length})
        </button>

        <button
          onClick={() => setActiveSubTab('kelas')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeSubTab === 'kelas'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Rekap Per Kelas ({classMonthlyStatsList.length})
        </button>
      </div>

      {/* VIEW 1: REKAP SISWA */}
      {activeSubTab === 'siswa' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
                Rincian Tanggal Ketidakhadiran Siswa ({monthLabel} {selectedYear})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Akumulasi seluruh siswa yang memiliki catatan ketidakhadiran beserta rincian tanggal dan status.
              </p>
            </div>

            <div className="w-full sm:w-64">
              <input
                type="text"
                placeholder="Cari siswa, NIS, kelas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {studentStatsList.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-1">
              <div className="text-xs font-bold text-slate-700">Tidak Ada Rekam Ketidakhadiran</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Seluruh siswa tercatat hadir pada bulan {monthLabel} {selectedYear}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-3 whitespace-nowrap">No</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">NIS</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">Nama Siswa</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">Kelas</th>
                      <th className="px-3.5 py-3 text-center whitespace-nowrap">S</th>
                      <th className="px-3.5 py-3 text-center whitespace-nowrap">I</th>
                      <th className="px-3.5 py-3 text-center whitespace-nowrap">A</th>
                      <th className="px-3.5 py-3 text-center whitespace-nowrap">Total</th>
                      <th className="px-3.5 py-3 whitespace-nowrap">Rincian Tanggal Tidak Hadir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {paginatedStats.map((stat, idx) => {
                      const globalIndex = (monthlyPage - 1) * monthlyItemsPerPage + idx;
                      return (
                        <tr key={stat.studentId} className="hover:bg-slate-50">
                          <td className="px-3.5 py-3 font-bold text-slate-500">{globalIndex + 1}</td>
                          <td className="px-3.5 py-3 text-slate-600 font-mono text-xs">{stat.nis}</td>
                          <td className="px-3.5 py-3 font-bold text-slate-900">{stat.studentName}</td>
                          <td className="px-3.5 py-3 font-bold text-slate-800">{stat.className}</td>
                          <td className="px-3.5 py-3 text-center font-bold text-amber-700 font-mono">{stat.sakitCount}</td>
                          <td className="px-3.5 py-3 text-center font-bold text-sky-700 font-mono">{stat.izinCount}</td>
                          <td className="px-3.5 py-3 text-center font-bold text-rose-700 font-mono">{stat.alfaCount}</td>
                          <td className="px-3.5 py-3 text-center">
                            <span className="bg-slate-100 text-slate-900 font-black font-mono px-2 py-0.5 rounded-lg text-xs">
                              {stat.totalAbsence} hr
                            </span>
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="flex flex-wrap gap-1.5 max-w-xl">
                              {stat.occurrences.map((occ, oIdx) => (
                                <span
                                  key={oIdx}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border ${
                                    occ.status === 'sakit'
                                      ? 'bg-amber-50 text-amber-950 border-amber-200'
                                      : occ.status === 'izin'
                                      ? 'bg-sky-50 text-sky-950 border-sky-200'
                                      : 'bg-rose-50 text-rose-950 border-rose-200'
                                  }`}
                                  title={occ.note ? `Keterangan: ${occ.note}` : undefined}
                                >
                                  <span>{formatDayShortDate(occ.date)}</span>
                                  <span className="font-sans font-black uppercase text-[10px]">
                                    [{occ.status[0].toUpperCase()}]
                                  </span>
                                  {occ.note && (
                                    <span className="font-sans font-medium text-[10px] text-slate-600 truncate max-w-[120px]">
                                      ({occ.note})
                                    </span>
                                  )}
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
                currentPage={monthlyPage}
                totalPages={monthlyTotalPages}
                totalItems={studentStatsList.length}
                itemsPerPage={monthlyItemsPerPage}
                onPageChange={setMonthlyPage}
                onItemsPerPageChange={(newVal) => {
                  setMonthlyItemsPerPage(newVal);
                  setMonthlyPage(1);
                }}
                itemLabel="siswa"
              />
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: REKAP GURU BULANAN */}
      {activeSubTab === 'guru' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
                Daftar Guru Tidak Hadir Bulan {monthLabel} {selectedYear}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Akumulasi seluruh guru yang berhalangan hadir pada bulan ini beserta tanggal dan keterangan tugas.
              </p>
            </div>

            <div className="w-full sm:w-64">
              <input
                type="text"
                placeholder="Cari guru / mapel..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {teacherMonthlyStatsList.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-1">
              <div className="text-xs font-bold text-slate-700">Alhamdulillah, Tidak Ada Guru Absen</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Seluruh guru hadir mengajar secara penuh pada bulan {monthLabel} {selectedYear}.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-3.5 py-3 whitespace-nowrap">No</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Nama Guru</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Mata Pelajaran</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Kelas Target</th>
                    <th className="px-3.5 py-3 text-center whitespace-nowrap">Total Hari</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Rincian Tanggal & Alasan</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Tugas Pengganti Siswa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {teacherMonthlyStatsList.map((stat, idx) => (
                    <tr key={stat.teacherName + idx} className="hover:bg-slate-50">
                      <td className="px-3.5 py-3 font-bold text-slate-500">{idx + 1}</td>
                      <td className="px-3.5 py-3 font-bold text-slate-900">{stat.teacherName}</td>
                      <td className="px-3.5 py-3 text-slate-700">{stat.subject}</td>
                      <td className="px-3.5 py-3">
                        <div className="flex flex-wrap gap-1">
                          {stat.classesList.length > 0 ? (
                            stat.classesList.map((c, cIdx) => (
                              <span key={cIdx} className="px-2 py-0.5 bg-blue-50 text-blue-900 border border-blue-200 rounded-md text-[11px] font-bold">
                                {c}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 italic">Semua</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-center">
                        <span className="bg-rose-50 text-rose-900 border border-rose-200 font-black font-mono px-2 py-0.5 rounded-lg text-xs">
                          {stat.totalDays} Hari
                        </span>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="flex flex-wrap gap-1.5 max-w-md">
                          {stat.occurrences.map((occ, oIdx) => (
                            <span
                              key={oIdx}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                occ.reason === 'Sakit'
                                  ? 'bg-amber-50 text-amber-900 border-amber-200'
                                  : occ.reason === 'Izin'
                                  ? 'bg-blue-50 text-blue-900 border-blue-200'
                                  : occ.reason.includes('Dinas') || occ.reason.includes('Tugas Luar')
                                  ? 'bg-purple-50 text-purple-900 border-purple-200'
                                  : 'bg-rose-50 text-rose-900 border-rose-200'
                              }`}
                            >
                              <span>{formatDayShortDate(occ.date)}</span>
                              <span>• {occ.reason}</span>
                              {occ.periodRange && <span className="font-mono text-[10px] text-slate-600">({occ.periodRange})</span>}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 max-w-xs">
                        <div className="space-y-1">
                          {stat.occurrences.map((occ, oIdx) => (
                            <div key={oIdx} className="text-[11px] text-slate-700 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                              <span className="font-mono font-bold text-[10px] text-slate-500 mr-1">{occ.date.slice(5)}:</span>
                              <span>{occ.taskDetail || (occ.hasReplacementTask ? 'Ada tugas mandiri' : 'Tidak ada tugas')}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: REKAP KELAS BULANAN */}
      {activeSubTab === 'kelas' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">
              Rekapitulasi Ketidakhadiran Per Kelas Bulan {monthLabel} {selectedYear}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Akumulasi ketidakhadiran siswa dan jumlah hari absensi tercatat di setiap rombel.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-3.5 py-3 whitespace-nowrap">No</th>
                  <th className="px-3.5 py-3 whitespace-nowrap">Nama Kelas</th>
                  <th className="px-3.5 py-3 whitespace-nowrap">Tingkat</th>
                  <th className="px-3.5 py-3 text-center whitespace-nowrap">Total Siswa</th>
                  <th className="px-3.5 py-3 text-center whitespace-nowrap">S</th>
                  <th className="px-3.5 py-3 text-center whitespace-nowrap">I</th>
                  <th className="px-3.5 py-3 text-center whitespace-nowrap">A</th>
                  <th className="px-3.5 py-3 text-center whitespace-nowrap">Total Ketidakhadiran</th>
                  <th className="px-3.5 py-3 text-center whitespace-nowrap">Hari Tercatat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {classMonthlyStatsList.map((cls, idx) => (
                  <tr key={cls.classId} className="hover:bg-slate-50">
                    <td className="px-3.5 py-3 font-bold text-slate-500">{idx + 1}</td>
                    <td className="px-3.5 py-3 font-bold text-slate-900">{cls.className}</td>
                    <td className="px-3.5 py-3">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-800 text-[10px] font-bold rounded-md">
                        {cls.grade}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-center font-bold text-slate-700 font-mono">{cls.totalStudents} Siswa</td>
                    <td className="px-3.5 py-3 text-center font-bold text-amber-700 font-mono">{cls.sakitCount}</td>
                    <td className="px-3.5 py-3 text-center font-bold text-sky-700 font-mono">{cls.izinCount}</td>
                    <td className="px-3.5 py-3 text-center font-bold text-rose-700 font-mono">{cls.alfaCount}</td>
                    <td className="px-3.5 py-3 text-center">
                      <span className={`font-mono font-bold px-2 py-0.5 rounded-lg text-xs ${
                        cls.totalAbsence > 0 ? 'bg-rose-50 text-rose-900 border border-rose-200' : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      }`}>
                        {cls.totalAbsence} Kasus
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-center font-bold text-slate-600 font-mono">
                      {cls.daysRecorded} Hari
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
