import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileCheck2, 
  Clock, 
  Check, 
  X, 
  Plus, 
  UserCheck, 
  AlertCircle,
  Search,
  Printer,
  FileSpreadsheet,
  Edit,
  Trash2,
  Filter,
  LogOut,
  RotateCcw,
  CheckCircle2,
  TrendingUp,
  Award,
  School,
  AlertTriangle
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Student, ClassModel, KBMPermit, KBMPermitType, KBMPermitStatus, UserAccount, SchoolProfile } from '../types';
import { addPermit, updatePermit, updatePermitStatus, deletePermit } from '../lib/firebase';
import { useTodayDate, formatIndonesianDate } from '../utils/date';
import { Pagination } from './Pagination';
import { KopSurat } from './KopSurat';

interface IzinKBMViewProps {
  students: Student[];
  classes: ClassModel[];
  permits: KBMPermit[];
  currentUser?: UserAccount | null;
  initialSubTab?: 'surat_izin' | 'rekap_izin';
  schoolProfile?: SchoolProfile;
}

export const IzinKBMView: React.FC<IzinKBMViewProps> = ({
  students,
  classes,
  permits,
  currentUser,
  initialSubTab = 'surat_izin',
  schoolProfile
}) => {
  // Main Sub-Tab navigation
  const [activeSubTab, setActiveSubTab] = useState<'surat_izin' | 'rekap_izin'>(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const todayStr = useTodayDate();

  // -------------------------------------------------------------
  // FORM / CREATE MODAL STATES
  // -------------------------------------------------------------
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [permitDate, setPermitDate] = useState(todayStr);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [studentIdInput, setStudentIdInput] = useState('');
  const [studentNameInput, setStudentNameInput] = useState('');
  const [nisInput, setNisInput] = useState('');
  const [permitType, setPermitType] = useState<KBMPermitType>('keluar_sebentar');
  const [reason, setReason] = useState('');
  const [timeOut, setTimeOut] = useState('');
  const [expectedTimeIn, setExpectedTimeIn] = useState('');
  const [approvedBy, setApprovedBy] = useState(currentUser ? currentUser.name : 'Guru Piket');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // -------------------------------------------------------------
  // EDIT MODAL STATES
  // -------------------------------------------------------------
  const [editingPermit, setEditingPermit] = useState<KBMPermit | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStudentName, setEditStudentName] = useState('');
  const [editNis, setEditNis] = useState('');
  const [editClassName, setEditClassName] = useState('');
  const [editType, setEditType] = useState<KBMPermitType>('keluar_sebentar');
  const [editReason, setEditReason] = useState('');
  const [editTimeOut, setEditTimeOut] = useState('');
  const [editTimeIn, setEditTimeIn] = useState('');
  const [editStatus, setEditStatus] = useState<KBMPermitStatus>('aktif');
  const [editApprovedBy, setEditApprovedBy] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // -------------------------------------------------------------
  // QUICK ACTION MODAL STATES (RETURN / NOT RETURNING / DELETE / PRINT)
  // -------------------------------------------------------------
  const [returnModalPermit, setReturnModalPermit] = useState<KBMPermit | null>(null);
  const [returnTimeInput, setReturnTimeInput] = useState('');
  const [returnNotesInput, setReturnNotesInput] = useState('');

  const [notReturningModalPermit, setNotReturningModalPermit] = useState<KBMPermit | null>(null);
  const [notReturningReasonInput, setNotReturningReasonInput] = useState('');

  const [deleteModalPermit, setDeleteModalPermit] = useState<KBMPermit | null>(null);
  const [printSlipPermit, setPrintSlipPermit] = useState<KBMPermit | null>(null);
  const [showPrintRekapModal, setShowPrintRekapModal] = useState(false);

  // -------------------------------------------------------------
  // SEARCH & FILTER STATES (TODAY TAB)
  // -------------------------------------------------------------
  const [todaySearchTerm, setTodaySearchTerm] = useState('');
  const [todayTypeFilter, setTodayTypeFilter] = useState<'all' | KBMPermitType>('all');
  const [todayStatusFilter, setTodayStatusFilter] = useState<'all' | 'aktif' | 'kembali' | 'pulang_tidak_kembali'>('all');
  const [todayPage, setTodayPage] = useState(1);
  const [todayItemsPerPage, setTodayItemsPerPage] = useState(15);

  // -------------------------------------------------------------
  // FILTER STATES (REKAP TAB)
  // -------------------------------------------------------------
  const [rekapPeriod, setRekapPeriod] = useState<'today' | 'last7' | 'this_month' | 'custom' | 'all'>('this_month');
  const [rekapStartDate, setRekapStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [rekapEndDate, setRekapEndDate] = useState(todayStr);
  const [rekapClassFilter, setRekapClassFilter] = useState('all');
  const [rekapTypeFilter, setRekapTypeFilter] = useState<'all' | KBMPermitType>('all');
  const [rekapStatusFilter, setRekapStatusFilter] = useState<'all' | KBMPermitStatus>('all');
  const [rekapSearchTerm, setRekapSearchTerm] = useState('');
  const [rekapPage, setRekapPage] = useState(1);
  const [rekapItemsPerPage, setRekapItemsPerPage] = useState(20);

  // Helper when class changes in Create Form
  const currentClassStudents = useMemo(() => {
    if (!selectedClassId) return [];
    return students.filter((s) => s.classId === selectedClassId);
  }, [students, selectedClassId]);

  const handleStudentSelect = (studentId: string) => {
    setStudentIdInput(studentId);
    const found = students.find((s) => s.id === studentId);
    if (found) {
      setStudentNameInput(found.name);
      setNisInput(found.nis);
    }
  };

  const handleOpenCreateModal = () => {
    setShowCreateModal(true);
    setPermitDate(todayStr);
    setSelectedClassId(classes[0]?.id || '');
    setStudentIdInput('');
    setStudentNameInput('');
    setNisInput('');
    setPermitType('keluar_sebentar');
    setReason('');
    
    // Default timeOut to current HH:mm
    const now = new Date();
    const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setTimeOut(currentHHMM);
    
    // Default expected in +30 mins
    const future = new Date(now.getTime() + 30 * 60000);
    setExpectedTimeIn(`${String(future.getHours()).padStart(2, '0')}:${String(future.getMinutes()).padStart(2, '0')}`);
    setApprovedBy(currentUser ? currentUser.name : 'Guru Piket');
    setNotes('');
  };

  const handleCloseCreateModal = () => {
    setShowCreateModal(false);
  };

  // Submit Create Permit
  const handleSavePermit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permitDate) {
      alert('Pilih tanggal izin.');
      return;
    }
    if (!studentNameInput.trim()) {
      alert('Nama siswa wajib diisi atau dipilih.');
      return;
    }
    if (!reason.trim()) {
      alert('Alasan atau keperluan izin wajib diisi.');
      return;
    }
    if (!timeOut.trim()) {
      alert('Jam keluar wajib diisi.');
      return;
    }

    const selectedClass = classes.find((c) => c.id === selectedClassId);
    const className = selectedClass ? selectedClass.name : 'Umum';

    try {
      setIsSubmitting(true);
      await addPermit({
        date: permitDate,
        studentId: studentIdInput || undefined,
        studentName: studentNameInput.trim(),
        nis: nisInput.trim() || undefined,
        classId: selectedClassId || undefined,
        className: className,
        type: permitType,
        reason: reason.trim(),
        timeOut: timeOut.trim(),
        expectedTimeIn: expectedTimeIn.trim() || undefined,
        status: 'aktif',
        approvedBy: approvedBy.trim() || 'Guru Piket',
        notes: notes.trim() || undefined
      });

      setShowCreateModal(false);
    } catch (err: any) {
      console.error('Error saving permit:', err);
      alert('Gagal menerbitkan surat izin: ' + (err?.message || 'Terjadi kesalahan sistem'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Edit Modal
  const handleOpenEditModal = (permit: KBMPermit) => {
    setEditingPermit(permit);
    setEditDate(permit.date);
    setEditStudentName(permit.studentName);
    setEditNis(permit.nis || '');
    setEditClassName(permit.className);
    setEditType(permit.type);
    setEditReason(permit.reason);
    setEditTimeOut(permit.timeOut);
    setEditTimeIn(permit.timeIn || '');
    setEditStatus(permit.status);
    setEditApprovedBy(permit.approvedBy || '');
    setEditNotes(permit.notes || '');
  };

  // Save Edit Permit
  const handleSaveEditPermit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPermit) return;

    try {
      setIsUpdating(true);
      await updatePermit(editingPermit.id, {
        date: editDate,
        studentName: editStudentName.trim(),
        nis: editNis.trim() || undefined,
        className: editClassName,
        type: editType,
        reason: editReason.trim(),
        timeOut: editTimeOut.trim(),
        timeIn: editTimeIn.trim() || undefined,
        status: editStatus,
        approvedBy: editApprovedBy.trim() || undefined,
        notes: editNotes.trim() || undefined
      });

      setEditingPermit(null);
    } catch (err: any) {
      console.error('Error updating permit:', err);
      alert('Gagal menyimpan perubahan: ' + (err?.message || 'Terjadi kesalahan sistem'));
    } finally {
      setIsUpdating(false);
    }
  };

  // Quick Action: Mark Returned
  const handleOpenReturnModal = (permit: KBMPermit) => {
    setReturnModalPermit(permit);
    const now = new Date();
    const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setReturnTimeInput(currentHHMM);
    setReturnNotesInput('');
  };

  const handleConfirmReturn = async () => {
    if (!returnModalPermit) return;
    try {
      await updatePermitStatus(
        returnModalPermit.id,
        'kembali',
        returnTimeInput.trim() || undefined,
        returnNotesInput.trim() || undefined
      );
      setReturnModalPermit(null);
    } catch (err: any) {
      console.error('Error returning student:', err);
      alert('Gagal memperbarui status: ' + (err?.message || ''));
    }
  };

  // Quick Action: Mark Not Returning
  const handleOpenNotReturningModal = (permit: KBMPermit) => {
    setNotReturningModalPermit(permit);
    setNotReturningReasonInput('');
  };

  const handleConfirmNotReturning = async () => {
    if (!notReturningModalPermit) return;
    try {
      const updatedNotes = notReturningReasonInput.trim() 
        ? `${notReturningModalPermit.notes ? notReturningModalPermit.notes + ' | ' : ''}Konfirmasi Pulang: ${notReturningReasonInput.trim()}`
        : notReturningModalPermit.notes;

      await updatePermitStatus(
        notReturningModalPermit.id,
        'pulang_tidak_kembali',
        undefined,
        updatedNotes
      );
      setNotReturningModalPermit(null);
    } catch (err: any) {
      console.error('Error marking not returning:', err);
      alert('Gagal memperbarui status pulang: ' + (err?.message || ''));
    }
  };

  // Reopen Permit
  const handleReopenPermit = async (permitId: string) => {
    if (!window.confirm('Buka kembali status izin ini menjadi Aktif (Sedang di Luar)?')) return;
    try {
      await updatePermit(permitId, {
        status: 'aktif',
        timeIn: ''
      });
    } catch (err: any) {
      alert('Gagal membuka kembali status: ' + err.message);
    }
  };

  // Delete Permit
  const handleConfirmDelete = async () => {
    if (!deleteModalPermit) return;
    try {
      await deletePermit(deleteModalPermit.id);
      setDeleteModalPermit(null);
    } catch (err: any) {
      console.error('Error deleting permit:', err);
      alert('Gagal menghapus izin: ' + (err?.message || ''));
    }
  };

  // -------------------------------------------------------------
  // DATA FILTERING (TODAY VIEW)
  // -------------------------------------------------------------
  const todayPermits = useMemo(() => {
    return permits.filter((p) => p.date === todayStr);
  }, [permits, todayStr]);

  const todayStats = useMemo(() => {
    const total = todayPermits.length;
    const sedangKeluar = todayPermits.filter(p => p.type === 'keluar_sebentar' && p.status === 'aktif').length;
    const sudahKembali = todayPermits.filter(p => p.status === 'kembali' || p.status === 'selesai').length;
    const izinPulang = todayPermits.filter(p => p.type === 'pulang').length;
    const tidakKembali = todayPermits.filter(p => p.status === 'pulang_tidak_kembali').length;
    const dispen = todayPermits.filter(p => p.type === 'dispen').length;

    return {
      total,
      sedangKeluar,
      sudahKembali,
      izinPulang,
      tidakKembali,
      dispen
    };
  }, [todayPermits]);

  const filteredTodayPermits = useMemo(() => {
    let list = [...todayPermits];

    if (todayTypeFilter !== 'all') {
      list = list.filter((p) => p.type === todayTypeFilter);
    }

    if (todayStatusFilter !== 'all') {
      if (todayStatusFilter === 'kembali') {
        list = list.filter((p) => p.status === 'kembali' || p.status === 'selesai');
      } else {
        list = list.filter((p) => p.status === todayStatusFilter);
      }
    }

    if (todaySearchTerm.trim()) {
      const q = todaySearchTerm.toLowerCase();
      list = list.filter(
        (p) =>
          p.studentName.toLowerCase().includes(q) ||
          p.className.toLowerCase().includes(q) ||
          p.reason.toLowerCase().includes(q) ||
          (p.nis && p.nis.toLowerCase().includes(q))
      );
    }

    // Sort newest first
    return list.sort((a, b) => b.timeOut.localeCompare(a.timeOut));
  }, [todayPermits, todayTypeFilter, todayStatusFilter, todaySearchTerm]);

  const paginatedTodayPermits = useMemo(() => {
    const start = (todayPage - 1) * todayItemsPerPage;
    return filteredTodayPermits.slice(start, start + todayItemsPerPage);
  }, [filteredTodayPermits, todayPage, todayItemsPerPage]);

  const todayTotalPages = Math.max(1, Math.ceil(filteredTodayPermits.length / todayItemsPerPage));

  // -------------------------------------------------------------
  // DATA FILTERING & ANALYTICS (REKAP VIEW)
  // -------------------------------------------------------------
  const filteredRekapPermits = useMemo(() => {
    let list = [...permits];

    // Period Filter
    if (rekapPeriod === 'today') {
      list = list.filter(p => p.date === todayStr);
    } else if (rekapPeriod === 'last7') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      const sevenDaysAgo = d.toISOString().slice(0, 10);
      list = list.filter(p => p.date >= sevenDaysAgo && p.date <= todayStr);
    } else if (rekapPeriod === 'this_month') {
      const currentMonth = todayStr.slice(0, 7);
      list = list.filter(p => p.date.startsWith(currentMonth));
    } else if (rekapPeriod === 'custom') {
      if (rekapStartDate) {
        list = list.filter(p => p.date >= rekapStartDate);
      }
      if (rekapEndDate) {
        list = list.filter(p => p.date <= rekapEndDate);
      }
    }

    // Class Filter
    if (rekapClassFilter !== 'all') {
      list = list.filter(p => p.className === rekapClassFilter);
    }

    // Type Filter
    if (rekapTypeFilter !== 'all') {
      list = list.filter(p => p.type === rekapTypeFilter);
    }

    // Status Filter
    if (rekapStatusFilter !== 'all') {
      if (rekapStatusFilter === 'kembali') {
        list = list.filter(p => p.status === 'kembali' || p.status === 'selesai');
      } else {
        list = list.filter(p => p.status === rekapStatusFilter);
      }
    }

    // Search Term
    if (rekapSearchTerm.trim()) {
      const q = rekapSearchTerm.toLowerCase();
      list = list.filter(p => 
        p.studentName.toLowerCase().includes(q) ||
        p.className.toLowerCase().includes(q) ||
        p.reason.toLowerCase().includes(q) ||
        (p.nis && p.nis.toLowerCase().includes(q)) ||
        (p.approvedBy && p.approvedBy.toLowerCase().includes(q))
      );
    }

    // Sort newest date first, then timeOut desc
    return list.sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.timeOut.localeCompare(a.timeOut);
    });
  }, [
    permits, 
    rekapPeriod, 
    todayStr, 
    rekapStartDate, 
    rekapEndDate, 
    rekapClassFilter, 
    rekapTypeFilter, 
    rekapStatusFilter, 
    rekapSearchTerm
  ]);

  const rekapStats = useMemo(() => {
    const total = filteredRekapPermits.length;
    const izinPulang = filteredRekapPermits.filter(p => p.type === 'pulang').length;
    const keluarSebentar = filteredRekapPermits.filter(p => p.type === 'keluar_sebentar');
    const keluarKembali = keluarSebentar.filter(p => p.status === 'kembali' || p.status === 'selesai').length;
    const keluarTidakKembali = keluarSebentar.filter(p => p.status === 'pulang_tidak_kembali').length;
    const keluarMasihIzin = keluarSebentar.filter(p => p.status === 'aktif').length;
    const dispen = filteredRekapPermits.filter(p => p.type === 'dispen').length;

    // Top students with highest permits
    const studentCountMap: Record<string, { name: string; className: string; count: number; pulang: number; keluar: number; dispen: number }> = {};
    filteredRekapPermits.forEach(p => {
      const key = `${p.studentName}_${p.className}`;
      if (!studentCountMap[key]) {
        studentCountMap[key] = { name: p.studentName, className: p.className, count: 0, pulang: 0, keluar: 0, dispen: 0 };
      }
      studentCountMap[key].count += 1;
      if (p.type === 'pulang') studentCountMap[key].pulang += 1;
      if (p.type === 'keluar_sebentar') studentCountMap[key].keluar += 1;
      if (p.type === 'dispen') studentCountMap[key].dispen += 1;
    });

    const topStudents = Object.values(studentCountMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Top classes
    const classCountMap: Record<string, number> = {};
    filteredRekapPermits.forEach(p => {
      classCountMap[p.className] = (classCountMap[p.className] || 0) + 1;
    });
    const topClasses = Object.entries(classCountMap)
      .map(([className, count]) => ({ className, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      total,
      izinPulang,
      keluarSebentarTotal: keluarSebentar.length,
      keluarKembali,
      keluarTidakKembali,
      keluarMasihIzin,
      dispen,
      topStudents,
      topClasses
    };
  }, [filteredRekapPermits]);

  const paginatedRekapPermits = useMemo(() => {
    const start = (rekapPage - 1) * rekapItemsPerPage;
    return filteredRekapPermits.slice(start, start + rekapItemsPerPage);
  }, [filteredRekapPermits, rekapPage, rekapItemsPerPage]);

  const rekapTotalPages = Math.max(1, Math.ceil(filteredRekapPermits.length / rekapItemsPerPage));

  // -------------------------------------------------------------
  // EXPORT TO EXCEL
  // -------------------------------------------------------------
  const handleExportExcel = () => {
    if (filteredRekapPermits.length === 0) {
      alert('Tidak ada data izin KBM yang sesuai untuk diekspor.');
      return;
    }

    const dataRows = filteredRekapPermits.map((p, idx) => {
      let statusLabel = 'Sedang Izin (Aktif)';
      if (p.status === 'kembali' || p.status === 'selesai') statusLabel = 'Sudah Kembali ke Sekolah';
      if (p.status === 'pulang_tidak_kembali') statusLabel = 'Pulang & Tidak Kembali';

      let typeLabel = 'Dispensasi';
      if (p.type === 'pulang') typeLabel = 'Izin Pulang (Sakit / Urgent)';
      if (p.type === 'keluar_sebentar') typeLabel = 'Keluar Sebentar (Kembali)';

      return {
        'No': idx + 1,
        'Tanggal': p.date,
        'NIS': p.nis || '-',
        'Nama Siswa': p.studentName,
        'Kelas': p.className,
        'Jenis Izin': typeLabel,
        'Jam Keluar': p.timeOut,
        'Jam Kembali': p.timeIn || '-',
        'Status': statusLabel,
        'Alasan / Keperluan': p.reason,
        'Catatan': p.notes || '-',
        'Guru Piket Penyetuju': p.approvedBy || '-'
      };
    });

    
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
  
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap_Izin_KBM');

    const fileName = `Rekap_Izin_KBM_SMK_Ekonomika_${todayStr}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  // Helper status badge renderer
  const renderStatusBadge = (permit: KBMPermit) => {
    if (permit.type === 'pulang') {
      return (
        <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 font-semibold px-2 py-0.5 rounded-md text-[11px] border border-rose-200">
          <LogOut className="w-3 h-3" />
          <span>Izin Pulang</span>
        </span>
      );
    }

    if (permit.status === 'pulang_tidak_kembali') {
      return (
        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 font-semibold px-2 py-0.5 rounded-md text-[11px] border border-amber-200">
          <AlertTriangle className="w-3 h-3 text-amber-700" />
          <span>Pulang (Tidak Kembali)</span>
        </span>
      );
    }

    if (permit.status === 'kembali' || permit.status === 'selesai') {
      return (
        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded-md text-[11px] border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Sudah Kembali</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 font-semibold px-2 py-0.5 rounded-md text-[11px] border border-amber-200">
        <Clock className="w-3 h-3 text-amber-600" />
        <span>Sedang di Luar</span>
      </span>
    );
  };

  // Helper permit type badge renderer
  const renderTypeBadge = (type: KBMPermitType) => {
    switch (type) {
      case 'dispen':
        return (
          <span className="bg-purple-50 text-purple-800 border border-purple-200 font-semibold px-2 py-0.5 rounded-md text-[11px] inline-block">
            Dispensasi
          </span>
        );
      case 'pulang':
        return (
          <span className="bg-rose-50 text-rose-800 border border-rose-200 font-semibold px-2 py-0.5 rounded-md text-[11px] inline-block">
            Izin Pulang
          </span>
        );
      case 'keluar_sebentar':
        return (
          <span className="bg-blue-50 text-blue-900 border border-blue-200 font-semibold px-2 py-0.5 rounded-md text-[11px] inline-block">
            Keluar Sebentar
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header Card */}
      <div className="bg-slate-900 text-white rounded-xl p-5 sm:p-6 border border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <School className="w-3.5 h-3.5" /> SMK EKONOMIKA DEPOK • SISTEM PERIZINAN KBM
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Surat Izin KBM & Rekapitulasi
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-normal leading-relaxed">
            Manajemen penerbitan surat izin keluar KBM, izin pulang sakit/darurat, dispensasi kegiatan, status kepatuhan kembali siswa, dan rekapitulasi real-time.
          </p>
        </div>

        {/* Primary Action Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm rounded-lg transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Terbitkan Izin Baru</span>
          </button>
        </div>
      </div>

      {/* Segmented Control Navigation */}
      <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200 w-full sm:w-auto self-start">
        <button
          onClick={() => setActiveSubTab('surat_izin')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${
            activeSubTab === 'surat_izin'
              ? 'bg-white text-blue-950 font-bold shadow-xs border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 font-medium'
          }`}
        >
          <span>Surat Izin Hari Ini</span>
        </button>
        <button
          onClick={() => setActiveSubTab('rekap_izin')}
          className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${
            activeSubTab === 'rekap_izin'
              ? 'bg-white text-blue-950 font-bold shadow-xs border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 font-medium'
          }`}
        >
          <span>Rekapitulasi Izin KBM & Dispen</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: SURAT IZIN HARI INI */}
      {/* ========================================================================= */}
      {activeSubTab === 'surat_izin' && (
        <div className="space-y-4">
          {/* Today KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Izin Hari Ini</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 font-mono tracking-tight">{todayStats.total}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{formatIndonesianDate(todayStr)}</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Sedang di Luar</div>
              <div className="text-2xl font-bold text-amber-900 mt-1 font-mono tracking-tight">{todayStats.sedangKeluar}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Keluar Sebentar</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Sudah Kembali</div>
              <div className="text-2xl font-bold text-emerald-900 mt-1 font-mono tracking-tight">{todayStats.sudahKembali}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Masuk Kelas Kembali</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-xs font-semibold text-rose-700 uppercase tracking-wider">Izin Pulang</div>
              <div className="text-2xl font-bold text-rose-900 mt-1 font-mono tracking-tight">
                {todayStats.izinPulang + todayStats.tidakKembali}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {todayStats.tidakKembali > 0 ? `(${todayStats.tidakKembali} tidak kembali)` : 'Sakit / Mendesak'}
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs col-span-2 sm:col-span-1">
              <div className="text-xs font-semibold text-purple-700 uppercase tracking-wider">Dispensasi KBM</div>
              <div className="text-2xl font-bold text-purple-900 mt-1 font-mono tracking-tight">{todayStats.dispen}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Kegiatan / Lomba</div>
            </div>
          </div>

          {/* Today Filter Bar & Table */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>Daftar Surat Izin KBM Hari Ini</span>
                  <span className="text-xs font-mono font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                    {filteredTodayPermits.length} Data
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update status siswa secara real-time saat kembali ke sekolah atau jika izin pulang tidak kembali.
                </p>
              </div>

              {/* Filters & Search */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Search */}
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari siswa / kelas / alasan..."
                    value={todaySearchTerm}
                    onChange={(e) => {
                      setTodaySearchTerm(e.target.value);
                      setTodayPage(1);
                    }}
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-normal text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  />
                </div>

                {/* Filter Jenis Izin */}
                <select
                  value={todayTypeFilter}
                  onChange={(e) => {
                    setTodayTypeFilter(e.target.value as any);
                    setTodayPage(1);
                  }}
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                >
                  <option value="all">Semua Jenis Izin</option>
                  <option value="keluar_sebentar">Keluar Sebentar</option>
                  <option value="pulang">Izin Pulang</option>
                  <option value="dispen">Dispensasi</option>
                </select>

                {/* Filter Status */}
                <select
                  value={todayStatusFilter}
                  onChange={(e) => {
                    setTodayStatusFilter(e.target.value as any);
                    setTodayPage(1);
                  }}
                  className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                >
                  <option value="all">Semua Status</option>
                  <option value="aktif">Sedang di Luar</option>
                  <option value="kembali">Sudah Kembali</option>
                  <option value="pulang_tidak_kembali">Pulang Tidak Kembali</option>
                </select>
              </div>
            </div>

            {/* Table */}
            {filteredTodayPermits.length === 0 ? (
              <div className="text-center py-12 bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <div className="text-xs font-bold text-slate-700">Belum Ada Data Izin KBM yang Sesuai</div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Klik tombol "Terbitkan Izin Baru" di atas untuk mencatat siswa yang keluar KBM, dispensasi, atau izin pulang.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] font-bold tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-3.5 py-3 whitespace-nowrap">No</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Siswa & Kelas</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Jenis Izin</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Jam Out / In</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Alasan / Keperluan</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Status</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Piket Penyetuju</th>
                        <th className="px-3.5 py-3 text-right whitespace-nowrap">Aksi Cepat & Opsi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-normal text-slate-800">
                      {paginatedTodayPermits.map((p, idx) => {
                        const rowNumber = (todayPage - 1) * todayItemsPerPage + idx + 1;
                        const isAktif = p.status === 'aktif';
                        const isKeluarSebentar = p.type === 'keluar_sebentar';

                        return (
                          <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-3.5 py-3 text-slate-400 font-mono">{rowNumber}</td>
                            <td className="px-3.5 py-3">
                              <div className="font-bold text-slate-900">{p.studentName}</div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                                <span className="font-semibold text-blue-950">{p.className}</span>
                                {p.nis && <span className="font-mono text-slate-400">• NIS: {p.nis}</span>}
                              </div>
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">
                              {renderTypeBadge(p.type)}
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap font-mono">
                              <div className="font-semibold text-slate-900">Keluar: {p.timeOut}</div>
                              {p.timeIn && (
                                <div className="text-[11px] text-emerald-700 font-semibold">
                                  Kembali: {p.timeIn}
                                </div>
                              )}
                            </td>
                            <td className="px-3.5 py-3 max-w-xs">
                              <div className="text-slate-800">{p.reason}</div>
                              {p.notes && (
                                <div className="text-[11px] text-slate-500 italic mt-0.5">
                                  Catatan: {p.notes}
                                </div>
                              )}
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">
                              {renderStatusBadge(p)}
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                              {p.approvedBy || '-'}
                            </td>
                            <td className="px-3.5 py-3 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Quick Return Button */}
                                {isAktif && isKeluarSebentar && (
                                  <button
                                    onClick={() => handleOpenReturnModal(p)}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-md flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                    title="Tandai Siswa Sudah Kembali ke Sekolah"
                                  >
                                    <UserCheck className="w-3.5 h-3.5" />
                                    <span>Tandai Kembali</span>
                                  </button>
                                )}

                                {/* Quick Not Returning Button */}
                                {isAktif && isKeluarSebentar && (
                                  <button
                                    onClick={() => handleOpenNotReturningModal(p)}
                                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs rounded-md flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                    title="Tandai Siswa Pulang & Tidak Kembali"
                                  >
                                    <LogOut className="w-3.5 h-3.5" />
                                    <span>Pulang (Tidak Kembali)</span>
                                  </button>
                                )}

                                {/* Reopen button if marked finished by mistake */}
                                {!isAktif && isKeluarSebentar && (
                                  <button
                                    onClick={() => handleReopenPermit(p.id)}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs rounded-md flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Batalkan Selesai & Buka Kembali Status"
                                  >
                                    <RotateCcw className="w-3 h-3 text-slate-500" />
                                    <span>Buka</span>
                                  </button>
                                )}

                                {/* Print Slip Button */}
                                <button
                                  onClick={() => setPrintSlipPermit(p)}
                                  className="p-1.5 text-blue-950 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                                  title="Cetak Slip Surat Izin KBM"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>

                                {/* Edit Button */}
                                <button
                                  onClick={() => handleOpenEditModal(p)}
                                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                  title="Edit Data Izin KBM"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>

                                {/* Delete Button */}
                                <button
                                  onClick={() => setDeleteModalPermit(p)}
                                  className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                  title="Hapus Data Izin KBM"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <Pagination
                  currentPage={todayPage}
                  totalPages={todayTotalPages}
                  totalItems={filteredTodayPermits.length}
                  itemsPerPage={todayItemsPerPage}
                  onPageChange={setTodayPage}
                  onItemsPerPageChange={(newVal) => {
                    setTodayItemsPerPage(newVal);
                    setTodayPage(1);
                  }}
                  itemLabel="surat izin"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: REKAPITULASI IZIN KBM & DISPENSASI */}
      {/* ========================================================================= */}
      {activeSubTab === 'rekap_izin' && (
        <div className="space-y-4">
          {/* Rekap Filter Bar Container */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-blue-950" />
                  <span>Filter Rekapitulasi Izin KBM & Dispensasi</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sesuaikan rentang tanggal, kelas, jenis izin, dan status untuk analisis mendalam.
                </p>
              </div>

              {/* Action Buttons: Export Excel & Cetak Laporan */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportExcel}
                  className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Ekspor Excel (.xlsx)</span>
                </button>

                <button
                  onClick={() => setShowPrintRekapModal(true)}
                  className="px-3.5 py-1.5 bg-blue-950 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Laporan Rekap</span>
                </button>
              </div>
            </div>

            {/* Filter Inputs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 text-xs">
              {/* Periode Preset */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Periode Waktu</label>
                <select
                  value={rekapPeriod}
                  onChange={(e) => {
                    setRekapPeriod(e.target.value as any);
                    setRekapPage(1);
                  }}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                >
                  <option value="today">Hari Ini</option>
                  <option value="last7">7 Hari Terakhir</option>
                  <option value="this_month">Bulan Ini</option>
                  <option value="custom">Rentang Kustom</option>
                  <option value="all">Semua Riwayat Data</option>
                </select>
              </div>

              {/* Custom Date Range if selected */}
              {rekapPeriod === 'custom' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Dari Tanggal</label>
                    <input
                      type="date"
                      value={rekapStartDate}
                      onChange={(e) => {
                        setRekapStartDate(e.target.value);
                        setRekapPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Sampai Tanggal</label>
                    <input
                      type="date"
                      value={rekapEndDate}
                      onChange={(e) => {
                        setRekapEndDate(e.target.value);
                        setRekapPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    />
                  </div>
                </>
              )}

              {/* Filter Kelas */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilih Kelas</label>
                <select
                  value={rekapClassFilter}
                  onChange={(e) => {
                    setRekapClassFilter(e.target.value);
                    setRekapPage(1);
                  }}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                >
                  <option value="all">Semua Kelas</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter Jenis Izin */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jenis Izin</label>
                <select
                  value={rekapTypeFilter}
                  onChange={(e) => {
                    setRekapTypeFilter(e.target.value as any);
                    setRekapPage(1);
                  }}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                >
                  <option value="all">Semua Jenis Izin</option>
                  <option value="keluar_sebentar">Keluar Sebentar (Kembali)</option>
                  <option value="pulang">Izin Pulang (Sakit / Mendesak)</option>
                  <option value="dispen">Dispensasi Kegiatan</option>
                </select>
              </div>

              {/* Filter Status */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Kepatuhan</label>
                <select
                  value={rekapStatusFilter}
                  onChange={(e) => {
                    setRekapStatusFilter(e.target.value as any);
                    setRekapPage(1);
                  }}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                >
                  <option value="all">Semua Status</option>
                  <option value="aktif">Sedang Izin / Masih di Luar</option>
                  <option value="kembali">Sudah Kembali ke Sekolah</option>
                  <option value="pulang_tidak_kembali">Pulang & Tidak Kembali</option>
                </select>
              </div>

              {/* Search Box */}
              <div className="sm:col-span-2 md:col-span-2 lg:col-span-1">
                <label className="block font-semibold text-slate-700 mb-1">Cari Kata Kunci</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Nama / NIS / Alasan..."
                    value={rekapSearchTerm}
                    onChange={(e) => {
                      setRekapSearchTerm(e.target.value);
                      setRekapPage(1);
                    }}
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-normal text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Rekap KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Izin Sesuai Filter</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 font-mono tracking-tight">{rekapStats.total}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Surat Izin Terbit</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-xs font-semibold text-blue-900 uppercase tracking-wider">Keluar Sebentar</div>
              <div className="text-2xl font-bold text-blue-950 mt-1 font-mono tracking-tight">{rekapStats.keluarSebentarTotal}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {rekapStats.keluarKembali} Kembali • {rekapStats.keluarTidakKembali} Tdk Kembali
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-xs font-semibold text-rose-800 uppercase tracking-wider">Total Izin Pulang</div>
              <div className="text-2xl font-bold text-rose-900 mt-1 font-mono tracking-tight">
                {rekapStats.izinPulang + rekapStats.keluarTidakKembali}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {rekapStats.izinPulang} Sakit/Urgent + {rekapStats.keluarTidakKembali} Konfirmasi Pulang
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="text-xs font-semibold text-purple-800 uppercase tracking-wider">Total Dispensasi</div>
              <div className="text-2xl font-bold text-purple-900 mt-1 font-mono tracking-tight">{rekapStats.dispen}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Tugas & Kegiatan Sekolah</div>
            </div>
          </div>

          {/* Analytical Breakdown: Top Students & Top Classes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Top Students */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800">
                  <TrendingUp className="w-4 h-4 text-amber-600" />
                  <span>Siswa dengan Izin Terbanyak (Periode Ini)</span>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">Top 5</span>
              </div>

              {rekapStats.topStudents.length === 0 ? (
                <div className="text-center py-5 text-slate-400 text-xs italic">
                  Belum ada data perizinan siswa.
                </div>
              ) : (
                <div className="space-y-2">
                  {rekapStats.topStudents.map((st, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-slate-200 text-slate-800 font-bold flex items-center justify-center text-[10px]">
                          {i + 1}
                        </span>
                        <div>
                          <div className="font-bold text-slate-900">{st.name}</div>
                          <div className="text-[10px] text-slate-500">{st.className}</div>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-mono font-bold text-blue-950 text-xs bg-blue-100/70 px-2 py-0.5 rounded-md">
                          {st.count}x Izin
                        </span>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {st.pulang} Pulang • {st.keluar} Keluar • {st.dispen} Dispen
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Classes */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800">
                  <School className="w-4 h-4 text-blue-950" />
                  <span>Kelas dengan Frekuensi Izin Tertinggi</span>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">Top 5</span>
              </div>

              {rekapStats.topClasses.length === 0 ? (
                <div className="text-center py-5 text-slate-400 text-xs italic">
                  Belum ada data perizinan kelas.
                </div>
              ) : (
                <div className="space-y-2">
                  {rekapStats.topClasses.map((cls, i) => {
                    const percentage = rekapStats.total > 0 ? Math.round((cls.count / rekapStats.total) * 100) : 0;
                    return (
                      <div key={i} className="space-y-1 p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{cls.className}</span>
                          <span className="font-mono font-semibold text-slate-700">{cls.count} Surat ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-blue-950 h-full rounded-full transition-all"
                            style={{ width: `${Math.min(100, percentage)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Rekapitulasi Table */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Tabel Riwayat Rekapitulasi Izin KBM & Dispensasi
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Menampilkan {filteredRekapPermits.length} data surat izin.
                </p>
              </div>
            </div>

            {filteredRekapPermits.length === 0 ? (
              <div className="text-center py-12 bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <div className="text-xs font-bold text-slate-700">Tidak Ada Data Rekap Sesuai Kriteria Filter</div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Ubah pilihan periode tanggal atau kelas di filter bagian atas.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] font-bold tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-3.5 py-3 whitespace-nowrap">No</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Tanggal</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Siswa & Kelas</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Jenis Izin</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Waktu Keluar / Kembali</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Alasan / Keperluan</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Status Kepatuhan</th>
                        <th className="px-3.5 py-3 whitespace-nowrap">Guru Piket</th>
                        <th className="px-3.5 py-3 text-right whitespace-nowrap">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-normal text-slate-800">
                      {paginatedRekapPermits.map((p, idx) => {
                        const rowNumber = (rekapPage - 1) * rekapItemsPerPage + idx + 1;
                        return (
                          <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-3.5 py-3 text-slate-400 font-mono">{rowNumber}</td>
                            <td className="px-3.5 py-3 whitespace-nowrap font-medium text-slate-700">
                              {p.date}
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="font-bold text-slate-900">{p.studentName}</div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                                <span className="font-semibold text-blue-950">{p.className}</span>
                                {p.nis && <span className="font-mono text-slate-400">• {p.nis}</span>}
                              </div>
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">
                              {renderTypeBadge(p.type)}
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap font-mono">
                              <div className="font-semibold text-slate-900">Keluar: {p.timeOut}</div>
                              {p.timeIn ? (
                                <div className="text-[11px] text-emerald-700 font-semibold">
                                  Kembali: {p.timeIn}
                                </div>
                              ) : (
                                <div className="text-[10px] text-slate-400">-</div>
                              )}
                            </td>
                            <td className="px-3.5 py-3 max-w-xs">
                              <div className="text-slate-800">{p.reason}</div>
                              {p.notes && (
                                <div className="text-[11px] text-slate-500 italic mt-0.5">
                                  {p.notes}
                                </div>
                              )}
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">
                              {renderStatusBadge(p)}
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                              {p.approvedBy || '-'}
                            </td>
                            <td className="px-3.5 py-3 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => setPrintSlipPermit(p)}
                                  className="p-1.5 text-blue-950 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                                  title="Cetak Slip Izin KBM"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleOpenEditModal(p)}
                                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                  title="Edit Surat Izin"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setDeleteModalPermit(p)}
                                  className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                  title="Hapus Surat Izin"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <Pagination
                  currentPage={rekapPage}
                  totalPages={rekapTotalPages}
                  totalItems={filteredRekapPermits.length}
                  itemsPerPage={rekapItemsPerPage}
                  onPageChange={setRekapPage}
                  onItemsPerPageChange={(newVal) => {
                    setRekapItemsPerPage(newVal);
                    setRekapPage(1);
                  }}
                  itemLabel="surat izin"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: BUAT SURAT IZIN KBM BARU */}
      {/* ========================================================================= */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-blue-950" />
                <h3 className="font-bold text-base text-slate-900">Terbitkan Surat Izin KBM Baru</h3>
              </div>
              <button
                onClick={handleCloseCreateModal}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePermit} className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Tanggal Izin */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Tanggal Surat Izin</label>
                  <input
                    type="date"
                    value={permitDate}
                    onChange={(e) => setPermitDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  />
                </div>

                {/* Pilih Kelas */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Kelas Siswa</label>
                  <select
                    value={selectedClassId}
                    onChange={(e) => {
                      setSelectedClassId(e.target.value);
                      setStudentIdInput('');
                      setStudentNameInput('');
                      setNisInput('');
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  >
                    <option value="">-- Pilih Kelas --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Nama Siswa */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Nama Siswa</label>
                  {selectedClassId && currentClassStudents.length > 0 ? (
                    <select
                      value={studentIdInput}
                      onChange={(e) => handleStudentSelect(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                      required
                    >
                      <option value="">-- Pilih dari Database Siswa --</option>
                      {currentClassStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.nis})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="Ketik nama siswa..."
                      value={studentNameInput}
                      onChange={(e) => setStudentNameInput(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                      required
                    />
                  )}
                </div>

                {/* NIS */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">NIS (Nomor Induk Siswa)</label>
                  <input
                    type="text"
                    placeholder="e.g. 24251001"
                    value={nisInput}
                    onChange={(e) => setNisInput(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  />
                </div>

                {/* Jenis Izin */}
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1.5">Jenis Izin KBM</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <label className={`p-3 rounded-lg border cursor-pointer flex items-center gap-2.5 transition-all ${
                      permitType === 'keluar_sebentar'
                        ? 'bg-blue-50 border-blue-950 text-blue-950 font-bold'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}>
                      <input
                        type="radio"
                        name="permitType"
                        value="keluar_sebentar"
                        checked={permitType === 'keluar_sebentar'}
                        onChange={() => setPermitType('keluar_sebentar')}
                        className="hidden"
                      />
                      <Clock className="w-4 h-4 text-blue-950 shrink-0" />
                      <div>
                        <div className="font-bold text-xs">Keluar Sebentar</div>
                        <div className="text-[10px] text-slate-500 font-normal">Kembali ke sekolah</div>
                      </div>
                    </label>

                    <label className={`p-3 rounded-lg border cursor-pointer flex items-center gap-2.5 transition-all ${
                      permitType === 'pulang'
                        ? 'bg-rose-50 border-rose-600 text-rose-900 font-bold'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}>
                      <input
                        type="radio"
                        name="permitType"
                        value="pulang"
                        checked={permitType === 'pulang'}
                        onChange={() => setPermitType('pulang')}
                        className="hidden"
                      />
                      <LogOut className="w-4 h-4 text-rose-600 shrink-0" />
                      <div>
                        <div className="font-bold text-xs">Izin Pulang</div>
                        <div className="text-[10px] text-slate-500 font-normal">Sakit / Urgent</div>
                      </div>
                    </label>

                    <label className={`p-3 rounded-lg border cursor-pointer flex items-center gap-2.5 transition-all ${
                      permitType === 'dispen'
                        ? 'bg-purple-50 border-purple-600 text-purple-950 font-bold'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}>
                      <input
                        type="radio"
                        name="permitType"
                        value="dispen"
                        checked={permitType === 'dispen'}
                        onChange={() => setPermitType('dispen')}
                        className="hidden"
                      />
                      <Award className="w-4 h-4 text-purple-600 shrink-0" />
                      <div>
                        <div className="font-bold text-xs">Dispensasi KBM</div>
                        <div className="text-[10px] text-slate-500 font-normal">Lomba / Organisasi</div>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Jam Keluar */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Jam Keluar (WIB)</label>
                  <input
                    type="text"
                    placeholder="e.g. 09:30"
                    value={timeOut}
                    onChange={(e) => setTimeOut(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  />
                </div>

                {/* Estimasi Jam Kembali */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Estimasi Jam Kembali {permitType !== 'keluar_sebentar' && '(Opsional)'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 10:15 (Kosongkan jika pulang)"
                    value={expectedTimeIn}
                    onChange={(e) => setExpectedTimeIn(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  />
                </div>

                {/* Guru Piket Penyetuju */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Guru Piket Yang Menyetujui</label>
                  <input
                    type="text"
                    placeholder="Nama Guru Piket"
                    value={approvedBy}
                    onChange={(e) => setApprovedBy(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  />
                </div>

                {/* Alasan / Keperluan */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Alasan / Keperluan</label>
                  <input
                    type="text"
                    placeholder="e.g. Sakit demam tinggi / Beli materi praktek / Lomba OSIS"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-normal text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  />
                </div>

                {/* Catatan Tambahan */}
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1.5">Catatan Tambahan (Opsional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Sudah konfirmasi orang tua via WhatsApp / Surat dokter terlampir"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-normal text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseCreateModal}
                  className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-950 hover:bg-slate-800 text-white font-bold rounded-lg text-xs shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSubmitting ? 'Menyimpan...' : 'Terbitkan & Simpan Izin'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT SURAT IZIN KBM */}
      {/* ========================================================================= */}
      {editingPermit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-blue-950" />
                <h3 className="font-bold text-base text-slate-900">Edit Data Surat Izin KBM</h3>
              </div>
              <button
                onClick={() => setEditingPermit(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditPermit} className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Tanggal</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Kelas</label>
                  <select
                    value={editClassName}
                    onChange={(e) => setEditClassName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Nama Siswa</label>
                  <input
                    type="text"
                    value={editStudentName}
                    onChange={(e) => setEditStudentName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">NIS Siswa</label>
                  <input
                    type="text"
                    value={editNis}
                    onChange={(e) => setEditNis(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Jenis Izin</label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as KBMPermitType)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-blue-950 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  >
                    <option value="keluar_sebentar">Keluar Sebentar (Kembali)</option>
                    <option value="pulang">Izin Pulang (Sakit / Urgent)</option>
                    <option value="dispen">Dispensasi KBM</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Status Izin</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as KBMPermitStatus)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  >
                    <option value="aktif">Sedang Izin (Aktif)</option>
                    <option value="kembali">Sudah Kembali ke Sekolah</option>
                    <option value="pulang_tidak_kembali">Pulang & Tidak Kembali</option>
                    <option value="selesai">Selesai</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Jam Keluar</label>
                  <input
                    type="text"
                    value={editTimeOut}
                    onChange={(e) => setEditTimeOut(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Jam Kembali</label>
                  <input
                    type="text"
                    placeholder="e.g. 10:30"
                    value={editTimeIn}
                    onChange={(e) => setEditTimeIn(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Guru Piket Penyetuju</label>
                  <input
                    type="text"
                    value={editApprovedBy}
                    onChange={(e) => setEditApprovedBy(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Alasan / Keperluan</label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-normal text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1.5">Catatan Tambahan</label>
                  <input
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-normal text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingPermit(null)}
                  className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2 bg-blue-950 hover:bg-slate-800 text-white font-bold rounded-lg text-xs shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>{isUpdating ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: QUICK ACTION TANDAI KEMBALI */}
      {/* ========================================================================= */}
      {returnModalPermit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-emerald-700 border-b border-slate-100 pb-3">
              <UserCheck className="w-5 h-5 shrink-0" />
              <div>
                <h3 className="font-bold text-base text-slate-900">Tandai Siswa Sudah Kembali</h3>
                <p className="text-xs text-slate-500">Konfirmasi siswa telah masuk kembali ke lingkungan sekolah/KBM.</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg space-y-1 text-xs">
              <div className="font-bold text-slate-900">{returnModalPermit.studentName} ({returnModalPermit.className})</div>
              <div className="text-slate-600">Alasan Keluar: <span className="font-semibold text-slate-800">{returnModalPermit.reason}</span></div>
              <div className="text-slate-600">Jam Keluar: <span className="font-mono font-bold text-slate-900">{returnModalPermit.timeOut} WIB</span></div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Jam Kembali Aktual (WIB)</label>
                <input
                  type="text"
                  value={returnTimeInput}
                  onChange={(e) => setReturnTimeInput(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Catatan Tambahan (Opsional)</label>
                <input
                  type="text"
                  placeholder="e.g. Masuk kelas tepat waktu"
                  value={returnNotesInput}
                  onChange={(e) => setReturnNotesInput(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-950 focus:border-blue-950 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setReturnModalPermit(null)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReturn}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Konfirmasi Kembali</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: QUICK ACTION PULANG & TIDAK KEMBALI */}
      {/* ========================================================================= */}
      {notReturningModalPermit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-700 border-b border-slate-100 pb-3">
              <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
              <div>
                <h3 className="font-bold text-base text-slate-900">Ubah Status: Pulang Tidak Kembali</h3>
                <p className="text-xs text-slate-500">Siswa yang awalnya keluar sebentar namun diizinkan pulang ke rumah.</p>
              </div>
            </div>

            <div className="bg-amber-50/50 border border-amber-200 p-3 rounded-lg space-y-1 text-xs">
              <div className="font-bold text-slate-900">{notReturningModalPermit.studentName} ({notReturningModalPermit.className})</div>
              <div className="text-slate-600">Jam Keluar: <span className="font-mono font-bold text-slate-900">{notReturningModalPermit.timeOut} WIB</span></div>
              <div className="text-amber-800 text-[11px] font-medium mt-1">
                Perubahan ini akan mencatat siswa sebagai izin pulang permanen pada hari ini.
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Keterangan / Alasan Tidak Kembali</label>
                <textarea
                  rows={3}
                  value={notReturningReasonInput}
                  onChange={(e) => setNotReturningReasonInput(e.target.value)}
                  placeholder="e.g. Kondisi fisik drop dijemput orang tua / Urusan keluarga mendadak"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setNotReturningModalPermit(null)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmNotReturning}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Simpan Status Pulang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: KONFIRMASI HAPUS */}
      {/* ========================================================================= */}
      {deleteModalPermit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-rose-600 border-b border-slate-100 pb-3">
              <Trash2 className="w-5 h-5 shrink-0" />
              <div>
                <h3 className="font-bold text-base text-slate-900">Hapus Surat Izin KBM</h3>
                <p className="text-xs text-slate-500">Tindakan ini akan menghapus data izin dari database secara permanen.</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg space-y-1 text-xs">
              <div className="font-bold text-slate-900">{deleteModalPermit.studentName} ({deleteModalPermit.className})</div>
              <div className="text-slate-600">Tanggal: <span className="font-semibold text-slate-800">{deleteModalPermit.date}</span></div>
              <div className="text-slate-600">Alasan: <span className="font-semibold text-slate-800">{deleteModalPermit.reason}</span></div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteModalPermit(null)}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Ya, Hapus Izin</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: CETAK SLIP SURAT IZIN SISWA (SURAT JALAN KBM) */}
      {/* ========================================================================= */}
      {printSlipPermit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
            <div className="px-6 py-3.5 border-b border-slate-200 bg-white flex items-center justify-between no-print">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-blue-950" />
                <h3 className="font-bold text-sm text-slate-900">Slip Surat Izin KBM Siswa</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-blue-950 hover:bg-slate-800 text-white font-bold text-xs rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Slip</span>
                </button>
                <button
                  onClick={() => setPrintSlipPermit(null)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Slip Content Printable */}
            <div className="p-6 bg-white overflow-y-auto text-slate-900 font-sans space-y-4">
              {/* Slip Kop */}
              <KopSurat schoolProfile={schoolProfile} title="SURAT IZIN KELUAR KBM / DISPENSASI SISWA" />

              {/* Slip Metadata */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">No. Izin: </span>
                  <span className="font-mono font-bold">IZIN/{printSlipPermit.date.replace(/-/g, '')}/{printSlipPermit.id.slice(-4).toUpperCase()}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500">Hari & Tanggal: </span>
                  <span className="font-semibold">{formatIndonesianDate(printSlipPermit.date)}</span>
                </div>
              </div>

              {/* Student Details */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs space-y-1.5">
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">Nama Siswa</span>
                  <span className="col-span-2 font-bold text-slate-900">: {printSlipPermit.studentName}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">NIS / Kelas</span>
                  <span className="col-span-2 font-semibold text-slate-800">: {printSlipPermit.nis || '-'} / {printSlipPermit.className}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">Jenis Izin</span>
                  <span className="col-span-2 font-bold uppercase text-blue-950">: {printSlipPermit.type.replace('_', ' ')}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">Waktu Izin</span>
                  <span className="col-span-2 font-mono font-bold text-slate-900">: Jam Keluar {printSlipPermit.timeOut} WIB {printSlipPermit.timeIn ? `(Kembali: ${printSlipPermit.timeIn} WIB)` : ''}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-slate-500">Alasan / Keperluan</span>
                  <span className="col-span-2 font-medium italic text-slate-800">: {printSlipPermit.reason}</span>
                </div>
                {printSlipPermit.notes && (
                  <div className="grid grid-cols-3">
                    <span className="text-slate-500">Catatan</span>
                    <span className="col-span-2 text-slate-600">: {printSlipPermit.notes}</span>
                  </div>
                )}
              </div>

              <div className="text-[11px] text-slate-500 italic">
                * Slip ini wajib ditunjukkan kepada Petugas Satpam di gerbang sekolah dan diserahkan kembali kepada Guru Pengajar/Guru Piket saat masuk kembali ke kelas.
              </div>

              {/* Signature Blocks */}
              <div className="grid grid-cols-3 gap-2 text-center pt-4 text-xs">
                <div className="space-y-12">
                  <div className="font-semibold text-slate-600">Guru Pengajar / Mapel,</div>
                  <div className="border-b border-slate-400 w-3/4 mx-auto" />
                </div>
                <div className="space-y-12">
                  <div className="font-semibold text-slate-600">Petugas Keamanan / Satpam,</div>
                  <div className="border-b border-slate-400 w-3/4 mx-auto" />
                </div>
                <div className="space-y-12">
                  <div className="font-semibold text-slate-600">Guru Piket Bertugas,</div>
                  <div className="border-b border-slate-900 w-3/4 mx-auto font-bold text-slate-900">
                    {printSlipPermit.approvedBy || 'Guru Piket'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 7: CETAK LAPORAN REKAPITULASI RESMI */}
      {/* ========================================================================= */}
      {showPrintRekapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-4xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
            <div className="px-6 py-3.5 border-b border-slate-200 bg-white flex items-center justify-between no-print">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-blue-950" />
                <h3 className="font-bold text-sm text-slate-900">Cetak Laporan Rekapitulasi Izin KBM Siswa</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-blue-950 hover:bg-slate-800 text-white font-bold text-xs rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Laporan</span>
                </button>
                <button
                  onClick={() => setShowPrintRekapModal(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-8 bg-white overflow-y-auto text-slate-900 font-sans space-y-5">
              {/* Formal Letterhead */}
              <KopSurat 
                schoolProfile={schoolProfile} 
                title="LAPORAN REKAPITULASI SURAT IZIN KBM & DISPENSASI SISWA" 
              />

              {/* Report Metadata */}
              <div className="grid grid-cols-2 text-xs">
                <div className="space-y-1">
                  <div>Filter Periode: <span className="font-bold">{rekapPeriod === 'this_month' ? 'Bulan Ini' : rekapPeriod === 'today' ? 'Hari Ini' : rekapPeriod === 'last7' ? '7 Hari Terakhir' : rekapPeriod === 'custom' ? `${rekapStartDate} s.d ${rekapEndDate}` : 'Semua Data'}</span></div>
                  <div>Filter Kelas: <span className="font-bold">{rekapClassFilter === 'all' ? 'Semua Kelas' : rekapClassFilter}</span></div>
                </div>
                <div className="text-right space-y-1">
                  <div>Tanggal Dicetak: <span className="font-bold">{formatIndonesianDate(todayStr)}</span></div>
                  <div>Total Data: <span className="font-bold font-mono">{filteredRekapPermits.length} Surat Izin</span></div>
                </div>
              </div>

              {/* Report Summary Cards */}
              <div className="grid grid-cols-4 gap-2 text-xs border border-slate-200 p-3 rounded-lg bg-slate-50 text-center">
                <div>
                  <div className="text-slate-500 text-[10px] uppercase font-semibold">Total Izin</div>
                  <div className="text-lg font-bold text-slate-900 font-mono">{rekapStats.total}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px] uppercase font-semibold">Keluar Sebentar</div>
                  <div className="text-lg font-bold text-blue-950 font-mono">{rekapStats.keluarSebentarTotal}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px] uppercase font-semibold">Izin Pulang</div>
                  <div className="text-lg font-bold text-rose-900 font-mono">{rekapStats.izinPulang + rekapStats.keluarTidakKembali}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px] uppercase font-semibold">Dispensasi</div>
                  <div className="text-lg font-bold text-purple-900 font-mono">{rekapStats.dispen}</div>
                </div>
              </div>

              {/* Table */}
              <table className="w-full text-left text-xs border border-slate-300">
                <thead className="bg-slate-100 uppercase text-[10px] font-bold border-b border-slate-300">
                  <tr>
                    <th className="p-2 border-r border-slate-300">No</th>
                    <th className="p-2 border-r border-slate-300">Tanggal</th>
                    <th className="p-2 border-r border-slate-300">NIS & Nama Siswa</th>
                    <th className="p-2 border-r border-slate-300">Kelas</th>
                    <th className="p-2 border-r border-slate-300">Jenis Izin</th>
                    <th className="p-2 border-r border-slate-300">Waktu (Out/In)</th>
                    <th className="p-2 border-r border-slate-300">Alasan / Keperluan</th>
                    <th className="p-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRekapPermits.map((p, idx) => (
                    <tr key={p.id}>
                      <td className="p-2 font-mono border-r border-slate-300">{idx + 1}</td>
                      <td className="p-2 whitespace-nowrap border-r border-slate-300">{p.date}</td>
                      <td className="p-2 font-semibold border-r border-slate-300">
                        {p.studentName} {p.nis && <span className="font-mono text-slate-500 font-normal">({p.nis})</span>}
                      </td>
                      <td className="p-2 border-r border-slate-300 font-medium">{p.className}</td>
                      <td className="p-2 uppercase text-[10px] font-bold border-r border-slate-300">{p.type.replace('_', ' ')}</td>
                      <td className="p-2 font-mono border-r border-slate-300 whitespace-nowrap">
                        {p.timeOut} {p.timeIn ? `→ ${p.timeIn}` : ''}
                      </td>
                      <td className="p-2 border-r border-slate-300">{p.reason}</td>
                      <td className="p-2 text-[11px] font-medium">
                        {p.status === 'kembali' || p.status === 'selesai'
                          ? 'Kembali'
                          : p.status === 'pulang_tidak_kembali'
                          ? 'Pulang (Tdk Kembali)'
                          : 'Sedang di Luar'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Signature section */}
              <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs">
                <div className="space-y-16">
                  <div>
                    <div>Mengetahui,</div>
                    <div className="font-bold">Kepala {schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK'}</div>
                  </div>
                  <div className="space-y-1">
                    <div className="border-b border-slate-900 w-3/4 mx-auto font-bold">
                      {schoolProfile?.headmasterName ? `( ${schoolProfile.headmasterName} )` : '( .................................................. )'}
                    </div>
                    {schoolProfile?.headmasterNip && (
                      <div className="text-[11px] text-slate-600">NIP. {schoolProfile.headmasterNip}</div>
                    )}
                  </div>
                </div>

                <div className="space-y-16">
                  <div>
                    <div>{schoolProfile?.city || 'Depok'}, {formatIndonesianDate(todayStr)}</div>
                    <div className="font-bold">Koordinator Guru Piket</div>
                  </div>
                  <div className="space-y-1">
                    <div className="border-b border-slate-900 w-3/4 mx-auto font-bold">
                      ( {schoolProfile?.piketLeaderName || currentUser?.name || 'Guru Piket'} )
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
