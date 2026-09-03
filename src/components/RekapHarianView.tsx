import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Plus, 
  UserX, 
  BookOpen, 
  Trash2, 
  Edit3, 
  X, 
  Search, 
  ArrowRight, 
  Calendar, 
  ClipboardList, 
  FileSpreadsheet, 
  Printer, 
  Copy, 
  ExternalLink, 
  Database, 
  RefreshCw, 
  Sparkles,
  Lock
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { Student, ClassModel, Teacher, ClassAttendanceDoc, KBMPermit, AbsentTeacher, PiketScheduleDay, UserAccount, SchoolProfile } from '../types';
import { addAbsentTeacher, updateAbsentTeacher, deleteAbsentTeacher } from '../lib/firebase';

import { TabType } from './Navbar';
import { useTodayDate, formatIndonesianDate, getTodayDayKey } from '../utils/date';
import { Pagination } from './Pagination';

interface RekapHarianViewProps {
  students: Student[];
  classes: ClassModel[];
  teachers: Teacher[];
  attendance: ClassAttendanceDoc[];
  permits?: KBMPermit[];
  absentTeachers: AbsentTeacher[];
  piketSchedule?: Record<string, PiketScheduleDay>;
  currentUser?: UserAccount | null;
  setActiveTab: (tab: TabType, targetClassId?: string, targetDate?: string) => void;
  schoolProfile?: SchoolProfile;
}

export const RekapHarianView: React.FC<RekapHarianViewProps> = ({
  students,
  classes,
  teachers,
  attendance,
  permits = [],
  absentTeachers,
  piketSchedule,
  currentUser,
  setActiveTab,
  schoolProfile
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'siswa_absen' | 'status_kelas' | 'guru_absen'>('siswa_absen');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'sakit' | 'izin' | 'alfa' | 'dispen'>('all');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const todayStr = useTodayDate();
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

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

  // Form state for Guru Tidak Hadir
  const [showTeacherForm, setShowTeacherForm] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [dutyDate, setDutyDate] = useState<string>(selectedDate);
  const [selectedTeacherName, setSelectedTeacherName] = useState('');
  const [subject, setSubject] = useState('');
  const [affectedClass, setAffectedClass] = useState('');
  const [periodRange, setPeriodRange] = useState('Jam 1 - 4');
  const [reason, setReason] = useState('');
  const [hasReplacementTask, setHasReplacementTask] = useState(true);
  const [taskDetail, setTaskDetail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenAddTeacherForm = () => {
    setEditingTeacherId(null);
    setDutyDate(selectedDate);
    setSelectedTeacherName('');
    setSubject('');
    setAffectedClass('');
    setPeriodRange('Jam 1 - 4');
    setReason('');
    setHasReplacementTask(true);
    setTaskDetail('');
    setShowTeacherForm(true);
  };

  const handleOpenEditTeacherForm = (item: AbsentTeacher) => {
    setEditingTeacherId(item.id);
    setDutyDate(item.date || selectedDate);
    setSelectedTeacherName(item.teacherName);
    setSubject(item.subject);
    setAffectedClass(item.className);
    setPeriodRange(item.periodRange || 'Jam 1 - 4');
    setReason(item.reason);
    setHasReplacementTask(item.hasReplacementTask);
    setTaskDetail(item.taskDetail || '');
    setShowTeacherForm(true);
  };


  // Sync form dutyDate when selectedDate changes
  useEffect(() => {
    setDutyDate(selectedDate);
  }, [selectedDate]);

  // Selected date's attendance docs & permits
  const activeAttendanceDocs = attendance.filter((a) => a.date === selectedDate);
  const activePermits = permits.filter((p) => p.date === selectedDate);

  // Map of non-present / dispen students for selectedDate
  interface NonPresentStudentItem {
    studentId: string;
    studentName: string;
    className: string;
    status: 'sakit' | 'izin' | 'alfa' | 'dispen';
    note?: string;
    date: string;
  }

  const nonPresentList: NonPresentStudentItem[] = [];
  activeAttendanceDocs.forEach((doc) => {
    doc.records.forEach((r) => {
      nonPresentList.push({
        studentId: r.studentId,
        studentName: r.studentName,
        className: doc.className,
        status: r.status,
        note: r.note,
        date: doc.date || selectedDate
      });
    });
  });

  // Add Dispen / Izin KBM to the same container list
  activePermits.forEach((p) => {
    nonPresentList.push({
      studentId: p.studentId || p.id,
      studentName: p.studentName,
      className: p.className,
      status: 'dispen',
      note: `Izin KBM (${p.type === 'dispen' ? 'Dispensasi' : p.type === 'pulang' ? 'Izin Pulang' : 'Keluar Sebentar'}): ${p.reason} [Keluar: ${p.timeOut}]`,
      date: p.date || selectedDate
    });
  });

  // Filtered non-present students
  const filteredNonPresent = nonPresentList.filter((item) => {
    const matchSearch = item.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        item.className.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchSearch && matchStatus;
  });

  // Pagination State for Rekap Student List
  const [rekapStudentPage, setRekapStudentPage] = useState(1);
  const [rekapStudentItemsPerPage, setRekapStudentItemsPerPage] = useState(25);

  useEffect(() => {
    setRekapStudentPage(1);
  }, [selectedDate, searchTerm, statusFilter]);

  const paginatedNonPresent = React.useMemo(() => {
    const start = (rekapStudentPage - 1) * rekapStudentItemsPerPage;
    return filteredNonPresent.slice(start, start + rekapStudentItemsPerPage);
  }, [filteredNonPresent, rekapStudentPage, rekapStudentItemsPerPage]);

  const rekapStudentTotalPages = Math.max(1, Math.ceil(filteredNonPresent.length / rekapStudentItemsPerPage));

  // Class Attendance status
  const classesAbsenceMap: Record<string, ClassAttendanceDoc> = {};
  activeAttendanceDocs.forEach((doc) => {
    classesAbsenceMap[doc.classId] = doc;
  });

  const activeAbsentTeachers = absentTeachers.filter((t) => t.date === selectedDate);

  // Get Duty Teachers for selectedDate day of week
  const selectedDateObj = new Date(selectedDate);
  const dayKey = getTodayDayKey(isNaN(selectedDateObj.getTime()) ? new Date() : selectedDateObj);
  const todayPiketInfo = piketSchedule ? piketSchedule[dayKey] : undefined;
  const dutyTeachersList = todayPiketInfo?.teachers || [];

  // Handle Teacher Form submit
  const handleTeacherSelect = (teacherName: string) => {
    setSelectedTeacherName(teacherName);
    const found = teachers.find((t) => t.name === teacherName);
    if (found) {
      setSubject(found.subject);
    }
  };

  const handleSaveAbsentTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherName || !subject || !affectedClass || !reason) {
      alert('Mohon lengkapi semua kolom form guru tidak hadir');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingTeacherId) {
        await updateAbsentTeacher(editingTeacherId, {
          date: dutyDate || selectedDate,
          teacherName: selectedTeacherName,
          subject,
          className: affectedClass,
          periodRange,
          reason,
          hasReplacementTask,
          taskDetail: hasReplacementTask ? taskDetail : 'Tidak ada tugas'
        });
      } else {
        await addAbsentTeacher({
          date: dutyDate || selectedDate,
          teacherName: selectedTeacherName,
          subject,
          className: affectedClass,
          periodRange,
          reason,
          hasReplacementTask,
          taskDetail: hasReplacementTask ? taskDetail : 'Tidak ada tugas'
        });
      }

      // Reset form
      setShowTeacherForm(false);
      setEditingTeacherId(null);
      setSelectedTeacherName('');
      setSubject('');
      setAffectedClass('');
      setReason('');
      setTaskDetail('');
    } catch (err) {
      console.error('Error saving absent teacher:', err);
      alert('Gagal menyimpan data guru tidak hadir');
    } finally {
      setIsSubmitting(false);
    }

  };

  const handleDeleteAbsentTeacher = async (id: string) => {
    if (confirm('Hapus catatan guru tidak hadir ini?')) {
      await deleteAbsentTeacher(id);
    }
  };

  // EXPORT 1: EXCEL (.xlsx)
  const handleExportExcel = () => {
    const dateFormatted = formatIndonesianDate(selectedDate);

    // Sheet 1: Siswa Tidak Masuk
    const studentRows = nonPresentList.map((item, idx) => {
      const studentObj = students.find(s => s.id === item.studentId);
      return {
        'NO': idx + 1,
        'TANGGAL': item.date,
        'NIS': studentObj ? studentObj.nis : '-',
        'NAMA SISWA': item.studentName,
        'KELAS': item.className,
        'STATUS': item.status.toUpperCase(),
        'KETERANGAN / ALASAN': item.note || '-'
      };
    });

    // Sheet 2: Guru Tidak Hadir
    const teacherRows = activeAbsentTeachers.map((t, idx) => {
      return {
        'NO': idx + 1,
        'TANGGAL': t.date,
        'NAMA GURU': t.teacherName,
        'MATA PELAJARAN': t.subject,
        'KELAS TERDAMPAK': t.className,
        'JAM PELAJARAN': t.periodRange || 'Jam 1 - 4',
        'ALASAN BERHALANGAN': t.reason,
        'ADA TUGAS PENGGANTI': t.hasReplacementTask ? 'YA' : 'TIDAK',
        'DETAIL TUGAS': t.taskDetail || '-'
      };
    });

    // Sheet 3: Status Absensi Kelas
    const classRows = classes.map((c, idx) => {
      const doc = classesAbsenceMap[c.id];
      return {
        'NO': idx + 1,
        'NAMA KELAS': c.name,
        'STATUS ABSENSI': doc ? 'SUDAH DIABSEN' : 'BELUM DIABSEN',
        'JUMLAH SISWA TIDAK HADIR': doc ? doc.records.length : 0
      };
    });

    const workbook = XLSX.utils.book_new();

    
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
      [`LAPORAN REKAPITULASI HARIAN ${dateFormatted}`]
    ].filter(row => row[0] !== '');

    const createSheetWithKop = (data) => {
      const ws = XLSX.utils.json_to_sheet([]);
      XLSX.utils.sheet_add_aoa(ws, kopRows, { origin: 'A1' });
      XLSX.utils.sheet_add_json(ws, data, { origin: 'A' + (kopRows.length + 2), skipHeader: false });
      return ws;
    };

    const wsStudents = createSheetWithKop(studentRows.length > 0 ? studentRows : [{ 'STATUS': 'Tidak ada siswa tidak hadir' }]);
    const wsTeachers = createSheetWithKop(teacherRows.length > 0 ? teacherRows : [{ 'STATUS': 'Tidak ada guru tidak hadir' }]);
    const wsClasses = createSheetWithKop(classRows);

    wsStudents['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 12 }, { wch: 28 }, { wch: 12 }, { wch: 12 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(workbook, wsStudents, 'Siswa Tidak Masuk');

    
    wsTeachers['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 28 }, { wch: 22 }, { wch: 14 }, { wch: 15 }, { wch: 20 }, { wch: 12 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(workbook, wsTeachers, 'Guru Tidak Hadir');

    
    wsClasses['!cols'] = [{ wch: 5 }, { wch: 15 }, { wch: 20 }, { wch: 25 }];
    XLSX.utils.book_append_sheet(workbook, wsClasses, 'Status Presensi Kelas');

    const schoolClean = (schoolProfile?.schoolName || 'SMK_Ekonomika').replace(/\s+/g, '_');
    XLSX.writeFile(
      workbook,
      `Rekap_Harian_Piket_${schoolClean}_${selectedDate}.xlsx`
    );
  };

  // EXPORT 2: PDF Document
  const handleExportPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const dateFormatted = formatIndonesianDate(selectedDate);
    const schoolName = (schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK').toUpperCase();
    const schoolAddress = schoolProfile?.address || 'Jl. Raya Sawangan No. 34, Depok, Jawa Barat';
    const postalCode = schoolProfile?.postalCode ? `Kode Pos ${schoolProfile.postalCode}` : '';
    const schoolPhone = schoolProfile?.phone ? `Telp: ${schoolProfile.phone}` : '';
    const schoolEmail = schoolProfile?.email ? `Email: ${schoolProfile.email}` : '';
    const contactLine = [schoolAddress, postalCode, schoolPhone, schoolEmail].filter(Boolean).join(' | ');
    const city = schoolProfile?.city || 'Depok';
    const headmasterName = schoolProfile?.headmasterName || 'Kepala Sekolah';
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

    // Header KOP Surat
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
    doc.text('LAPORAN REKAPITULASI HARIAN GURU PIKET', 105, currentY, { align: 'center' });
    currentY += 5;
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(contactLine.substring(0, 110), 105, currentY, { align: 'center' });
    currentY += 3;

    doc.setLineWidth(0.5);
    doc.line(15, currentY, 195, currentY);
    doc.setLineWidth(0.2);
    doc.line(15, currentY + 1, 195, currentY + 1);
    currentY += 6;

    // Meta Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`REKAPITULASI PIKET HARI: ${dateFormatted.toUpperCase()}`, 105, currentY, { align: 'center' });
    currentY += 7;

    let startY = currentY;

    // Section 0: Petugas Piket Hari Ini
    if (dutyTeachersList.length > 0) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text(`PETUGAS GURU PIKET (${dayKey}):`, 15, startY);
      doc.setFont('helvetica', 'normal');
      doc.text(dutyTeachersList.join(', '), 68, startY);
      startY += 7;
    }

    // Section 1: Siswa Tidak Masuk
    doc.setFillColor(30, 58, 138); // Dark blue
    doc.rect(15, startY, 180, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('I. DAFTAR SISWA TIDAK MASUK & DISPENSASI', 18, startY + 5);

    startY += 8;
    doc.setFillColor(240, 243, 250);
    doc.rect(15, startY, 180, 6, 'F');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(8);
    doc.text('NO', 18, startY + 4.5);
    doc.text('NAMA SISWA', 30, startY + 4.5);
    doc.text('KELAS', 85, startY + 4.5);
    doc.text('STATUS', 115, startY + 4.5);
    doc.text('KETERANGAN / ALASAN', 140, startY + 4.5);

    startY += 6;
    doc.setFont('helvetica', 'normal');

    if (nonPresentList.length === 0) {
      doc.text('Seluruh siswa tercatat hadir / belum ada laporan ketidakhadiran.', 18, startY + 5);
      startY += 8;
    } else {
      nonPresentList.forEach((item, idx) => {
        if (startY > 260) {
          doc.addPage();
          startY = 20;
        }

        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(15, startY, 180, 6, 'F');
        }

        doc.text(`${idx + 1}`, 18, startY + 4.5);
        doc.text(item.studentName.substring(0, 26), 30, startY + 4.5);
        doc.text(item.className.substring(0, 12), 85, startY + 4.5);
        doc.setFont('helvetica', 'bold');
        doc.text(item.status.toUpperCase(), 115, startY + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.text((item.note || '-').substring(0, 32), 140, startY + 4.5);

        startY += 6;
      });
    }

    startY += 4;

    // Section 2: Guru Tidak Hadir
    if (startY > 230) {
      doc.addPage();
      startY = 20;
    }

    doc.setFillColor(120, 53, 15); // Amber dark
    doc.rect(15, startY, 180, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('II. CATATAN GURU TIDAK HADIR & TUGAS PENGGANTI', 18, startY + 5);

    startY += 8;
    doc.setFillColor(254, 243, 199);
    doc.rect(15, startY, 180, 6, 'F');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(8);
    doc.text('NO', 18, startY + 4.5);
    doc.text('NAMA GURU', 30, startY + 4.5);
    doc.text('MAPEL', 80, startY + 4.5);
    doc.text('KELAS', 115, startY + 4.5);
    doc.text('ALASAN', 135, startY + 4.5);
    doc.text('TUGAS PENGGANTI', 160, startY + 4.5);

    startY += 6;
    doc.setFont('helvetica', 'normal');

    if (activeAbsentTeachers.length === 0) {
      doc.text('Semua guru mengajar / hadir pada tanggal ini.', 18, startY + 5);
      startY += 8;
    } else {
      activeAbsentTeachers.forEach((t, idx) => {
        if (startY > 260) {
          doc.addPage();
          startY = 20;
        }

        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(15, startY, 180, 6, 'F');
        }

        doc.text(`${idx + 1}`, 18, startY + 4.5);
        doc.text(t.teacherName.substring(0, 24), 30, startY + 4.5);
        doc.text(t.subject.substring(0, 16), 80, startY + 4.5);
        doc.text(t.className.substring(0, 10), 115, startY + 4.5);
        doc.text(t.reason.substring(0, 12), 135, startY + 4.5);
        const taskStr = t.hasReplacementTask ? (t.taskDetail || 'Ada tugas').substring(0, 18) : 'Tidak ada';
        doc.text(taskStr, 160, startY + 4.5);

        startY += 6;
      });
    }

    startY += 10;

    // Signatures Area
    if (startY > 230) {
      doc.addPage();
      startY = 30;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Mengetahui,', 25, startY);
    doc.text(`Kepala ${schoolProfile?.schoolName || 'SMK Ekonomika Depok'}`, 25, startY + 5);
    doc.text(headmasterName, 25, startY + 23);
    doc.text(`NIP: ${headmasterNip}`, 25, startY + 28);

    doc.text(`${city}, ${dateFormatted}`, 135, startY);
    doc.text('Guru Piket Bertugas,', 135, startY + 5);
    const piketSigner = dutyTeachersList.length > 0 ? dutyTeachersList[0] : (currentUser?.name || 'Petugas Guru Piket');
    doc.text(piketSigner, 135, startY + 23);
    doc.text('NIP: -', 135, startY + 28);

    doc.save(`Laporan_Piket_Harian_${selectedDate}.pdf`);
  };

  // EXPORT 3: COPY FOR GOOGLE SPREADSHEET (TSV)
  const handleCopyForGoogleSheets = () => {
    const sName = schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK';
    let tsv = `LAPORAN REKAPITULASI HARIAN GURU PIKET - ${sName.toUpperCase()}\n`;
    tsv += `Hari & Tanggal: ${formatIndonesianDate(selectedDate)}\n\n`;

    tsv += `I. DAFTAR SISWA TIDAK MASUK & DISPENSASI\n`;
    tsv += `NO\tNIS\tNAMA SISWA\tKELAS\tSTATUS\tKETERANGAN / ALASAN\n`;

    if (nonPresentList.length === 0) {
      tsv += `-\t-\tSemua siswa hadir\t-\t-\t-\n`;
    } else {
      nonPresentList.forEach((item, idx) => {
        const studentObj = students.find(s => s.id === item.studentId);
        const nis = studentObj ? studentObj.nis : '-';
        tsv += `${idx + 1}\t${nis}\t${item.studentName}\t${item.className}\t${item.status.toUpperCase()}\t${item.note || '-'}\n`;
      });
    }

    tsv += `\nII. CATATAN GURU TIDAK HADIR\n`;
    tsv += `NO\tNAMA GURU\tMATA PELAJARAN\tKELAS TERDAMPAK\tJAM KE-\tALASAN\tADA TUGAS?\tDETAIL TUGAS\n`;

    if (activeAbsentTeachers.length === 0) {
      tsv += `-\tSemua guru hadir\t-\t-\t-\t-\t-\t-\n`;
    } else {
      activeAbsentTeachers.forEach((t, idx) => {
        tsv += `${idx + 1}\t${t.teacherName}\t${t.subject}\t${t.className}\t${t.periodRange || 'Jam 1 - 4'}\t${t.reason}\t${t.hasReplacementTask ? 'YA' : 'TIDAK'}\t${t.taskDetail || '-'}\n`;
      });
    }

    navigator.clipboard.writeText(tsv).then(() => {
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 3500);
    });
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-7 border border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 overflow-hidden max-w-full">
        <div className="space-y-1.5 max-w-2xl">
          <span className="text-[11px] font-mono-num font-bold uppercase tracking-wider text-amber-400">
            {schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK'} • REKAPITULASI HARIAN
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Rekap Harian Guru Piket
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed">
            Ringkasan rekapitulasi harian absensi siswa per kelas, status kehadiran seluruh kelas, dan catatan guru berhalangan hadir pada tanggal piket bertugas.
          </p>
        </div>

        {/* Date Selector & Sub-tab Pills */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-700 text-xs text-white">
            <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-semibold text-slate-300 hidden sm:inline">Tanggal Tugas:</span>
            <input 
              type="date" 
              value={selectedDate} 
              onChange={(e) => { setSelectedDate(e.target.value); setDutyDate(e.target.value); }} 
              className="bg-slate-900 text-amber-400 px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-700 outline-hidden cursor-pointer" 
            />
            {selectedDate !== todayStr && (
              <button 
                type="button"
                onClick={() => { setSelectedDate(todayStr); setDutyDate(todayStr); }} 
                className="px-2 py-1 bg-amber-400 text-slate-950 font-bold rounded-md text-[11px] hover:bg-amber-300 transition-colors cursor-pointer"
              >
                Hari Ini
              </button>
            )}
          </div>

          <div className="bg-slate-800 p-1.5 rounded-xl border border-slate-700 flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveSubTab('siswa_absen')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeSubTab === 'siswa_absen'
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              Siswa Tidak Masuk ({nonPresentList.length})
            </button>

            <button
              onClick={() => setActiveSubTab('status_kelas')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeSubTab === 'status_kelas'
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              Status Kelas ({activeAttendanceDocs.length}/{classes.length})
            </button>

            <button
              onClick={() => setActiveSubTab('guru_absen')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeSubTab === 'guru_absen'
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              Guru Tidak Hadir ({activeAbsentTeachers.length})
            </button>
          </div>
        </div>
      </div>

      {/* Persistence & Automatic Daily Reset Notice Banner */}
      <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-4 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-emerald-500/20 text-emerald-300 rounded-xl border border-emerald-500/30 shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-emerald-300 uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Tersimpan di Cloud Firestore Database
              </span>
              <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-md uppercase">
                Reset Otomatis Harian
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed max-w-3xl">
              Seluruh rekapan absensi siswa dan catatan guru tidak hadir <strong>tersimpan permanen di database</strong>. Tampilan rekap harian aktif akan <strong>otomatis tereset setiap pergantian hari (00.00 WIB)</strong> untuk memulai tanggal piket baru, sedangkan seluruh data hari sebelumnya tetap aman tersimpan dan bisa diakses/diexport kapan saja.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
          <span className="text-[11px] font-bold text-emerald-200 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5 text-emerald-400 animate-spin-slow" />
            Tanggal Aktif: {formatIndonesianDate(selectedDate)}
          </span>
        </div>
      </div>

      {/* Export Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-black text-slate-800">
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span>Ekspor Rekap Harian ({formatIndonesianDate(selectedDate)}):</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Export Excel (.xlsx) */}
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            title="Download file Excel (.xlsx) dengan sheet Siswa, Guru, dan Kelas"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          {/* Export PDF */}
          <button
            onClick={handleExportPDF}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            title="Cetak/Simpan Dokumen Laporan Rekap Harian Resmi PDF"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / PDF</span>
          </button>

          {/* Copy to Google Sheets */}
          <div className="flex items-center gap-1">
            <button
              onClick={handleCopyForGoogleSheets}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
              title="Salin data tabel rekap harian ke Clipboard untuk di-Paste (Ctrl+V) di Google Spreadsheet"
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

      {/* Copy Notification Toast */}
      {copiedNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-950 font-black text-xs flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Data rekap harian berhasil disalin ke Clipboard! Buka Google Spreadsheet (`sheets.new`) lalu tekan <strong>Ctrl + V</strong> untuk menempelkan data.</span>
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

      {/* SUB-TAB 1: SISWA TIDAK MASUK HARI INI */}
      {activeSubTab === 'siswa_absen' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-slate-900">
              Daftar Siswa Tidak Masuk ({formatIndonesianDate(selectedDate)})
            </h2>

            {/* Filter & Search */}
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari siswa / kelas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'sakit' | 'izin' | 'alfa' | 'dispen')}
                className="w-full sm:w-auto px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
              >
                <option value="all">Semua Status</option>
                <option value="sakit">Sakit</option>
                <option value="izin">Izin</option>
                <option value="alfa">Alfa</option>
                <option value="dispen">Dispen / Izin KBM</option>
              </select>
            </div>
          </div>

          {filteredNonPresent.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <div className="text-sm font-bold text-slate-800">
                {nonPresentList.length === 0 ? 'Semua Siswa Dianggap Hadir / Belum Ada Catatan Absen & Dispen' : 'Tidak Ada Siswa Sesuai Filter'}
              </div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Gunakan menu Absensi Siswa atau Izin KBM untuk mencatat siswa yang tidak masuk / izin pada tiap kelas.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-100 text-slate-700 uppercase text-[11px] font-bold">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">No</th>
                      <th className="px-4 py-3 whitespace-nowrap">Hari & Tanggal</th>
                      <th className="px-4 py-3 whitespace-nowrap">Nama Siswa</th>
                      <th className="px-4 py-3 whitespace-nowrap">Kelas</th>
                      <th className="px-4 py-3 whitespace-nowrap">Keterangan</th>
                      <th className="px-4 py-3 whitespace-nowrap">Alasan / Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {paginatedNonPresent.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-bold text-slate-500">
                          {(rekapStudentPage - 1) * rekapStudentItemsPerPage + idx + 1}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">
                          <span className="bg-blue-50 text-blue-900 border border-blue-200 px-2 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-blue-700 shrink-0" />
                            {formatIndonesianDate(item.date || selectedDate)}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">{item.studentName}</td>
                        <td className="px-4 py-3 font-semibold text-purple-900">{item.className}</td>
                        <td className="px-4 py-3">
                          {item.status === 'sakit' && (
                            <span className="bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-md text-xs">
                              Sakit
                            </span>
                          )}
                          {item.status === 'izin' && (
                            <span className="bg-blue-100 text-blue-800 font-bold px-2.5 py-1 rounded-md text-xs">
                              Izin
                            </span>
                          )}
                          {item.status === 'alfa' && (
                            <span className="bg-rose-100 text-rose-800 font-bold px-2.5 py-1 rounded-md text-xs">
                              Alfa / Tanpa Ket.
                            </span>
                          )}
                          {item.status === 'dispen' && (
                            <span className="bg-purple-100 text-purple-900 font-bold px-2.5 py-1 rounded-md text-xs">
                              Dispen / Izin KBM
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600 italic">
                          {item.note || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Rekap Student Pagination Controls */}
              <Pagination
                currentPage={rekapStudentPage}
                totalPages={rekapStudentTotalPages}
                totalItems={filteredNonPresent.length}
                itemsPerPage={rekapStudentItemsPerPage}
                onPageChange={setRekapStudentPage}
                onItemsPerPageChange={(newVal) => {
                  setRekapStudentItemsPerPage(newVal);
                  setRekapStudentPage(1);
                }}
                itemLabel="siswa"
              />
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: STATUS ABSENSI PER KELAS */}
      {activeSubTab === 'status_kelas' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Status Absensi Per Kelas ({formatIndonesianDate(selectedDate)})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Total {activeAttendanceDocs.length} dari {classes.length} kelas telah diisi absensi piketnya.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {classes.map((cls) => {
              const doc = classesAbsenceMap[cls.id];
              const isSubmitted = !!doc;
              const absentCount = doc ? doc.records.length : 0;

              return (
                <div
                  key={cls.id}
                  className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                    isSubmitted
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : 'bg-amber-50/50 border-amber-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-base font-black text-slate-900">{cls.name}</span>
                      {isSubmitted ? (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Sudah
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                          <AlertCircle className="w-3 h-3" /> Belum
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-600">
                      {isSubmitted ? (
                        <span>
                          Tidak Masuk: <strong className="text-rose-700">{absentCount} siswa</strong>
                        </span>
                      ) : (
                        <span className="text-amber-800 font-medium">Belum diabsensi pagi</span>
                      )}
                    </div>
                  </div>

                  {/* Action Button: Check if backdated and user role */}
                  {selectedDate < todayStr && currentUser?.role !== 'superadmin' ? (
                    <div className="mt-3">
                      <button
                        type="button"
                        disabled
                        title="Input absensi susulan untuk tanggal lampau hanya dapat dilakukan oleh akun Superadmin"
                        className="w-full py-1.5 px-3 bg-slate-100 border border-slate-200 text-slate-400 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 cursor-not-allowed shadow-2xs"
                      >
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Input Susulan (Superadmin)</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setActiveTab('absensi', cls.id, selectedDate)}
                      className="mt-3 w-full py-1.5 px-3 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
                    >
                      <span>
                        {selectedDate < todayStr 
                          ? (isSubmitted ? 'Edit Susulan' : 'Isi Susulan') 
                          : (isSubmitted ? 'Edit Absensi' : 'Absen Kelas Ini')}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: GURU TIDAK HADIR HARI INI */}
      {activeSubTab === 'guru_absen' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <UserX className="w-5 h-5 text-rose-600" /> Catatan Guru Tidak Hadir ({formatIndonesianDate(selectedDate)})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mencatat nama guru, mata pelajaran, alasan tidak hadir, dan keberadaan tugas pengganti.
              </p>
            </div>

            {selectedDate < todayStr && currentUser?.role !== 'superadmin' ? (
              <div className="flex items-center gap-1.5 bg-slate-100 text-slate-500 font-bold text-xs px-3.5 py-2 rounded-xl border border-slate-200">
                <Lock className="w-4 h-4 text-slate-400" /> Input Susulan (Khusus Superadmin)
              </div>
            ) : (
              <button
                onClick={() => setShowTeacherForm(true)}
                className="px-4 py-2 bg-purple-900 hover:bg-purple-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Tambah Catatan Guru Absen
              </button>
            )}
          </div>

          {/* Form Modal / Collapsible for Absent Teacher */}
          {showTeacherForm && (
            <div className="bg-purple-50/90 border border-purple-200 rounded-xl p-4 sm:p-5 shadow-inner">
              <div className="flex items-center justify-between mb-3 border-b border-purple-200 pb-2">
                <h3 className="text-sm font-bold text-purple-950">Form Catatan Guru Tidak Hadir</h3>
                <button
                  type="button"
                  onClick={() => setShowTeacherForm(false)}
                  className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Tutup Form
                </button>
              </div>

              <form onSubmit={handleSaveAbsentTeacher} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {/* Hari & Tanggal Bertugas */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Hari & Tanggal Bertugas</label>
                    <input
                      type="date"
                      value={dutyDate}
                      onChange={(e) => setDutyDate(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                      required
                    />
                  </div>

                  {/* Select Teacher */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Nama Guru</label>
                    <select
                      value={selectedTeacherName}
                      onChange={(e) => handleTeacherSelect(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                      required
                    >
                      <option value="">-- Pilih Guru --</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Subject */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Mata Pelajaran</label>
                    <input
                      type="text"
                      placeholder="e.g. Matematika / Bahasa Indonesia"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                      required
                    />
                  </div>

                  {/* Affected Class */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Kelas Yang Tidak Diisi</label>
                    <input
                      type="text"
                      placeholder="e.g. X AKL, X DKV"
                      value={affectedClass}
                      onChange={(e) => setAffectedClass(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                      required
                    />
                  </div>

                  {/* Jam Pelajaran Keberapa */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Jam Pelajaran Ke-</label>
                    <select
                      value={periodRange}
                      onChange={(e) => setPeriodRange(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                    >
                      <option value="Jam 1 - 2">Jam Ke-1 s/d 2</option>
                      <option value="Jam 1 - 4">Jam Ke-1 s/d 4</option>
                      <option value="Jam 3 - 6">Jam Ke-3 s/d 6</option>
                      <option value="Jam 5 - 8">Jam Ke-5 s/d 8</option>
                      <option value="Jam 7 - 10">Jam Ke-7 s/d 10</option>
                      <option value="Seharian Full">Seharian Full</option>
                    </select>
                  </div>

                  {/* Reason */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Alasan Tidak Hadir</label>
                    <select
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                      required
                    >
                      <option value="">-- Pilih Alasan --</option>
                      <option value="Sakit">Sakit</option>
                      <option value="Izin / Keperluan Keluarga">Izin / Keperluan Keluarga</option>
                      <option value="Dinas Luar / Pelatihan">Dinas Luar / Pelatihan</option>
                      <option value="Terlambat">Terlambat</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>

                  {/* Has Replacement Task Toggle */}
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Ada Tugas Pengganti?</label>
                    <select
                      value={hasReplacementTask ? 'true' : 'false'}
                      onChange={(e) => setHasReplacementTask(e.target.value === 'true')}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-purple-900"
                    >
                      <option value="true">Ada Tugas Pengganti</option>
                      <option value="false">Tidak Ada Tugas</option>
                    </select>
                  </div>

                  {/* Task Detail */}
                  {hasReplacementTask && (
                    <div className="sm:col-span-2 md:col-span-1">
                      <label className="block font-bold text-slate-800 mb-1">Detail Tugas Pengganti</label>
                      <input
                        type="text"
                        placeholder="e.g. Kerjakan LKS Hal 45-50"
                        value={taskDetail}
                        onChange={(e) => setTaskDetail(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowTeacherForm(false)}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-lg text-xs cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-purple-900 hover:bg-purple-800 text-white font-bold rounded-lg text-xs shadow-xs cursor-pointer"
                  >
                    {isSubmitting ? 'Menyimpan...' : 'Simpan Catatan Guru'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* List of Today's Absent Teachers */}
          {activeAbsentTeachers.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <div className="text-sm font-bold text-slate-800">Semua Guru Hadir Pada Tanggal Ini</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Belum ada catatan guru yang tidak hadir pada tanggal ini ({formatIndonesianDate(selectedDate)}).
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-100 text-slate-700 uppercase text-[11px] font-bold">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">Hari & Tanggal</th>
                    <th className="px-4 py-3 whitespace-nowrap">Nama Guru</th>
                    <th className="px-4 py-3 whitespace-nowrap">Mata Pelajaran</th>
                    <th className="px-4 py-3 whitespace-nowrap">Kelas</th>
                    <th className="px-4 py-3 whitespace-nowrap">Jam Ke-</th>
                    <th className="px-4 py-3 whitespace-nowrap">Alasan</th>
                    <th className="px-4 py-3 whitespace-nowrap">Tugas Pengganti</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {activeAbsentTeachers.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">
                        <span className="bg-blue-50 text-blue-900 border border-blue-200 px-2 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-blue-700 shrink-0" />
                          {formatIndonesianDate(t.date || selectedDate)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">{t.teacherName}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">{t.subject}</td>
                      <td className="px-4 py-3 font-bold text-purple-900">{t.className}</td>
                      <td className="px-4 py-3 font-semibold text-blue-900">
                        <span className="bg-blue-50 px-2 py-0.5 rounded border border-blue-100 text-[11px]">
                          {t.periodRange || 'Jam 1 - 4'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-rose-100 text-rose-800 font-bold px-2.5 py-1 rounded-md text-xs">
                          {t.reason}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {t.hasReplacementTask ? (
                          <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                            <BookOpen className="w-4 h-4 shrink-0" />
                            <span>{t.taskDetail || 'Ada tugas'}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Tidak Ada Tugas</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEditTeacherForm(t)}
                            className="p-1.5 text-blue-600 hover:text-blue-800 rounded-lg hover:bg-blue-50 cursor-pointer transition-colors"
                            title="Edit Catatan"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteAbsentTeacher(t.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer transition-colors"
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
          )}
        </div>
      )}
    </div>
  );
};
