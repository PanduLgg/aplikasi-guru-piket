import React, { useState, useMemo } from 'react';
import { 
  AlertTriangle, 
  Plus, 
  Search, 
  Filter, 
  ShieldAlert, 
  User, 
  Calendar, 
  Clock, 
  FileText, 
  CheckCircle2, 
  Clock3, 
  Trash2, 
  Pencil, 
  Printer, 
  Eye, 
  X, 
  Award, 
  AlertCircle, 
  TrendingUp, 
  GraduationCap, 
  Check, 
  Layers
} from 'lucide-react';
import { 
  Student, 
  ClassModel, 
  ViolationRule, 
  StudentViolationRecord, 
  UserAccount, 
  SANCTION_TIERS,
  SchoolProfile 
} from '../types';
import { 
  addViolationRecord, 
  updateViolationRecord, 
  deleteViolationRecord 
} from '../lib/firebase';
import { Pagination } from './Pagination';
import { KopSurat } from './KopSurat';

interface PelanggaranViewProps {
  students: Student[];
  classes: ClassModel[];
  violations: StudentViolationRecord[];
  violationRules: ViolationRule[];
  currentUser: UserAccount | null;
  schoolProfile?: SchoolProfile;
}

export const PelanggaranView: React.FC<PelanggaranViewProps> = ({
  students,
  classes,
  violations,
  violationRules,
  currentUser,
  schoolProfile
}) => {
  const [activeTab, setActiveTab] = useState<'log' | 'siswa_summary' | 'panduan_sanksi'>('log');
  
  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Pagination for Log
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Pagination for Student Summary
  const [studentPage, setStudentPage] = useState(1);
  const [studentItemsPerPage, setStudentItemsPerPage] = useState(10);

  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingViolation, setEditingViolation] = useState<StudentViolationRecord | null>(null);
  const [viewingStudentDetail, setViewingStudentDetail] = useState<Student | null>(null);
  const [printRecord, setPrintRecord] = useState<StudentViolationRecord | null>(null);
  const [pembinaanModalRecord, setPembinaanModalRecord] = useState<StudentViolationRecord | null>(null);
  const [pembinaanNotesInput, setPembinaanNotesInput] = useState('');
  const [pembinaanStatusInput, setPembinaanStatusInput] = useState<'tercatat' | 'dalam_pembinaan' | 'selesai_pembinaan'>('selesai_pembinaan');

  // Add/Edit Form State
  const [formClassId, setFormClassId] = useState('');
  const [formStudentId, setFormStudentId] = useState('');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formTime, setFormTime] = useState(() => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':'));
  const [formCategory, setFormCategory] = useState<string>('');
  const [formRuleId, setFormRuleId] = useState<string>('');
  const [formCustomPoints, setFormCustomPoints] = useState<number>(0);
  const [formDescription, setFormDescription] = useState('');
  const [formSanction, setFormSanction] = useState('');
  const [formReportedBy, setFormReportedBy] = useState(currentUser?.name || 'Guru Piket');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Student Map for fast lookup by ID or NIS
  const studentMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach(s => {
      map.set(s.id, s);
      if (s.nis) map.set(`nis_${s.nis}`, s);
    });
    return map;
  }, [students]);

  // Class Map for fast lookup
  const classMap = useMemo(() => {
    const map = new Map<string, string>();
    classes.forEach(c => map.set(c.id, c.name));
    return map;
  }, [classes]);

  // Rule Map for fast lookup
  const ruleMap = useMemo(() => {
    const map = new Map<string, ViolationRule>();
    violationRules.forEach(r => map.set(r.id, r));
    return map;
  }, [violationRules]);

  // Calculate Cumulative Violation Points per Student
  // Points stick with the student even if they move classes or advance
  const studentViolationStats = useMemo(() => {
    const stats = new Map<string, {
      student: Student;
      totalPoints: number;
      violationCount: number;
      activeCases: number;
      completedCases: number;
      records: StudentViolationRecord[];
    }>();

    // Initialize all students with 0 points
    students.forEach(s => {
      // Primary deduplication key: NIS or ID
      const key = s.nis && !s.nis.startsWith('NIS') ? `nis_${s.nis}` : s.id;
      stats.set(key, {
        student: s,
        totalPoints: 0,
        violationCount: 0,
        activeCases: 0,
        completedCases: 0,
        records: []
      });
    });

    // Accumulate violations
    violations.forEach(v => {
      const studentObj = students.find(s => s.id === v.studentId || (v.nis && s.nis === v.nis));
      const key = (studentObj?.nis && !studentObj.nis.startsWith('NIS')) 
        ? `nis_${studentObj.nis}` 
        : (studentObj?.id || v.studentId);
      
      let entry = stats.get(key);
      if (!entry && studentObj) {
        entry = {
          student: studentObj,
          totalPoints: 0,
          violationCount: 0,
          activeCases: 0,
          completedCases: 0,
          records: []
        };
        stats.set(key, entry);
      }

      if (entry) {
        entry.totalPoints += (v.points || 0);
        entry.violationCount += 1;
        if (v.status === 'selesai_pembinaan') {
          entry.completedCases += 1;
        } else {
          entry.activeCases += 1;
        }
        entry.records.push(v);
      }
    });

    return Array.from(stats.values());
  }, [students, violations]);

  // Overall quick stats
  const summaryStats = useMemo(() => {
    const totalViolations = violations.length;
    const studentsWithPoints = studentViolationStats.filter(s => s.totalPoints > 0).length;
    const pendingCases = violations.filter(v => v.status !== 'selesai_pembinaan').length;
    const resolvedCases = violations.filter(v => v.status === 'selesai_pembinaan').length;
    const totalPointsGiven = violations.reduce((acc, v) => acc + (v.points || 0), 0);

    return {
      totalViolations,
      studentsWithPoints,
      pendingCases,
      resolvedCases,
      totalPointsGiven
    };
  }, [violations, studentViolationStats]);

  // Helper to determine sanction tier based on points
  const getSanctionTier = (points: number) => {
    if (points <= 0) return null;
    return SANCTION_TIERS.find(t => points >= t.minPoints && points <= t.maxPoints) || SANCTION_TIERS[SANCTION_TIERS.length - 1];
  };

  // Filtered Students for the Add/Edit form dropdown based on selected class
  const formClassStudents = useMemo(() => {
    if (!formClassId) return [];
    return students.filter(s => s.classId === formClassId);
  }, [students, formClassId]);

  // Filtered Violation Rules for Add/Edit Form based on selected category
  const formCategoryRules = useMemo(() => {
    if (!formCategory) return violationRules;
    return violationRules.filter(r => r.category === formCategory);
  }, [violationRules, formCategory]);

  // Handle Rule Selection in Form -> auto fill points and suggest sanction
  const handleRuleChange = (ruleId: string) => {
    setFormRuleId(ruleId);
    const rule = ruleMap.get(ruleId);
    if (rule) {
      setFormCustomPoints(rule.points);
      if (!formCategory) setFormCategory(rule.category);
      if (!formSanction) setFormSanction(rule.defaultSanction || '');
    }
  };

  // Filtered Log Violations
  const filteredViolations = useMemo(() => {
    return violations.filter(v => {
      const matchSearch = !searchQuery || 
        v.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.nis && v.nis.toLowerCase().includes(searchQuery.toLowerCase())) ||
        v.violationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.notes && v.notes.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchClass = !selectedClassFilter || v.classId === selectedClassFilter;
      const matchCategory = !selectedCategoryFilter || v.category === selectedCategoryFilter;
      const matchStatus = !selectedStatusFilter || v.status === selectedStatusFilter;
      const matchDate = !dateFilter || v.date === dateFilter;

      return matchSearch && matchClass && matchCategory && matchStatus && matchDate;
    });
  }, [violations, searchQuery, selectedClassFilter, selectedCategoryFilter, selectedStatusFilter, dateFilter]);

  // Paginated Log Violations
  const paginatedViolations = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredViolations.slice(start, start + itemsPerPage);
  }, [filteredViolations, currentPage, itemsPerPage]);

  // Filtered & Sorted Student Summary
  const filteredStudentSummaries = useMemo(() => {
    let result = studentViolationStats.filter(item => {
      const matchSearch = !searchQuery || 
        item.student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.student.nis && item.student.nis.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.student.className && item.student.className.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchClass = !selectedClassFilter || item.student.classId === selectedClassFilter;

      return matchSearch && matchClass;
    });

    // Sort by highest violation points first
    result.sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return a.student.name.localeCompare(b.student.name);
    });

    return result;
  }, [studentViolationStats, searchQuery, selectedClassFilter]);

  // Paginated Student Summaries
  const paginatedStudentSummaries = useMemo(() => {
    const start = (studentPage - 1) * studentItemsPerPage;
    return filteredStudentSummaries.slice(start, start + studentItemsPerPage);
  }, [filteredStudentSummaries, studentPage, studentItemsPerPage]);

  // Reset Add Form
  const resetForm = () => {
    setFormClassId('');
    setFormStudentId('');
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':'));
    setFormCategory('');
    setFormRuleId('');
    setFormCustomPoints(0);
    setFormDescription('');
    setFormSanction('');
    setFormReportedBy(currentUser?.name || 'Guru Piket');
    setEditingViolation(null);
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    resetForm();
    setShowAddModal(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (v: StudentViolationRecord) => {
    setEditingViolation(v);
    setFormClassId(v.classId);
    setFormStudentId(v.studentId);
    setFormDate(v.date);
    setFormTime(v.time);
    setFormCategory(v.category);
    setFormRuleId(v.ruleId);
    setFormCustomPoints(v.points);
    setFormDescription(v.notes || '');
    setFormSanction(v.sanction || '');
    setFormReportedBy(v.reportedBy);
    setShowAddModal(true);
  };

  // Submit Violation (Add / Edit)
  const handleSubmitViolation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStudentId || !formRuleId) {
      setFeedbackMsg({ type: 'error', text: 'Pilih siswa dan jenis pelanggaran terlebih dahulu!' });
      return;
    }

    const selectedStudent = students.find(s => s.id === formStudentId);
    const selectedRule = ruleMap.get(formRuleId);

    if (!selectedStudent || !selectedRule) {
      setFeedbackMsg({ type: 'error', text: 'Data siswa atau aturan pelanggaran tidak valid.' });
      return;
    }

    setIsSubmitting(true);
    setFeedbackMsg(null);

    try {
      if (editingViolation) {
        // Update existing record
        await updateViolationRecord(editingViolation.id, {
          studentId: selectedStudent.id,
          studentName: selectedStudent.name,
          nis: selectedStudent.nis || '',
          classId: formClassId || selectedStudent.classId,
          className: classMap.get(formClassId || selectedStudent.classId) || selectedStudent.className || '',
          ruleId: selectedRule.id,
          ruleCode: selectedRule.code,
          ruleName: selectedRule.name,
          violationName: selectedRule.name,
          category: selectedRule.category,
          points: Number(formCustomPoints) || selectedRule.points,
          date: formDate,
          time: formTime,
          notes: formDescription,
          sanction: formSanction || selectedRule.defaultSanction || '',
          reportedBy: formReportedBy || currentUser?.name || 'Guru Piket'
        });
        setFeedbackMsg({ type: 'success', text: 'Data pelanggaran berhasil diperbarui!' });
      } else {
        // Add new record
        await addViolationRecord({
          studentId: selectedStudent.id,
          studentName: selectedStudent.name,
          nis: selectedStudent.nis || '',
          classId: formClassId || selectedStudent.classId,
          className: classMap.get(formClassId || selectedStudent.classId) || selectedStudent.className || '',
          ruleId: selectedRule.id,
          ruleCode: selectedRule.code,
          ruleName: selectedRule.name,
          violationName: selectedRule.name,
          category: selectedRule.category,
          points: Number(formCustomPoints) || selectedRule.points,
          date: formDate,
          time: formTime,
          notes: formDescription,
          sanction: formSanction || selectedRule.defaultSanction || '',
          status: 'tercatat',
          reportedBy: formReportedBy || currentUser?.name || 'Guru Piket'
        });
        setFeedbackMsg({ type: 'success', text: 'Pelanggaran siswa berhasil dicatat dan poin telah diakumulasikan!' });
      }

      setShowAddModal(false);
      resetForm();
    } catch (err) {
      console.error('Error saving violation:', err);
      setFeedbackMsg({ type: 'error', text: `Gagal menyimpan pelanggaran: ${err instanceof Error ? err.message : String(err)}` });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Violation
  const handleDeleteViolation = async (id: string, name: string) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus catatan pelanggaran untuk "${name}"? Poin akan berkurang otomatis.`)) {
      return;
    }

    try {
      await deleteViolationRecord(id);
      setFeedbackMsg({ type: 'success', text: 'Catatan pelanggaran berhasil dihapus.' });
    } catch (err) {
      console.error('Error deleting violation:', err);
      setFeedbackMsg({ type: 'error', text: 'Gagal menghapus catatan pelanggaran.' });
    }
  };

  // Quick Open Pembinaan Status Modal
  const handleOpenPembinaanModal = (v: StudentViolationRecord) => {
    setPembinaanModalRecord(v);
    setPembinaanNotesInput(v.rehabilitationNotes || '');
    setPembinaanStatusInput(v.status || 'selesai_pembinaan');
  };

  // Save Pembinaan Status Update
  const handleSavePembinaan = async () => {
    if (!pembinaanModalRecord) return;
    setIsSubmitting(true);
    try {
      await updateViolationRecord(pembinaanModalRecord.id, {
        status: pembinaanStatusInput,
        rehabilitationNotes: pembinaanNotesInput,
        handledBy: currentUser?.name || 'Guru Piket'
      });
      setFeedbackMsg({ type: 'success', text: 'Status pembinaan siswa berhasil diperbarui!' });
      setPembinaanModalRecord(null);
    } catch (err) {
      console.error('Error updating status:', err);
      setFeedbackMsg({ type: 'error', text: 'Gagal memperbarui status pembinaan.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Category Color Helper
  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'Kedisiplinan':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'Kerapihan':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Etika & Perilaku':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'Pelanggaran Berat':
        return 'bg-rose-50 text-rose-900 border-rose-300 font-extrabold';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  // Status Badge Helper
  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'selesai_pembinaan':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Selesai Pembinaan</span>
          </span>
        );
      case 'dalam_pembinaan':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <Clock3 className="w-3 h-3 text-amber-600" />
            <span>Dalam Pembinaan</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
            <AlertCircle className="w-3 h-3 text-rose-600" />
            <span>Tercatat</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Feedback Toast Notification */}
      {feedbackMsg && (
        <div className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs font-bold transition-all shadow-xs ${
          feedbackMsg.type === 'success' 
            ? 'bg-emerald-50 border-emerald-300 text-emerald-950' 
            : 'bg-rose-50 border-rose-300 text-rose-950'
        }`}>
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button 
            onClick={() => setFeedbackMsg(null)}
            className="text-slate-600 hover:text-slate-900 cursor-pointer text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Header Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700 shadow-xs">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Pelanggaran & Pembinaan Siswa
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-100 text-rose-800 border border-rose-200">
                  Sistem Poin Akumulatif
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-0.5">
                Pencatatan pelanggaran tata tertib, perhitungan poin otomatis, dan pemantauan tindak lanjut pembinaan siswa SMK Ekonomika Depok.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={handleOpenAddModal}
              className="px-4 py-2.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Catat Pelanggaran Siswa</span>
            </button>
          </div>
        </div>

        {/* Quick Stat Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Total Kasus Tercatat</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900">{summaryStats.totalViolations}</span>
              <span className="text-[11px] font-semibold text-slate-600">Kejadian</span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Total Poin Diberikan</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-rose-800">{summaryStats.totalPointsGiven}</span>
              <span className="text-[11px] font-semibold text-slate-600">Poin Akumulasi</span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Siswa Terkena Poin</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-amber-800">{summaryStats.studentsWithPoints}</span>
              <span className="text-[11px] font-semibold text-slate-600">dari {students.length} Siswa</span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Selesai Pembinaan</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-emerald-800">{summaryStats.resolvedCases}</span>
              <span className="text-[11px] font-semibold text-slate-600">({summaryStats.pendingCases} proses)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Internal Navigation Sub-tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('log')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'log'
              ? 'bg-rose-950 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Log Catatan Pelanggaran ({filteredViolations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('siswa_summary')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'siswa_summary'
              ? 'bg-rose-950 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Akumulasi Poin Siswa ({filteredStudentSummaries.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('panduan_sanksi')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'panduan_sanksi'
              ? 'bg-rose-950 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Pedoman Tingkat Sanksi</span>
        </button>
      </div>

      {/* TAB 1: LOG PELANGGARAN */}
      {activeTab === 'log' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
              {/* Search */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama siswa, NIS, atau pelanggaran..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-rose-500"
                />
              </div>

              {/* Class Filter */}
              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:bg-white focus:outline-hidden"
              >
                <option value="">Semua Kelas</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              {/* Category Filter */}
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:bg-white focus:outline-hidden"
              >
                <option value="">Semua Kategori</option>
                <option value="Kedisiplinan">Kedisiplinan</option>
                <option value="Kerapihan">Kerapihan</option>
                <option value="Etika & Perilaku">Etika & Perilaku</option>
                <option value="Pelanggaran Berat">Pelanggaran Berat</option>
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:bg-white focus:outline-hidden"
              >
                <option value="">Semua Status</option>
                <option value="tercatat">Tercatat</option>
                <option value="dalam_pembinaan">Dalam Pembinaan</option>
                <option value="selesai_pembinaan">Selesai Pembinaan</option>
              </select>

              {/* Date Filter */}
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:bg-white focus:outline-hidden"
              />
            </div>

            {/* Clear Filter Button */}
            {(searchQuery || selectedClassFilter || selectedCategoryFilter || selectedStatusFilter || dateFilter) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedClassFilter('');
                  setSelectedCategoryFilter('');
                  setSelectedStatusFilter('');
                  setDateFilter('');
                }}
                className="px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 rounded-lg border border-rose-200 transition-colors cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>

          {/* Violations Table Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase tracking-wider font-extrabold">
                    <th className="py-3 px-4">Waktu / Tanggal</th>
                    <th className="py-3 px-4">Nama Siswa & Rombel</th>
                    <th className="py-3 px-4">Jenis Pelanggaran</th>
                    <th className="py-3 px-4 text-center">Poin</th>
                    <th className="py-3 px-4">Sanksi / Pembinaan</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {paginatedViolations.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        <ShieldAlert className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-bold text-sm">Tidak ada catatan pelanggaran ditemukan</p>
                        <p className="text-xs text-slate-400 mt-0.5">Gunakan tombol "Catat Pelanggaran Siswa" di atas untuk menambahkan data baru.</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedViolations.map((v) => {
                      return (
                        <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                          {/* Date & Time */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-bold text-slate-900">{v.date}</div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" />
                              <span>{v.time || '-'} WIB</span>
                            </div>
                          </td>

                          {/* Student Info */}
                          <td className="py-3 px-4">
                            <div className="font-extrabold text-slate-900">{v.studentName}</div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <span className="font-mono bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                                NIS: {v.nis || '-'}
                              </span>
                              <span className="font-bold text-blue-900 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                                {v.className}
                              </span>
                            </div>
                          </td>

                          {/* Violation Info */}
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{v.violationName}</div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className={`px-2 py-0.2 rounded text-[10px] font-bold border ${getCategoryBadgeClass(v.category)}`}>
                                {v.category}
                              </span>
                              {v.notes && (
                                <span className="text-[11px] text-slate-500 italic max-w-xs truncate" title={v.notes}>
                                  "{v.notes}"
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Points */}
                          <td className="py-3 px-4 text-center">
                            <span className="inline-flex items-center justify-center min-w-[32px] px-2 py-1 bg-rose-100 border border-rose-300 text-rose-950 font-black text-xs rounded-lg shadow-2xs">
                              +{v.points}
                            </span>
                          </td>

                          {/* Sanction / Action */}
                          <td className="py-3 px-4">
                            <div className="text-slate-800 font-semibold">{v.sanction || 'Pembinaan Standar'}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              Pelapor: <span className="font-bold text-slate-700">{v.reportedBy}</span>
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3 px-4 text-center whitespace-nowrap">
                            <button
                              onClick={() => handleOpenPembinaanModal(v)}
                              className="cursor-pointer transition-transform active:scale-95"
                              title="Klik untuk mengubah status pembinaan"
                            >
                              {getStatusBadge(v.status)}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Print Slip */}
                              <button
                                onClick={() => setPrintRecord(v)}
                                className="p-1.5 text-slate-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                                title="Cetak Berita Acara / Surat Pelanggaran"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit */}
                              <button
                                onClick={() => handleOpenEditModal(v)}
                                className="p-1.5 text-slate-600 hover:text-amber-900 hover:bg-amber-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                                title="Edit Catatan Pelanggaran"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete */}
                              <button
                                onClick={() => handleDeleteViolation(v.id, v.studentName)}
                                className="p-1.5 text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                                title="Hapus Catatan Pelanggaran"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {filteredViolations.length > 0 && (
              <div className="p-4 border-t border-slate-100">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filteredViolations.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={setItemsPerPage}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AKUMULASI POIN PER SISWA */}
      {activeTab === 'siswa_summary' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari siswa untuk melihat akumulasi poin..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:bg-white focus:outline-hidden"
                />
              </div>

              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:bg-white focus:outline-hidden"
              >
                <option value="">Semua Rombel Kelas</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="text-xs font-bold text-slate-600">
              Menampilkan <span className="text-slate-900 font-extrabold">{filteredStudentSummaries.length}</span> siswa terdaftar
            </div>
          </div>

          {/* Student Cumulative Points Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase tracking-wider font-extrabold">
                    <th className="py-3 px-4 text-center w-12">No</th>
                    <th className="py-3 px-4">Siswa / Identitas</th>
                    <th className="py-3 px-4">Kelas / Rombel</th>
                    <th className="py-3 px-4 text-center">Total Pelanggaran</th>
                    <th className="py-3 px-4 text-center">Akumulasi Poin</th>
                    <th className="py-3 px-4">Tingkat Tindakan / Sanksi</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {paginatedStudentSummaries.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        <User className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-bold text-sm">Tidak ada data siswa yang cocok</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedStudentSummaries.map((item, idx) => {
                      const rank = (studentPage - 1) * studentItemsPerPage + idx + 1;
                      const tier = getSanctionTier(item.totalPoints);
                      const hasPoints = item.totalPoints > 0;

                      return (
                        <tr key={item.student.id} className={`hover:bg-slate-50 transition-colors ${hasPoints ? 'bg-rose-50/20' : ''}`}>
                          {/* Rank */}
                          <td className="py-3 px-4 text-center font-bold text-slate-600">
                            {hasPoints && rank <= 3 ? (
                              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-black text-white ${
                                rank === 1 ? 'bg-rose-600' : rank === 2 ? 'bg-amber-600' : 'bg-blue-600'
                              }`}>
                                {rank}
                              </span>
                            ) : (
                              <span>{rank}</span>
                            )}
                          </td>

                          {/* Student Name */}
                          <td className="py-3 px-4">
                            <div className="font-extrabold text-slate-900 flex items-center gap-2">
                              <span>{item.student.name}</span>
                              {item.student.gender && (
                                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                  item.student.gender === 'L' ? 'bg-blue-50 text-blue-800' : 'bg-pink-50 text-pink-800'
                                }`}>
                                  {item.student.gender}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                              NIS: {item.student.nis || '-'}
                            </div>
                          </td>

                          {/* Class */}
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              {item.student.className || classMap.get(item.student.classId) || '-'}
                            </span>
                          </td>

                          {/* Violation Count */}
                          <td className="py-3 px-4 text-center">
                            <span className={`font-bold ${item.violationCount > 0 ? 'text-rose-900' : 'text-slate-400'}`}>
                              {item.violationCount} Kali
                            </span>
                            {item.activeCases > 0 && (
                              <div className="text-[10px] text-amber-700 font-bold">
                                ({item.activeCases} aktif)
                              </div>
                            )}
                          </td>

                          {/* Cumulative Points */}
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-flex items-center justify-center min-w-[36px] px-2.5 py-1 rounded-lg font-black text-xs ${
                              item.totalPoints >= 100 
                                ? 'bg-rose-700 text-white animate-pulse'
                                : item.totalPoints >= 50
                                ? 'bg-rose-100 text-rose-900 border border-rose-300'
                                : item.totalPoints > 0
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}>
                              {item.totalPoints} Poin
                            </span>
                          </td>

                          {/* Sanction Tier */}
                          <td className="py-3 px-4">
                            {tier ? (
                              <div>
                                <span className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-extrabold border ${
                                  tier.tierLevel >= 4 
                                    ? 'bg-rose-100 text-rose-900 border-rose-300' 
                                    : tier.tierLevel >= 3 
                                    ? 'bg-orange-100 text-orange-900 border-orange-300'
                                    : 'bg-amber-50 text-amber-900 border-amber-200'
                                }`}>
                                  {tier.sanctionName}
                                </span>
                                <div className="text-[10px] text-slate-500 mt-0.5">
                                  Tindakan: <span className="font-semibold text-slate-700">{tier.action}</span>
                                </div>
                              </div>
                            ) : (
                              <span className="text-emerald-700 font-bold text-xs flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Siswa Bersih / Tidak Ada Poin</span>
                              </span>
                            )}
                          </td>

                          {/* Action */}
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => setViewingStudentDetail(item.student)}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ml-auto cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Riwayat</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {filteredStudentSummaries.length > 0 && (
              <div className="p-4 border-t border-slate-100">
                <Pagination
                  currentPage={studentPage}
                  totalItems={filteredStudentSummaries.length}
                  itemsPerPage={studentItemsPerPage}
                  onPageChange={setStudentPage}
                  onItemsPerPageChange={setStudentItemsPerPage}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PEDOMAN TINGKAT SANKSI */}
      {activeTab === 'panduan_sanksi' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
            <h2 className="text-lg font-black text-slate-900 mb-1">
              Pedoman Eskalasi Sanksi & Pembinaan Berdasarkan Poin Pelanggaran
            </h2>
            <p className="text-xs text-slate-600 mb-6">
              Sesuai dengan tata tertib SMK Ekonomika Depok, akumulasi poin berlaku sepanjang siswa menempuh pendidikan di sekolah.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SANCTION_TIERS.map((tier) => (
                <div 
                  key={tier.tierLevel}
                  className={`p-5 rounded-xl border flex flex-col justify-between ${
                    tier.tierLevel === 5 
                      ? 'bg-rose-50/80 border-rose-300' 
                      : tier.tierLevel === 4 
                      ? 'bg-orange-50/80 border-orange-300' 
                      : tier.tierLevel === 3
                      ? 'bg-amber-50/80 border-amber-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        tier.tierLevel >= 4 
                          ? 'bg-rose-200 text-rose-900' 
                          : 'bg-slate-200 text-slate-800'
                      }`}>
                        Tingkat {tier.tierLevel}
                      </span>
                      <span className="font-black text-xs text-slate-900">
                        {tier.minPoints} - {tier.maxPoints >= 999 ? 'Keatas' : `${tier.maxPoints} Poin`}
                      </span>
                    </div>

                    <h3 className="font-black text-sm text-slate-900 mb-1">
                      {tier.sanctionName}
                    </h3>
                    
                    <p className="text-xs text-slate-700 mb-3">
                      {tier.action}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 text-[11px] text-slate-600 flex items-center justify-between">
                    <span>Pelaksana / Penanggung Jawab:</span>
                    <span className="font-bold text-slate-900">{tier.handledBy}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD / EDIT VIOLATION MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center border border-rose-200">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {editingViolation ? 'Edit Catatan Pelanggaran' : 'Catat Pelanggaran Siswa Baru'}
                  </h3>
                  <p className="text-xs text-slate-500">Pilih siswa dan aturan pelanggaran untuk mengisi poin otomatis.</p>
                </div>
              </div>
              <button 
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitViolation} className="space-y-4">
              {/* Class & Student Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    1. Pilih Rombel Kelas <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formClassId}
                    onChange={(e) => {
                      setFormClassId(e.target.value);
                      setFormStudentId('');
                    }}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="">-- Pilih Kelas --</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    2. Pilih Nama Siswa <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formStudentId}
                    onChange={(e) => setFormStudentId(e.target.value)}
                    required
                    disabled={!formClassId}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500 disabled:opacity-50"
                  >
                    <option value="">-- {formClassId ? 'Pilih Siswa' : 'Pilih Kelas Terlebih Dahulu'} --</option>
                    {formClassStudents.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.nis ? `NIS: ${s.nis}` : 'No NIS'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date and Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tanggal Kejadian <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Waktu / Jam Kejadian
                  </label>
                  <input
                    type="time"
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              {/* Violation Rule & Category */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kategori & Jenis Pelanggaran <span className="text-rose-600">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
                  <select
                    value={formCategory}
                    onChange={(e) => {
                      setFormCategory(e.target.value);
                      setFormRuleId('');
                    }}
                    className="sm:col-span-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden"
                  >
                    <option value="">Semua Kategori</option>
                    <option value="Kedisiplinan">Kedisiplinan</option>
                    <option value="Kerapihan">Kerapihan</option>
                    <option value="Etika & Perilaku">Etika & Perilaku</option>
                    <option value="Pelanggaran Berat">Pelanggaran Berat</option>
                  </select>

                  <select
                    value={formRuleId}
                    onChange={(e) => handleRuleChange(e.target.value)}
                    required
                    className="sm:col-span-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="">-- Pilih Jenis Pelanggaran --</option>
                    {formCategoryRules.map(r => (
                      <option key={r.id} value={r.id}>
                        [{r.code}] {r.name} (+{r.points} Poin)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Points & Sanction Box (Auto Calculated) */}
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider">Poin Pelanggaran Otomatis</span>
                  <div className="text-xs text-rose-900 font-semibold mt-0.5">
                    {formRuleId ? (ruleMap.get(formRuleId)?.description || ruleMap.get(formRuleId)?.name) : 'Pilih jenis pelanggaran di atas'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-rose-800">Poin:</span>
                  <input
                    type="number"
                    value={formCustomPoints}
                    onChange={(e) => setFormCustomPoints(Number(e.target.value))}
                    min={1}
                    className="w-16 px-2.5 py-1 bg-white border border-rose-300 rounded-lg text-center font-black text-rose-950 text-sm focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Description / Incident Location Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Keterangan Tambahan / Lokasi Kejadian (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Contoh: Ditemukan tidak memakai dasi saat apel pagi di lapangan..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-rose-500"
                />
              </div>

              {/* Sanction / Pembinaan Action */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sanksi & Tindak Lanjut Pembinaan yang Diberikan
                </label>
                <input
                  type="text"
                  value={formSanction}
                  onChange={(e) => setFormSanction(e.target.value)}
                  placeholder="Contoh: Peringatan lisan, merapikan atribut seragam, tugas piket..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-rose-500"
                />
              </div>

              {/* Reported By */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Guru Pelapor / Guru Piket
                </label>
                <input
                  type="text"
                  value={formReportedBy}
                  onChange={(e) => setFormReportedBy(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting && <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  <span>{editingViolation ? 'Simpan Perubahan' : 'Catat Pelanggaran'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: STUDENT VIOLATION HISTORY DETAIL MODAL */}
      {viewingStudentDetail && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 my-8">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-900 text-white flex items-center justify-center font-black text-lg">
                  {viewingStudentDetail.name.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {viewingStudentDetail.name}
                  </h3>
                  <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                    <span>NIS: {viewingStudentDetail.nis || '-'}</span>
                    <span>•</span>
                    <span className="font-bold text-blue-900">{viewingStudentDetail.className || classMap.get(viewingStudentDetail.classId)}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setViewingStudentDetail(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Student Cumulative Badge & Sanction Info */}
            {(() => {
              const studentRecs = violations.filter(v => v.studentId === viewingStudentDetail.id || (viewingStudentDetail.nis && v.nis === viewingStudentDetail.nis));
              const totalPts = studentRecs.reduce((sum, r) => sum + (r.points || 0), 0);
              const tier = getSanctionTier(totalPts);

              return (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Akumulasi Poin</span>
                      <div className="text-2xl font-black text-rose-900 mt-0.5">
                        {totalPts} Poin Pelanggaran
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tingkat Tindakan Disiplin</span>
                      <div className="mt-0.5">
                        {tier ? (
                          <span className="inline-block px-3 py-1 bg-rose-100 border border-rose-300 text-rose-950 font-extrabold text-xs rounded-lg">
                            {tier.sanctionName}
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-bold text-xs">
                            Siswa Bersih / Tidak Ada Poin
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* List of Violation Records for this Student */}
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                      Riwayat Pelanggaran Tercatat ({studentRecs.length})
                    </h4>

                    {studentRecs.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-200">
                        <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
                        <p className="text-xs font-bold text-slate-700">Siswa tidak memiliki catatan pelanggaran</p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {studentRecs.map((r) => (
                          <div key={r.id} className="p-3 bg-white border border-slate-200 rounded-xl flex items-start justify-between gap-3 text-xs">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-black text-slate-900">{r.violationName}</span>
                                <span className="px-1.5 py-0.2 bg-rose-100 text-rose-900 font-bold rounded text-[10px]">
                                  +{r.points} Poin
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {r.date} • Jam {r.time || '-'} • Kategori: {r.category}
                              </div>
                              {r.notes && (
                                <div className="text-[11px] text-slate-600 italic">
                                  "{r.notes}"
                                </div>
                              )}
                              <div className="text-[11px] text-slate-700">
                                Sanksi: <span className="font-semibold">{r.sanction || 'Pembinaan Standar'}</span>
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              {getStatusBadge(r.status)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="pt-3 border-t border-slate-100 text-right">
              <button
                onClick={() => setViewingStudentDetail(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: PEMBINAAN STATUS UPDATE MODAL */}
      {pembinaanModalRecord && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                Update Status Pembinaan
              </h3>
              <button onClick={() => setPembinaanModalRecord(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div className="font-bold text-slate-900">{pembinaanModalRecord.studentName}</div>
                <div className="text-slate-500 mt-0.5">{pembinaanModalRecord.className} • {pembinaanModalRecord.violationName} (+{pembinaanModalRecord.points} Poin)</div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Status Pembinaan:
                </label>
                <select
                  value={pembinaanStatusInput}
                  onChange={(e) => setPembinaanStatusInput(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-hidden"
                >
                  <option value="tercatat">Tercatat (Belum Ditindaklanjuti)</option>
                  <option value="dalam_pembinaan">Dalam Pembinaan (Sedang Proses)</option>
                  <option value="selesai_pembinaan">Selesai Pembinaan (Tuntas)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Tindak Lanjut Pembinaan:
                </label>
                <textarea
                  rows={3}
                  value={pembinaanNotesInput}
                  onChange={(e) => setPembinaanNotesInput(e.target.value)}
                  placeholder="Contoh: Siswa telah diberikan arahan lisan dan telah membersihkan perpustakaan..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPembinaanModalRecord(null)}
                className="px-3.5 py-1.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSavePembinaan}
                disabled={isSubmitting}
                className="px-4 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Status'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: PRINT SLIP / BERITA ACARA MODAL */}
      {printRecord && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-xl w-full p-8 shadow-2xl border border-slate-200 space-y-6 my-8 print:p-0 print:border-none print:shadow-none">
            {/* School Header */}
            <KopSurat 
              schoolProfile={schoolProfile} 
              title="SURAT PEMBERITAHUAN / BERITA ACARA PELANGGARAN SISWA" 
            />

            {/* Content Slip */}
            <div className="space-y-3 text-xs">
              <p className="text-slate-800 leading-relaxed">
                Telah dicatat dalam sistem tata tertib dan disiplin siswa {schoolProfile?.schoolName || 'SMK Ekonomika Depok'} pada:
              </p>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-600">Nama Siswa</span>
                  <span className="col-span-2 font-black text-slate-900">: {printRecord.studentName}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-600">NIS / Kelas</span>
                  <span className="col-span-2 font-bold text-slate-800">: {printRecord.nis || '-'} / {printRecord.className}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-600">Hari / Tanggal</span>
                  <span className="col-span-2 font-bold text-slate-800">: {printRecord.date} (Pukul {printRecord.time || '-'} WIB)</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-600">Jenis Pelanggaran</span>
                  <span className="col-span-2 font-black text-rose-900">: {printRecord.violationName}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-600">Kategori / Poin</span>
                  <span className="col-span-2 font-black text-slate-900">: {printRecord.category} (+{printRecord.points} Poin)</span>
                </div>
                {printRecord.notes && (
                  <div className="grid grid-cols-3 gap-2">
                    <span className="font-bold text-slate-600">Keterangan Kejadian</span>
                    <span className="col-span-2 text-slate-700 italic">: {printRecord.notes}</span>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-bold text-slate-600">Tindak Lanjut / Sanksi</span>
                  <span className="col-span-2 font-bold text-slate-900">: {printRecord.sanction || 'Pembinaan Wali Kelas / Guru Piket'}</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-600 italic">
                * Catatan: Poin ini terakumulasi dalam rekam jejak kedisiplinan siswa selama menempuh pendidikan di SMK Ekonomika Depok.
              </p>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-6 pt-6 text-center">
                <div>
                  <p className="text-[11px] text-slate-600">Siswa yang Bersangkutan,</p>
                  <div className="h-16" />
                  <p className="font-bold text-slate-900 border-t border-slate-300 pt-1 inline-block min-w-[140px]">
                    {printRecord.studentName}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-slate-600">Guru Piket / Pelapor,</p>
                  <div className="h-16" />
                  <p className="font-bold text-slate-900 border-t border-slate-300 pt-1 inline-block min-w-[140px]">
                    {printRecord.reportedBy}
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 print:hidden">
              <button
                onClick={() => setPrintRecord(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Lembar Berita Acara</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
