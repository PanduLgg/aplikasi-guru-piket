import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Upload, 
  Download, 
  Plus, 
  Trash2, 
  Pencil,
  UserPlus, 
  Users, 
  BookOpen, 
  X,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  CheckSquare,
  Square,
  Clock,
  Calendar,
  UserCheck,
  Copy,
  Save,
  Check,
  RotateCcw,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Student, ClassModel, Teacher, PiketScheduleDay, KBMPeriod, AcademicYearConfig } from '../types';
import { PIKET_SCHEDULE } from '../data/initialData';
import { Pagination } from './Pagination';
import { 
  addStudent, 
  updateStudent,
  deleteStudent,
  deleteBulkStudents,
  addTeacher, 
  updateTeacher,
  deleteTeacher,
  deleteBulkTeachers,
  addClass, 
  updateClass,
  deleteClass,
  deleteBulkClasses,
  updateDaySchedule,
  saveFullSchedule,
  updateAcademicConfig,
  batchUpdateStudents
} from '../lib/firebase';

interface MasterDataViewProps {
  students: Student[];
  classes: ClassModel[];
  teachers: Teacher[];
  piketSchedule?: Record<string, PiketScheduleDay>;
  academicConfig?: AcademicYearConfig;
}

export const MasterDataView: React.FC<MasterDataViewProps> = ({
  students,
  classes,
  teachers,
  piketSchedule,
  academicConfig = { academicYear: '2026/2027', semester: 'Ganjil' }
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'students' | 'teachers' | 'classes' | 'tahun_ajaran' | 'schedule_kbm' | 'piket_teachers' | 'import'>('students');


  // Single Add Forms per-kolom
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [newNis, setNewNis] = useState('');
  const [newName, setNewName] = useState('');
  const [newClassId, setNewClassId] = useState('');
  const [newGender, setNewGender] = useState<'L' | 'P'>('L');

  const [showTeacherForm, setShowTeacherForm] = useState(false);
  const [newTeacherCode, setNewTeacherCode] = useState('');
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherSubject, setNewTeacherSubject] = useState('');

  const [showClassForm, setShowClassForm] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<'X' | 'XI' | 'XII'>('X');
  const [newClassDept, setNewClassDept] = useState('AKL');

  // Edit States
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editNis, setEditNis] = useState('');
  const [editStudentName, setEditStudentName] = useState('');
  const [editStudentClassId, setEditStudentClassId] = useState('');
  const [editGender, setEditGender] = useState<'L' | 'P'>('L');

  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editTeacherCode, setEditTeacherCode] = useState('');
  const [editTeacherName, setEditTeacherName] = useState('');
  const [editTeacherSubject, setEditTeacherSubject] = useState('');

  const [editingClass, setEditingClass] = useState<ClassModel | null>(null);
  const [editClassName, setEditClassName] = useState('');
  const [editClassGrade, setEditClassGrade] = useState<'X' | 'XI' | 'XII'>('X');
  const [editClassDept, setEditClassDept] = useState('');

  // CSV/Excel Import States
  const [csvType, setCsvType] = useState<'students' | 'teachers' | 'classes'>('students');
  const [csvText, setCsvText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // KBM Schedule & Guru Piket Management States
  const currentScheduleMap = piketSchedule || PIKET_SCHEDULE;

  const [selectedScheduleDay, setSelectedScheduleDay] = useState<string>('SENIN');
  const [editingPeriods, setEditingPeriods] = useState<KBMPeriod[]>([]);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [scheduleSuccessMsg, setScheduleSuccessMsg] = useState<string | null>(null);

  // Academic Year & Semester Configuration State
  const [academicYearInput, setAcademicYearInput] = useState(academicConfig.academicYear);
  const [semesterInput, setSemesterInput] = useState<'Ganjil' | 'Genap'>(academicConfig.semester);
  const [isSavingAcademic, setIsSavingAcademic] = useState(false);
  const [academicMsg, setAcademicMsg] = useState<string | null>(null);

  useEffect(() => {
    setAcademicYearInput(academicConfig.academicYear);
    setSemesterInput(academicConfig.semester);
  }, [academicConfig]);

  const handleSaveAcademicConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academicYearInput.trim()) return;
    setIsSavingAcademic(true);
    setAcademicMsg(null);
    try {
      await updateAcademicConfig({
        academicYear: academicYearInput.trim(),
        semester: semesterInput
      });
      setAcademicMsg('Tahun Ajaran & Semester berhasil diperbarui di seluruh sistem!');
      setTimeout(() => setAcademicMsg(null), 3500);
    } catch (err) {
      console.error('Error saving academic config:', err);
      alert('Gagal memperbarui Tahun Ajaran & Semester.');
    } finally {
      setIsSavingAcademic(false);
    }
  };

  // Bulk Action Modals State
  const [showNaikKelasModal, setShowNaikKelasModal] = useState(false);
  const [naikKelasSourceGrade, setNaikKelasSourceGrade] = useState<'X' | 'XI'>('X');
  const [isProcessingNaikKelas, setIsProcessingNaikKelas] = useState(false);
  const [naikKelasSuccessMsg, setNaikKelasSuccessMsg] = useState<string | null>(null);

  const [showHapusLulusModal, setShowHapusLulusModal] = useState(false);
  const [isProcessingHapusLulus, setIsProcessingHapusLulus] = useState(false);

  // Naik Kelas Logic
  const handleNaikKelas = async () => {
    const sourceStudents = students.filter(s => {
      const cls = classes.find(c => c.id === s.classId || c.name === s.className);
      return cls ? cls.grade === naikKelasSourceGrade : false;
    });

    if (sourceStudents.length === 0) {
      alert(`Tidak ada siswa di Tingkat Kelas ${naikKelasSourceGrade} yang dapat dinaikkan.`);
      return;
    }

    const targetGrade = naikKelasSourceGrade === 'X' ? 'XI' : 'XII';
    if (!confirm(`Apakah Anda yakin ingin menaikkan ${sourceStudents.length} siswa dari Kelas ${naikKelasSourceGrade} ke Kelas ${targetGrade}?`)) {
      return;
    }

    setIsProcessingNaikKelas(true);
    setNaikKelasSuccessMsg(null);
    try {
      const updates: { id: string; className: string; classId: string }[] = [];

      sourceStudents.forEach(st => {
        const currentCls = classes.find(c => c.id === st.classId || c.name === st.className);
        if (!currentCls) return;

        // Try to find matching target class name (e.g. "X AKL 1" -> "XI AKL 1")
        const targetClassName = currentCls.name.replace(/^X\b/, 'XI').replace(/^XI\b/, 'XII');
        const targetCls = classes.find(c => c.name.toLowerCase() === targetClassName.toLowerCase() && c.grade === targetGrade);

        if (targetCls) {
          updates.push({
            id: st.id,
            className: targetCls.name,
            classId: targetCls.id
          });
        }
      });

      if (updates.length === 0) {
        alert(`Gagal mencocokkan kelas tujuan (${targetGrade}). Pastikan struktur kelas ${targetGrade} sudah terdaftar di Master Data Kelas.`);
        return;
      }

      await batchUpdateStudents(updates);
      setNaikKelasSuccessMsg(`Berhasil menaikkan kelas ${updates.length} siswa dari Tingkat ${naikKelasSourceGrade} ke ${targetGrade}!`);
      setTimeout(() => {
        setNaikKelasSuccessMsg(null);
        setShowNaikKelasModal(false);
      }, 3000);
    } catch (err) {
      console.error('Error promoting students:', err);
      alert('Gagal memproses kenaikan kelas massal.');
    } finally {
      setIsProcessingNaikKelas(false);
    }
  };

  // Hapus Siswa Kelas XII (Lulus)
  const handleHapusSiswaLulus = async () => {
    const xiiStudents = students.filter(s => {
      const cls = classes.find(c => c.id === s.classId || c.name === s.className);
      return cls ? cls.grade === 'XII' : s.className.toUpperCase().includes('XII');
    });

    if (xiiStudents.length === 0) {
      alert('Tidak ada data siswa Kelas XII (Lulus) di database.');
      return;
    }

    if (!confirm(`TINDAKAN SANGAT PENTING: Anda akan menghapus total ${xiiStudents.length} siswa Kelas XII (Alumni/Lulus) secara permanen. Pastikan Anda sudah mengunduh Backup Offline Excel terlebih dahulu.\n\nApakah Anda yakin?`)) {
      return;
    }

    setIsProcessingHapusLulus(true);
    try {
      const ids = xiiStudents.map(s => s.id);
      await deleteBulkStudents(ids);
      alert(`Berhasil menghapus ${ids.length} data siswa Kelas XII yang telah lulus!`);
      setShowHapusLulusModal(false);
    } catch (err) {
      console.error('Error purging graduated students:', err);
      alert('Gagal menghapus siswa lulus.');
    } finally {
      setIsProcessingHapusLulus(false);
    }
  };

  // Export Excel Functions
  const handleExportStudentsExcel = () => {
    const data = students.map((s, idx) => ({
      No: idx + 1,
      NIS: s.nis,
      'Nama Lengkap': s.name,
      Kelas: s.className,
      'Jenis Kelamin': s.gender === 'L' ? 'Laki-laki' : 'Perempuan'
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Siswa');
    XLSX.writeFile(workbook, `Master_Data_Siswa_SMK_Ekonomika_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleExportTeachersExcel = () => {
    const data = teachers.map((t, idx) => ({
      No: idx + 1,
      'Kode Guru': t.code,
      'Nama Lengkap': t.name,
      'Mata Pelajaran': t.subject
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Guru');
    XLSX.writeFile(workbook, `Master_Data_Guru_SMK_Ekonomika_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleExportClassesExcel = () => {
    const data = classes.map((c, idx) => {
      const totalSiswa = students.filter(s => s.classId === c.id || s.className === c.name).length;
      return {
        No: idx + 1,
        'Nama Kelas': c.name,
        Tingkat: c.grade,
        Jurusan: c.department,
        'Total Siswa': totalSiswa
      };
    });
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Kelas');
    XLSX.writeFile(workbook, `Master_Data_Kelas_SMK_Ekonomika_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleExportCompleteBackup = () => {
    const workbook = XLSX.utils.book_new();

    // Sheet 1: Siswa
    const dataSiswa = students.map((s, idx) => ({
      No: idx + 1,
      NIS: s.nis,
      'Nama Lengkap': s.name,
      Kelas: s.className,
      'Jenis Kelamin': s.gender === 'L' ? 'Laki-laki' : 'Perempuan'
    }));
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(dataSiswa), 'Siswa');

    // Sheet 2: Guru
    const dataGuru = teachers.map((t, idx) => ({
      No: idx + 1,
      'Kode Guru': t.code,
      'Nama Lengkap': t.name,
      'Mata Pelajaran': t.subject
    }));
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(dataGuru), 'Guru');

    // Sheet 3: Kelas
    const dataKelas = classes.map((c, idx) => {
      const totalSiswa = students.filter(s => s.classId === c.id || s.className === c.name).length;
      return {
        No: idx + 1,
        'Nama Kelas': c.name,
        Tingkat: c.grade,
        Jurusan: c.department,
        'Total Siswa': totalSiswa
      };
    });
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(dataKelas), 'Kelas');

    XLSX.writeFile(workbook, `Backup_Master_Data_SMK_Ekonomika_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Period Modal / Inline Form States

  const [showPeriodForm, setShowPeriodForm] = useState(false);
  const [editingPeriodIndex, setEditingPeriodIndex] = useState<number | null>(null);
  const [periodNumberInput, setPeriodNumberInput] = useState<number>(1);
  const [startTimeInput, setStartTimeInput] = useState<string>('07:00');
  const [endTimeInput, setEndTimeInput] = useState<string>('07:40');
  const [activityNameInput, setActivityNameInput] = useState<string>('');
  const [isSpecialActivity, setIsSpecialActivity] = useState<boolean>(false);

  // Daily Piket Teacher Management States
  const [selectedPiketDay, setSelectedPiketDay] = useState<string>('SENIN');
  const [customTeacherPiketName, setCustomTeacherPiketName] = useState<string>('');
  const [selectedTeacherForPiket, setSelectedTeacherForPiket] = useState<string>('');
  const [piketSuccessMsg, setPiketSuccessMsg] = useState<string | null>(null);
  const [editingPiketTeacher, setEditingPiketTeacher] = useState<{ dayKey: string; index: number; name: string } | null>(null);
  const [editingPiketTeacherName, setEditingPiketTeacherName] = useState<string>('');

  // Sync editingPeriods when selectedScheduleDay or currentScheduleMap changes
  useEffect(() => {
    const dayData = currentScheduleMap[selectedScheduleDay];
    if (dayData && dayData.periods) {
      setEditingPeriods([...dayData.periods]);
    } else {
      setEditingPeriods([]);
    }
  }, [selectedScheduleDay, currentScheduleMap]);

  // Open Form for Adding New Period
  const openAddPeriodForm = () => {
    setEditingPeriodIndex(null);
    setIsSpecialActivity(false);
    const maxPeriod = editingPeriods.reduce((max, p) => (p.periodNumber > max ? p.periodNumber : max), 0);
    setPeriodNumberInput(maxPeriod + 1);
    setStartTimeInput('07:00');
    setEndTimeInput('07:40');
    setActivityNameInput('');
    setShowPeriodForm(true);
  };

  // Open Form for Editing Existing Period
  const openEditPeriodForm = (index: number) => {
    const p = editingPeriods[index];
    if (!p) return;
    setEditingPeriodIndex(index);
    setIsSpecialActivity(p.periodNumber < 0);
    setPeriodNumberInput(p.periodNumber >= 0 ? p.periodNumber : 0);
    setStartTimeInput(p.startTime || '07:00');
    setEndTimeInput(p.endTime || '07:40');
    setActivityNameInput(p.activityName || '');
    setShowPeriodForm(true);
  };

  // Save or Add Period to local editing list & Auto-sync to Firestore
  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startTimeInput || !endTimeInput) return;

    const formattedRange = `${startTimeInput.replace(':', '.')} - ${endTimeInput.replace(':', '.')}`;
    const newPeriod: KBMPeriod = {
      periodNumber: isSpecialActivity ? -1 : Number(periodNumberInput),
      timeRange: formattedRange,
      startTime: startTimeInput,
      endTime: endTimeInput,
      activityName: activityNameInput.trim() || undefined
    };

    let updatedList = [...editingPeriods];
    if (editingPeriodIndex !== null && editingPeriodIndex >= 0) {
      updatedList[editingPeriodIndex] = newPeriod;
    } else {
      updatedList.push(newPeriod);
    }

    setEditingPeriods(updatedList);
    setShowPeriodForm(false);

    // Auto-save to Firestore
    try {
      const existingDayData = currentScheduleMap[selectedScheduleDay] || {
        dayName: selectedScheduleDay,
        teachers: [],
        periods: []
      };
      await updateDaySchedule(selectedScheduleDay, {
        ...existingDayData,
        dayName: selectedScheduleDay,
        periods: updatedList
      });
      setScheduleSuccessMsg(`Jam KBM berhasil diperbarui dan tersimpan ke database!`);
      setTimeout(() => setScheduleSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Error auto-saving schedule period:', err);
    }
  };

  // Delete Period & Auto-sync to Firestore
  const handleDeletePeriod = async (index: number) => {
    const updated = editingPeriods.filter((_, idx) => idx !== index);
    setEditingPeriods(updated);

    try {
      const existingDayData = currentScheduleMap[selectedScheduleDay] || {
        dayName: selectedScheduleDay,
        teachers: [],
        periods: []
      };
      await updateDaySchedule(selectedScheduleDay, {
        ...existingDayData,
        dayName: selectedScheduleDay,
        periods: updated
      });
      setScheduleSuccessMsg(`Sesi jam KBM berhasil dihapus dan tersimpan!`);
      setTimeout(() => setScheduleSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Error auto-deleting schedule period:', err);
    }
  };

  // Move Period UP / DOWN & Auto-sync to Firestore
  const handleMovePeriod = async (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === editingPeriods.length - 1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const list = [...editingPeriods];
    const temp = list[index];
    list[index] = list[targetIndex];
    list[targetIndex] = temp;
    setEditingPeriods(list);

    try {
      const existingDayData = currentScheduleMap[selectedScheduleDay] || {
        dayName: selectedScheduleDay,
        teachers: [],
        periods: []
      };
      await updateDaySchedule(selectedScheduleDay, {
        ...existingDayData,
        dayName: selectedScheduleDay,
        periods: list
      });
    } catch (err) {
      console.error('Error moving period:', err);
    }
  };

  // Sort Periods by Start Time & Auto-sync to Firestore
  const handleSortPeriodsByTime = async () => {
    const sorted = [...editingPeriods].sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    setEditingPeriods(sorted);

    try {
      const existingDayData = currentScheduleMap[selectedScheduleDay] || {
        dayName: selectedScheduleDay,
        teachers: [],
        periods: []
      };
      await updateDaySchedule(selectedScheduleDay, {
        ...existingDayData,
        dayName: selectedScheduleDay,
        periods: sorted
      });
      setScheduleSuccessMsg(`Urutan jam KBM telah dirapikan dan disimpan!`);
      setTimeout(() => setScheduleSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Error sorting periods:', err);
    }
  };

  // Save Current Day KBM Periods to Firestore
  const handleSaveDayScheduleToFirestore = async () => {
    try {
      setIsSavingSchedule(true);
      const existingDayData = currentScheduleMap[selectedScheduleDay] || {
        dayName: selectedScheduleDay,
        teachers: [],
        periods: []
      };

      const updatedDayData: PiketScheduleDay = {
        ...existingDayData,
        dayName: selectedScheduleDay,
        periods: editingPeriods
      };

      await updateDaySchedule(selectedScheduleDay, updatedDayData);
      setScheduleSuccessMsg(`Jadwal KBM Hari ${selectedScheduleDay} berhasil disimpan ke database!`);
      setTimeout(() => setScheduleSuccessMsg(null), 3500);
    } catch (err) {
      console.error('Error saving schedule:', err);
      alert('Gagal menyimpan jadwal KBM ke database.');
    } finally {
      setIsSavingSchedule(false);
    }
  };

  // Copy Current Day Schedule to All Work Days
  const handleCopyScheduleToAllDays = async () => {
    const confirmMsg = `Apakah Anda yakin ingin menerapkan susunan jam KBM hari ${selectedScheduleDay} ke SEMUA HARI KERJA (Senin - Sabtu)?`;
    if (!confirm(confirmMsg)) return;

    try {
      setIsSavingSchedule(true);
      const days = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
      for (const day of days) {
        const dayData = currentScheduleMap[day] || { dayName: day, teachers: [], periods: [] };
        await updateDaySchedule(day, {
          ...dayData,
          dayName: day,
          periods: editingPeriods
        });
      }
      setScheduleSuccessMsg(`Susunan jam KBM hari ${selectedScheduleDay} berhasil diterapkan ke semua hari kerja!`);
      setTimeout(() => setScheduleSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Error copying schedule:', err);
      alert('Gagal menyalin jadwal KBM ke hari lain.');
    } finally {
      setIsSavingSchedule(false);
    }
  };

  // Guru Piket Handlers
  const handleAddTeacherToPiket = async (dayKey: string) => {
    const teacherNameToAdd = selectedTeacherForPiket || customTeacherPiketName.trim();
    if (!teacherNameToAdd) return;

    const dayData = currentScheduleMap[dayKey] || { dayName: dayKey, teachers: [], periods: [] };
    if (dayData.teachers.includes(teacherNameToAdd)) {
      alert(`${teacherNameToAdd} sudah terdaftar sebagai Guru Piket hari ${dayKey}.`);
      return;
    }

    const updatedTeachers = [...dayData.teachers, teacherNameToAdd];
    try {
      await updateDaySchedule(dayKey, {
        ...dayData,
        teachers: updatedTeachers
      });
      setSelectedTeacherForPiket('');
      setCustomTeacherPiketName('');
      setPiketSuccessMsg(`Guru Piket hari ${dayKey} berhasil diperbarui.`);
      setTimeout(() => setPiketSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Error updating piket teacher:', err);
      alert('Gagal memperbarui data guru piket.');
    }
  };

  const handleRemoveTeacherFromPiket = async (dayKey: string, teacherIndex: number) => {
    const dayData = currentScheduleMap[dayKey];
    if (!dayData) return;

    const updatedTeachers = dayData.teachers.filter((_, idx) => idx !== teacherIndex);
    try {
      await updateDaySchedule(dayKey, {
        ...dayData,
        teachers: updatedTeachers
      });
      setPiketSuccessMsg(`Guru piket hari ${dayKey} berhasil dihapus.`);
      setTimeout(() => setPiketSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Error removing piket teacher:', err);
      alert('Gagal menghapus guru piket.');
    }
  };

  const handleOpenEditPiketTeacher = (dayKey: string, index: number, currentName: string) => {
    setEditingPiketTeacher({ dayKey, index, name: currentName });
    setEditingPiketTeacherName(currentName);
  };

  const handleSaveEditPiketTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPiketTeacher || !editingPiketTeacherName.trim()) return;

    const { dayKey, index } = editingPiketTeacher;
    const dayData = currentScheduleMap[dayKey] || { dayName: dayKey, teachers: [], periods: [] };

    const updatedTeachers = [...dayData.teachers];
    updatedTeachers[index] = editingPiketTeacherName.trim();

    try {
      await updateDaySchedule(dayKey, {
        ...dayData,
        teachers: updatedTeachers
      });
      setEditingPiketTeacher(null);
      setPiketSuccessMsg(`Nama Guru Piket hari ${dayKey} berhasil diperbarui!`);
      setTimeout(() => setPiketSuccessMsg(null), 3500);
    } catch (err) {
      console.error('Error editing piket teacher name:', err);
      alert('Gagal memperbarui nama guru piket.');
    }
  };

  const handleSaveAllPiketSchedule = async () => {
    try {
      setIsSavingSchedule(true);
      await saveFullSchedule(currentScheduleMap);
      setPiketSuccessMsg('Seluruh Jadwal & Petugas Guru Piket berhasil disimpan ke Cloud Database dan tersinkronisasi ke Dashboard!');
      setTimeout(() => setPiketSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Error saving all piket schedule:', err);
      alert('Gagal menyimpan jadwal guru piket.');
    } finally {
      setIsSavingSchedule(false);
    }
  };

  // Student Search, Filter, and Sort States
  const [studentSortField, setStudentSortField] = useState<'className' | 'nis' | 'name'>('className');
  const [studentSortOrder, setStudentSortOrder] = useState<'asc' | 'desc'>('asc');
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');

  // Teacher Search, Filter, and Sort States
  const [teacherSortField, setTeacherSortField] = useState<'name' | 'code' | 'subject'>('name');
  const [teacherSortOrder, setTeacherSortOrder] = useState<'asc' | 'desc'>('asc');
  const [teacherSearchTerm, setTeacherSearchTerm] = useState('');

  const handleSortTeacher = (field: 'name' | 'code' | 'subject') => {
    if (teacherSortField === field) {
      setTeacherSortOrder(teacherSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setTeacherSortField(field);
      setTeacherSortOrder('asc');
    }
  };

  const filteredAndSortedTeachers = React.useMemo(() => {
    let result = [...teachers];

    if (teacherSearchTerm.trim()) {
      const q = teacherSearchTerm.toLowerCase().trim();
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      let comparison = 0;
      if (teacherSortField === 'name') {
        comparison = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      } else if (teacherSortField === 'code') {
        comparison = a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' });
      } else if (teacherSortField === 'subject') {
        comparison = a.subject.localeCompare(b.subject, undefined, { sensitivity: 'base' });
      }

      if (comparison === 0) {
        comparison = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      }

      return teacherSortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [teachers, teacherSearchTerm, teacherSortField, teacherSortOrder]);

  const handleSortStudent = (field: 'className' | 'nis' | 'name') => {
    if (studentSortField === field) {
      setStudentSortOrder(studentSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setStudentSortField(field);
      setStudentSortOrder('asc');
    }
  };

  const filteredAndSortedStudents = React.useMemo(() => {
    let result = [...students];

    // Search filter
    if (studentSearchTerm.trim()) {
      const q = studentSearchTerm.toLowerCase().trim();
      result = result.filter(
        (s) => s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q)
      );
    }

    // Class filter
    if (studentClassFilter) {
      result = result.filter((s) => s.classId === studentClassFilter);
    }

    // Sorting
    result.sort((a, b) => {
      let comparison = 0;
      if (studentSortField === 'nis') {
        comparison = a.nis.localeCompare(b.nis, undefined, { numeric: true, sensitivity: 'base' });
      } else if (studentSortField === 'className') {
        comparison = a.className.localeCompare(b.className, undefined, { numeric: true, sensitivity: 'base' });
      } else if (studentSortField === 'name') {
        comparison = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      }

      // Secondary tie-breaker
      if (comparison === 0) {
        if (studentSortField !== 'className') {
          comparison = a.className.localeCompare(b.className, undefined, { numeric: true });
        } else {
          comparison = a.nis.localeCompare(b.nis, undefined, { numeric: true });
        }
      }

      return studentSortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [students, studentSearchTerm, studentClassFilter, studentSortField, studentSortOrder]);

  // Selection & Bulk Actions State
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [classSearchTerm, setClassSearchTerm] = useState('');
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const filteredAndSortedClasses = React.useMemo(() => {
    let result = [...classes];
    if (classSearchTerm.trim()) {
      const q = classSearchTerm.toLowerCase().trim();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.grade.toLowerCase().includes(q) ||
          c.department.toLowerCase().includes(q)
      );
    }
    result.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
    return result;
  }, [classes, classSearchTerm]);

  // Pagination States
  const [studentPage, setStudentPage] = useState(1);
  const [studentItemsPerPage, setStudentItemsPerPage] = useState(25);

  const [teacherPage, setTeacherPage] = useState(1);
  const [teacherItemsPerPage, setTeacherItemsPerPage] = useState(25);

  const [classPage, setClassPage] = useState(1);
  const [classItemsPerPage, setClassItemsPerPage] = useState(25);

  // Reset page numbers when search / filters change
  useEffect(() => {
    setStudentPage(1);
  }, [studentSearchTerm, studentClassFilter, studentSortField, studentSortOrder]);

  useEffect(() => {
    setTeacherPage(1);
  }, [teacherSearchTerm, teacherSortField, teacherSortOrder]);

  useEffect(() => {
    setClassPage(1);
  }, [classSearchTerm]);

  // Paginated Collections
  const paginatedStudents = React.useMemo(() => {
    const start = (studentPage - 1) * studentItemsPerPage;
    return filteredAndSortedStudents.slice(start, start + studentItemsPerPage);
  }, [filteredAndSortedStudents, studentPage, studentItemsPerPage]);

  const studentTotalPages = Math.max(1, Math.ceil(filteredAndSortedStudents.length / studentItemsPerPage));

  const paginatedTeachers = React.useMemo(() => {
    const start = (teacherPage - 1) * teacherItemsPerPage;
    return filteredAndSortedTeachers.slice(start, start + teacherItemsPerPage);
  }, [filteredAndSortedTeachers, teacherPage, teacherItemsPerPage]);

  const teacherTotalPages = Math.max(1, Math.ceil(filteredAndSortedTeachers.length / teacherItemsPerPage));

  const paginatedClasses = React.useMemo(() => {
    const start = (classPage - 1) * classItemsPerPage;
    return filteredAndSortedClasses.slice(start, start + classItemsPerPage);
  }, [filteredAndSortedClasses, classPage, classItemsPerPage]);

  const classTotalPages = Math.max(1, Math.ceil(filteredAndSortedClasses.length / classItemsPerPage));

  // Class Bulk Selection Handlers
  const handleToggleSelectClass = (id: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllClasses = () => {
    const visibleIds = filteredAndSortedClasses.map((c) => c.id);
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedClassIds.includes(id));
    if (allVisibleSelected) {
      setSelectedClassIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedClassIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkDeleteClasses = async () => {
    if (selectedClassIds.length === 0) return;
    const count = selectedClassIds.length;
    if (!confirm(`Apakah Anda yakin ingin menghapus ${count} data kelas terpilih? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    try {
      setIsBulkDeleting(true);
      await deleteBulkClasses(selectedClassIds);
      setSelectedClassIds([]);
    } catch (err) {
      console.error('Error deleting bulk classes:', err);
      alert('Gagal menghapus data kelas terpilih.');
    } finally {
      setIsBulkDeleting(false);
    }
  };

  // Student Bulk Selection Handlers
  const handleToggleSelectStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllStudents = () => {
    const visibleIds = filteredAndSortedStudents.map((s) => s.id);
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedStudentIds.includes(id));
    if (allVisibleSelected) {
      setSelectedStudentIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkDeleteStudents = async () => {
    if (selectedStudentIds.length === 0) return;
    const count = selectedStudentIds.length;
    if (!confirm(`Apakah Anda yakin ingin menghapus ${count} data siswa terpilih? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    try {
      setIsBulkDeleting(true);
      await deleteBulkStudents(selectedStudentIds);
      setSelectedStudentIds([]);
    } catch (err) {
      console.error('Error deleting bulk students:', err);
      alert('Gagal menghapus data siswa terpilih.');
    } finally {
      setIsBulkDeleting(false);
    }
  };

  // Teacher Bulk Selection Handlers
  const handleToggleSelectTeacher = (id: string) => {
    setSelectedTeacherIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllTeachers = () => {
    const visibleIds = filteredAndSortedTeachers.map((t) => t.id);
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedTeacherIds.includes(id));
    if (allVisibleSelected) {
      setSelectedTeacherIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedTeacherIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkDeleteTeachers = async () => {
    if (selectedTeacherIds.length === 0) return;
    const count = selectedTeacherIds.length;
    if (!confirm(`Apakah Anda yakin ingin menghapus ${count} data guru terpilih? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    try {
      setIsBulkDeleting(true);
      await deleteBulkTeachers(selectedTeacherIds);
      setSelectedTeacherIds([]);
    } catch (err) {
      console.error('Error deleting bulk teachers:', err);
      alert('Gagal menghapus data guru terpilih.');
    } finally {
      setIsBulkDeleting(false);
    }
  };

  // Single Item Delete Handlers
  const handleDeleteSingleStudent = async (student: Student) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus data siswa "${student.name}" (NIS: ${student.nis})?`)) {
      return;
    }
    try {
      await deleteStudent(student.id);
      setSelectedStudentIds((prev) => prev.filter((id) => id !== student.id));
    } catch (err) {
      console.error('Error deleting student:', err);
      alert('Gagal menghapus data siswa.');
    }
  };

  const handleDeleteSingleTeacher = async (teacher: Teacher) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus data guru "${teacher.name}"?`)) {
      return;
    }
    try {
      await deleteTeacher(teacher.id);
      setSelectedTeacherIds((prev) => prev.filter((id) => id !== teacher.id));
    } catch (err) {
      console.error('Error deleting teacher:', err);
      alert('Gagal menghapus data guru.');
    }
  };

  const handleDeleteSingleClass = async (cls: ClassModel) => {
    const studentCount = students.filter((s) => s.classId === cls.id || s.className === cls.name).length;
    const confirmMsg = studentCount > 0
      ? `Kelas "${cls.name}" memiliki ${studentCount} siswa terdaftar. Apakah Anda yakin ingin menghapus kelas ini?`
      : `Apakah Anda yakin ingin menghapus kelas "${cls.name}"?`;
    if (!confirm(confirmMsg)) return;
    try {
      await deleteClass(cls.id);
    } catch (err) {
      console.error('Error deleting class:', err);
      alert('Gagal menghapus data kelas.');
    }
  };

  // Edit Handlers
  const openEditStudent = (s: Student) => {
    setEditingStudent(s);
    setEditNis(s.nis);
    setEditStudentName(s.name);
    setEditStudentClassId(s.classId);
    setEditGender(s.gender);
  };

  const handleSaveEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !editNis || !editStudentName || !editStudentClassId) return;
    const cls = classes.find((c) => c.id === editStudentClassId);
    const className = cls ? cls.name : editingStudent.className;

    try {
      await updateStudent(editingStudent.id, {
        nis: editNis,
        name: editStudentName,
        classId: editStudentClassId,
        className,
        gender: editGender
      });
      setEditingStudent(null);
    } catch (err) {
      console.error('Error updating student:', err);
    }
  };

  const openEditTeacher = (t: Teacher) => {
    setEditingTeacher(t);
    setEditTeacherCode(t.code);
    setEditTeacherName(t.name);
    setEditTeacherSubject(t.subject);
  };

  const handleSaveEditTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher || !editTeacherName || !editTeacherSubject) return;

    try {
      const oldName = editingTeacher.name;
      const newName = editTeacherName.trim();

      await updateTeacher(editingTeacher.id, {
        code: editTeacherCode,
        name: newName,
        subject: editTeacherSubject
      });

      // Automatically update teacher name in piket schedule if name was changed
      if (oldName !== newName) {
        const days = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
        for (const dayKey of days) {
          const dayData = currentScheduleMap[dayKey];
          if (dayData && dayData.teachers && dayData.teachers.includes(oldName)) {
            const updatedTeachers = dayData.teachers.map((t) => (t === oldName ? newName : t));
            await updateDaySchedule(dayKey, {
              ...dayData,
              teachers: updatedTeachers
            });
          }
        }
      }

      setEditingTeacher(null);
    } catch (err) {
      console.error('Error updating teacher:', err);
    }
  };

  const openEditClass = (c: ClassModel) => {
    setEditingClass(c);
    setEditClassName(c.name);
    setEditClassGrade(c.grade);
    setEditClassDept(c.department);
  };

  const handleSaveEditClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass || !editClassName) return;

    try {
      const oldClassName = editingClass.name;
      const newClassName = editClassName.trim();

      await updateClass(editingClass.id, {
        name: newClassName,
        grade: editClassGrade,
        department: editClassDept
      });

      // Update student className in batch if class name changed
      if (oldClassName !== newClassName) {
        const studentsInClass = students.filter(s => s.classId === editingClass.id || s.className === oldClassName);
        if (studentsInClass.length > 0) {
          const updates = studentsInClass.map(s => ({
            id: s.id,
            className: newClassName,
            classId: editingClass.id
          }));
          await batchUpdateStudents(updates);
        }
      }

      setEditingClass(null);
    } catch (err) {
      console.error('Error updating class:', err);
    }
  };

  // Add Single Student
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNis || !newName || !newClassId) {
      alert('Mohon isi NIS, Nama, dan Kelas siswa');
      return;
    }
    const cls = classes.find((c) => c.id === newClassId);
    const className = cls ? cls.name : 'Umum';

    try {
      await addStudent({
        nis: newNis,
        name: newName,
        classId: newClassId,
        className,
        gender: newGender
      });
      setShowStudentForm(false);
      setNewNis('');
      setNewName('');
    } catch (err) {
      console.error('Error adding student:', err);
    }
  };

  // Add Single Teacher
  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacherName || !newTeacherSubject) {
      alert('Mohon isi nama guru dan mata pelajaran');
      return;
    }
    try {
      await addTeacher({
        code: newTeacherCode || String(teachers.length + 1),
        name: newTeacherName,
        subject: newTeacherSubject
      });
      setShowTeacherForm(false);
      setNewTeacherCode('');
      setNewTeacherName('');
      setNewTeacherSubject('');
    } catch (err) {
      console.error('Error adding teacher:', err);
    }
  };

  // Add Single Class
  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName) return;
    try {
      await addClass({
        name: newClassName,
        grade: newClassGrade,
        department: newClassDept
      });
      setShowClassForm(false);
      setNewClassName('');
    } catch (err) {
      console.error('Error adding class:', err);
    }
  };

  // Download Excel (.xlsx) Templates
  const downloadStudentXLSXTemplate = () => {
    const data = [
      { 'NIS': '26271020', 'Nama Siswa': 'Ahmad Subarkah', 'Nama Kelas': 'X AKL 1', 'Jenis Kelamin (L/P)': 'L' },
      { 'NIS': '26271021', 'Nama Siswa': 'Bunga Lestari', 'Nama Kelas': 'X DKV 1', 'Jenis Kelamin (L/P)': 'P' },
      { 'NIS': '26271022', 'Nama Siswa': 'Citra Dewi', 'Nama Kelas': 'XI AKL 2', 'Jenis Kelamin (L/P)': 'P' }
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Siswa');
    XLSX.writeFile(wb, 'Template_Import_Siswa_SMK_Ekonomika.xlsx');
  };

  const downloadTeacherXLSXTemplate = () => {
    const data = [
      { 'Kode Guru': 'G01', 'Nama Guru': 'Dantri Anjani, S.Hum.', 'Mata Pelajaran': 'Bahasa Indonesia' },
      { 'Kode Guru': 'G02', 'Nama Guru': 'Pano Sanusi, S.Pd.I.', 'Mata Pelajaran': 'Pendidikan Agama Islam' },
      { 'Kode Guru': 'G03', 'Nama Guru': 'Budi Santoso, M.Pd.', 'Mata Pelajaran': 'Matematika' }
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Guru');
    XLSX.writeFile(wb, 'Template_Import_Guru_SMK_Ekonomika.xlsx');
  };

  const downloadClassXLSXTemplate = () => {
    const data = [
      { 'Nama Kelas': 'X AKL 1', 'Tingkat': 'X', 'Jurusan': 'AKL' },
      { 'Nama Kelas': 'X DKV 1', 'Tingkat': 'X', 'Jurusan': 'DKV' },
      { 'Nama Kelas': 'XI AKL 1', 'Tingkat': 'XI', 'Jurusan': 'AKL' },
      { 'Nama Kelas': 'XII BD 1', 'Tingkat': 'XII', 'Jurusan': 'BD' }
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Kelas');
    XLSX.writeFile(wb, 'Template_Import_Kelas_SMK_Ekonomika.xlsx');
  };

  // Download CSV Templates
  const downloadStudentCSVTemplate = () => {
    const header = "NIS,Nama Siswa,Nama Kelas,Jenis Kelamin (L/P)\n";
    const sample = "26271020,Ahmad Subarkah,X AKL 1,L\n26271021,Bunga Lestari,X DKV 1,P\n26271022,Citra Dewi,XI AKL 2,P\n";
    const blob = new Blob([header + sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Template_Import_Siswa_SMK_Ekonomika.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadTeacherCSVTemplate = () => {
    const header = "Kode,Nama Guru,Mata Pelajaran\n";
    const sample = "G01,Dantri Anjani S.Hum.,Bahasa Indonesia\nG02,Pano Sanusi S.Pd.I.,Pendidikan Agama Islam\nG03,Budi Santoso M.Pd.,Matematika\n";
    const blob = new Blob([header + sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Template_Import_Guru_SMK_Ekonomika.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadClassCSVTemplate = () => {
    const header = "Nama Kelas,Tingkat (X/XI/XII),Jurusan\n";
    const sample = "X AKL 1,X,AKL\nX DKV 1,X,DKV\nXI AKL 1,XI,AKL\nXII BD 1,XII,BD\n";
    const blob = new Blob([header + sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Template_Import_Kelas_SMK_Ekonomika.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle File Upload for CSV / Excel (.xlsx, .xls)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');

    if (isExcel) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const buffer = event.target?.result as ArrayBuffer;
          const workbook = XLSX.read(buffer, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const csv = XLSX.utils.sheet_to_csv(worksheet);
          setCsvText(csv);
        } catch (err) {
          console.error('Error reading Excel file:', err);
          alert('Gagal membaca file Excel. Pastikan file berformat .xlsx atau .xls yang valid.');
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setCsvText(content);
      };
      reader.readAsText(file);
    }
  };

  const parseCSVRow = (line: string): string[] => {
    const cols: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        cols.push(current.trim().replace(/^"|"$/g, '').trim());
        current = '';
      } else {
        current += char;
      }
    }
    cols.push(current.trim().replace(/^"|"$/g, '').trim());
    return cols;
  };

  // Process CSV/Excel Import into Firestore
  const handleProcessCSVImport = async () => {
    if (!csvText.trim()) {
      alert('Teks atau file data import masih kosong!');
      return;
    }

    setIsSubmitting(true);
    setImportStatus(null);

    try {
      const cleanText = csvText.replace(/\r/g, '').trim();
      const rawLines = cleanText.split('\n');
      let successCount = 0;

      // Keep track of newly created classes during student import
      const existingClassesMap: Record<string, string> = {};
      classes.forEach((c) => {
        if (c.name) {
          existingClassesMap[c.name.toLowerCase().trim()] = c.id;
        }
      });

      if (csvType === 'students') {
        for (let i = 1; i < rawLines.length; i++) {
          const line = rawLines[i].trim();
          if (!line) continue;
          const cols = parseCSVRow(line);
          if (cols.length >= 2 && cols[1]) {
            const nis = cols[0] || `NIS${String(Date.now() + i).slice(-6)}`;
            const name = cols[1];
            const className = cols[2] || 'X AKL 1';
            const gender = (cols[3] || 'L').toUpperCase().startsWith('P') ? 'P' : 'L';

            let classId = existingClassesMap[className.toLowerCase().trim()];

            if (!classId && className) {
              let grade: 'X' | 'XI' | 'XII' = 'X';
              if (className.toUpperCase().startsWith('XII')) grade = 'XII';
              else if (className.toUpperCase().startsWith('XI')) grade = 'XI';

              const deptMatch = className.split(' ')[1] || 'AKL';
              try {
                const createdId = await addClass({
                  name: className,
                  grade,
                  department: deptMatch
                });
                if (createdId) {
                  classId = createdId;
                  existingClassesMap[className.toLowerCase().trim()] = createdId;
                }
              } catch {
                classId = 'cls-x-akl';
              }
            }

            await addStudent({
              nis,
              name,
              classId: classId || 'cls-x-akl',
              className,
              gender
            });
            successCount++;
          }
        }
        setImportStatus(`Berhasil mengimpor ${successCount} data SISWA ke Cloud Firestore Database!`);
      } else if (csvType === 'teachers') {
        for (let i = 1; i < rawLines.length; i++) {
          const line = rawLines[i].trim();
          if (!line) continue;
          const cols = parseCSVRow(line);
          if (cols.length >= 2 && cols[1]) {
            const code = cols[0] || `G${String(i).padStart(2, '0')}`;
            const name = cols[1];
            const subject = cols[2] || 'Mata Pelajaran Umum';

            await addTeacher({
              code,
              name,
              subject
            });
            successCount++;
          }
        }
        setImportStatus(`Berhasil mengimpor ${successCount} data GURU ke Cloud Firestore Database!`);
      } else if (csvType === 'classes') {
        for (let i = 1; i < rawLines.length; i++) {
          const line = rawLines[i].trim();
          if (!line) continue;
          const cols = parseCSVRow(line);
          if (cols.length >= 1 && cols[0]) {
            const name = cols[0];
            let gradeInput = (cols[1] || '').toUpperCase();
            let grade: 'X' | 'XI' | 'XII' = 'X';
            if (gradeInput === 'XII' || name.toUpperCase().startsWith('XII')) grade = 'XII';
            else if (gradeInput === 'XI' || name.toUpperCase().startsWith('XI')) grade = 'XI';

            let dept = cols[2] || '';
            if (!dept) {
              const parts = name.split(' ');
              dept = parts.length > 1 ? parts[1] : 'AKL';
            }

            const createdId = await addClass({
              name,
              grade,
              department: dept
            });
            if (createdId) {
              existingClassesMap[name.toLowerCase().trim()] = createdId;
            }
            successCount++;
          }
        }
        setImportStatus(`Berhasil mengimpor ${successCount} data KELAS ke Cloud Firestore Database!`);
      }

      setCsvText('');
    } catch (err) {
      console.error('Error importing data:', err);
      setImportStatus('Gagal mengimpor data. Pastikan format file atau teks sesuai template.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-blue-800/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4 overflow-hidden max-w-full">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Database className="w-6 h-6 text-amber-400 shrink-0" />
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Kelola Database Master Data
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-blue-200 max-w-2xl">
            Pusat pengelolaan data Siswa, Guru, Kelas, Jadwal Jam KBM, Guru Piket, serta fasilitas Impor CSV instan untuk database sekolah.
          </p>
        </div>

        {/* Sub Navigation */}
        <div className="bg-white/10 backdrop-blur-md p-1.5 rounded-2xl border border-white/15 flex flex-wrap items-center gap-1 shrink-0">
          <button
            onClick={() => setActiveSubTab('students')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'students' ? 'bg-amber-400 text-slate-950 shadow-xs' : 'text-white hover:bg-white/10'
            }`}
          >
            Siswa ({students.length})
          </button>
          <button
            onClick={() => setActiveSubTab('teachers')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'teachers' ? 'bg-amber-400 text-slate-950 shadow-xs' : 'text-white hover:bg-white/10'
            }`}
          >
            Guru ({teachers.length})
          </button>
          <button
            onClick={() => setActiveSubTab('classes')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'classes' ? 'bg-amber-400 text-slate-950 shadow-xs' : 'text-white hover:bg-white/10'
            }`}
          >
            Kelas ({classes.length})
          </button>
          <button
            onClick={() => setActiveSubTab('tahun_ajaran')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
              activeSubTab === 'tahun_ajaran' ? 'bg-amber-400 text-slate-950 shadow-xs' : 'text-amber-200 hover:bg-white/10'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Tahun Ajaran</span>
          </button>
          <button
            onClick={() => setActiveSubTab('schedule_kbm')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
              activeSubTab === 'schedule_kbm' ? 'bg-amber-400 text-slate-950 shadow-xs' : 'text-amber-300 hover:bg-white/10'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Jam KBM</span>
          </button>
          <button
            onClick={() => setActiveSubTab('piket_teachers')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
              activeSubTab === 'piket_teachers' ? 'bg-amber-400 text-slate-950 shadow-xs' : 'text-blue-200 hover:bg-white/10'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Guru Piket</span>
          </button>
          <button
            onClick={() => setActiveSubTab('import')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
              activeSubTab === 'import' ? 'bg-emerald-400 text-slate-950 shadow-xs' : 'text-emerald-300 hover:bg-white/10'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Backup & CSV</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: STUDENTS */}
      {activeSubTab === 'students' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Master Data Siswa</h2>
              <p className="text-xs text-slate-500">Kelola daftar seluruh murid, ekspor data offline, dan jalankan aksi massal pergantian tahun ajaran.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleExportStudentsExcel}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Unduh file Excel master data siswa"
              >
                <Download className="w-4 h-4" /> Export Excel
              </button>
              <button
                onClick={() => setShowNaikKelasModal(true)}
                className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Fitur aksi massal kenaikan kelas siswa"
              >
                <Sparkles className="w-4 h-4" /> Naik Kelas Massal
              </button>
              <button
                onClick={() => setShowHapusLulusModal(true)}
                className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Hapus data alumni / siswa Kelas XII yang telah lulus"
              >
                <Trash2 className="w-4 h-4" /> Hapus Siswa Lulus
              </button>
              <button
                onClick={() => setShowStudentForm(!showStudentForm)}
                className="px-3 py-2 bg-purple-900 hover:bg-purple-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Plus className="w-4 h-4" /> Tambah Siswa
              </button>
            </div>
          </div>


          {/* Form per-kolom rapi */}
          {showStudentForm && (
            <form onSubmit={handleAddStudent} className="bg-purple-50 p-4 rounded-xl border border-purple-200 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">NIS</label>
                  <input
                    type="text"
                    placeholder="2627101"
                    value={newNis}
                    onChange={(e) => setNewNis(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Nama Lengkap Siswa</label>
                  <input
                    type="text"
                    placeholder="Nama Siswa"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Kelas</label>
                  <select
                    value={newClassId}
                    onChange={(e) => setNewClassId(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                    required
                  >
                    <option value="">-- Pilih Kelas --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Gender</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as 'L' | 'P')}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowStudentForm(false)}
                  className="px-3 py-1.5 bg-slate-200 text-slate-700 font-bold rounded-lg text-xs"
                >
                  Tutup Form
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-purple-900 text-white font-bold rounded-lg text-xs"
                >
                  Simpan Siswa
                </button>
              </div>
            </form>
          )}

          {/* Search, Filter, & Sorting Toolbar */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
            {/* Search Bar */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari berdasarkan NIS atau Nama Siswa..."
                value={studentSearchTerm}
                onChange={(e) => setStudentSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-900 focus:outline-hidden"
              />
              {studentSearchTerm && (
                <button
                  onClick={() => setStudentSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Filter Kelas */}
              <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 border border-slate-300 rounded-lg">
                <Filter className="w-3.5 h-3.5 text-slate-500" />
                <select
                  value={studentClassFilter}
                  onChange={(e) => setStudentClassFilter(e.target.value)}
                  className="bg-transparent text-slate-700 font-bold text-xs focus:outline-hidden cursor-pointer"
                >
                  <option value="">Semua Kelas</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort By Dropdown */}
              <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 border border-slate-300 rounded-lg">
                <span className="text-slate-500 font-medium">Urutkan:</span>
                <select
                  value={studentSortField}
                  onChange={(e) => setStudentSortField(e.target.value as 'className' | 'nis' | 'name')}
                  className="bg-transparent text-purple-900 font-bold text-xs focus:outline-hidden cursor-pointer"
                >
                  <option value="className">Kelas</option>
                  <option value="nis">NIS</option>
                  <option value="name">Nama Siswa</option>
                </select>
              </div>

              {/* Sort Order Toggle */}
              <button
                type="button"
                onClick={() => setStudentSortOrder(studentSortOrder === 'asc' ? 'desc' : 'asc')}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg font-bold text-slate-700 flex items-center gap-1.5 transition-all shadow-2xs"
                title={studentSortOrder === 'asc' ? 'Urutan Naik (Ascending)' : 'Urutan Turun (Descending)'}
              >
                {studentSortOrder === 'asc' ? (
                  <>
                    <ArrowUp className="w-3.5 h-3.5 text-purple-900" />
                    <span>A-Z / 0-9</span>
                  </>
                ) : (
                  <>
                    <ArrowDown className="w-3.5 h-3.5 text-purple-900" />
                    <span>Z-A / 9-0</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Student Info Summary & Bulk Action Bar */}
          <div className="space-y-2">
            {selectedStudentIds.length > 0 && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-rose-950 shadow-xs animate-fadeIn">
                <div className="flex items-center gap-2 font-bold">
                  <CheckSquare className="w-4 h-4 text-rose-600" />
                  <span>Terpilih <span className="bg-rose-600 text-white px-2 py-0.5 rounded-md font-mono">{selectedStudentIds.length}</span> siswa</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedStudentIds([])}
                    className="px-3 py-1.5 bg-white border border-rose-200 text-slate-700 hover:bg-slate-100 font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Batal Pilih
                  </button>
                  <button
                    onClick={handleBulkDeleteStudents}
                    disabled={isBulkDeleting}
                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus {selectedStudentIds.length} Siswa Terpilih</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-slate-500 px-1 font-medium">
              <span>
                Menampilkan <strong className="text-slate-900">{filteredAndSortedStudents.length}</strong> dari <strong className="text-slate-900">{students.length}</strong> siswa
              </span>
              {studentClassFilter && (
                <span className="bg-purple-100 text-purple-900 px-2 py-0.5 rounded-md font-bold">
                  Filtered: {classes.find(c => c.id === studentClassFilter)?.name || studentClassFilter}
                </span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[11px] font-bold">
                <tr>
                  <th className="px-3 py-3 w-10 text-center select-none">
                    <input
                      type="checkbox"
                      checked={
                        filteredAndSortedStudents.length > 0 &&
                        filteredAndSortedStudents.every((s) => selectedStudentIds.includes(s.id))
                      }
                      onChange={handleToggleSelectAllStudents}
                      className="w-4 h-4 rounded border-slate-300 text-purple-900 focus:ring-purple-900 cursor-pointer accent-purple-900"
                      title="Pilih Semua Siswa Tampil"
                    />
                  </th>
                  <th 
                    onClick={() => handleSortStudent('nis')}
                    className="px-4 py-3 whitespace-nowrap cursor-pointer hover:bg-slate-200 select-none transition-colors"
                    title="Klik untuk mengurutkan berdasarkan NIS"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>NIS</span>
                      {studentSortField === 'nis' ? (
                        studentSortOrder === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-purple-900" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-purple-900" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSortStudent('name')}
                    className="px-4 py-3 whitespace-nowrap cursor-pointer hover:bg-slate-200 select-none transition-colors"
                    title="Klik untuk mengurutkan berdasarkan Nama"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Nama Siswa</span>
                      {studentSortField === 'name' ? (
                        studentSortOrder === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-purple-900" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-purple-900" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSortStudent('className')}
                    className="px-4 py-3 whitespace-nowrap cursor-pointer hover:bg-slate-200 select-none transition-colors"
                    title="Klik untuk mengurutkan berdasarkan Kelas"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Kelas</span>
                      {studentSortField === 'className' ? (
                        studentSortOrder === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-purple-900" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-purple-900" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 whitespace-nowrap">Gender</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filteredAndSortedStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500 text-xs font-semibold">
                      Tidak ada data siswa yang sesuai dengan filter atau kata kunci pencarian.
                    </td>
                  </tr>
                ) : (
                  paginatedStudents.map((s) => {
                    const isSelected = selectedStudentIds.includes(s.id);
                    return (
                      <tr 
                        key={s.id} 
                        className={`transition-colors ${isSelected ? 'bg-purple-50/80 font-semibold' : 'hover:bg-slate-50'}`}
                      >
                        <td className="px-3 py-3 w-10 text-center select-none">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectStudent(s.id)}
                            className="w-4 h-4 rounded border-slate-300 text-purple-900 focus:ring-purple-900 cursor-pointer accent-purple-900"
                          />
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-500">{s.nis}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{s.name}</td>
                        <td className="px-4 py-3 font-semibold text-purple-900">{s.className}</td>
                        <td className="px-4 py-3 font-bold text-slate-600">{s.gender}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEditStudent(s)}
                              className="p-1 text-slate-400 hover:text-purple-700"
                              title="Edit Data Siswa"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteSingleStudent(s)}
                              className="p-1 text-slate-400 hover:text-rose-600"
                              title="Hapus Siswa"
                            >
                              <Trash2 className="w-4 h-4" />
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

          {/* Student Pagination Controls */}
          <Pagination
            currentPage={studentPage}
            totalPages={studentTotalPages}
            totalItems={filteredAndSortedStudents.length}
            itemsPerPage={studentItemsPerPage}
            onPageChange={setStudentPage}
            onItemsPerPageChange={(newVal) => {
              setStudentItemsPerPage(newVal);
              setStudentPage(1);
            }}
            itemLabel="siswa"
          />
        </div>
      )}

      {/* SUB-TAB 2: TEACHERS */}
      {activeSubTab === 'teachers' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Master Data Guru</h2>
              <p className="text-xs text-slate-500">Daftar seluruh tenaga pengajar dan mata pelajaran utama di SMK Ekonomika Depok.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportTeachersExcel}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Unduh file Excel master data guru"
              >
                <Download className="w-4 h-4" /> Export Excel
              </button>
              <button
                onClick={() => setShowTeacherForm(!showTeacherForm)}
                className="px-3.5 py-2 bg-purple-900 hover:bg-purple-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Plus className="w-4 h-4" /> Tambah Guru
              </button>
            </div>
          </div>


          {showTeacherForm && (
            <form onSubmit={handleAddTeacher} className="bg-purple-50 p-4 rounded-xl border border-purple-200 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Kode Guru</label>
                  <input
                    type="text"
                    placeholder="e.g. 1 / T01"
                    value={newTeacherCode}
                    onChange={(e) => setNewTeacherCode(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Nama Lengkap & Gelar</label>
                  <input
                    type="text"
                    placeholder="e.g. Dantri Anjani, S.Hum."
                    value={newTeacherName}
                    onChange={(e) => setNewTeacherName(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Mata Pelajaran Utama</label>
                  <input
                    type="text"
                    placeholder="e.g. Bahasa Indonesia"
                    value={newTeacherSubject}
                    onChange={(e) => setNewTeacherSubject(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTeacherForm(false)}
                  className="px-3 py-1.5 bg-slate-200 text-slate-700 font-bold rounded-lg text-xs"
                >
                  Tutup Form
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-purple-900 text-white font-bold rounded-lg text-xs"
                >
                  Simpan Guru
                </button>
              </div>
            </form>
          )}

          {/* Search & Sorting Toolbar for Data Guru */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
            {/* Search Bar */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari berdasarkan Kode/NIP, Nama Guru, atau Mapel..."
                value={teacherSearchTerm}
                onChange={(e) => setTeacherSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-900 focus:outline-hidden"
              />
              {teacherSearchTerm && (
                <button
                  onClick={() => setTeacherSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Sort By Dropdown */}
              <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 border border-slate-300 rounded-lg">
                <span className="text-slate-500 font-medium">Urutkan:</span>
                <select
                  value={teacherSortField}
                  onChange={(e) => setTeacherSortField(e.target.value as 'name' | 'code' | 'subject')}
                  className="bg-transparent text-purple-900 font-bold text-xs focus:outline-hidden cursor-pointer"
                >
                  <option value="name">Nama Guru</option>
                  <option value="code">Kode Guru / NIP</option>
                  <option value="subject">Mata Pelajaran</option>
                </select>
              </div>

              {/* Sort Order Toggle */}
              <button
                type="button"
                onClick={() => setTeacherSortOrder(teacherSortOrder === 'asc' ? 'desc' : 'asc')}
                className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg font-bold text-slate-700 flex items-center gap-1.5 transition-all shadow-2xs"
                title={teacherSortOrder === 'asc' ? 'Urutan Naik (Ascending)' : 'Urutan Turun (Descending)'}
              >
                {teacherSortOrder === 'asc' ? (
                  <>
                    <ArrowUp className="w-3.5 h-3.5 text-purple-900" />
                    <span>A-Z / 0-9</span>
                  </>
                ) : (
                  <>
                    <ArrowDown className="w-3.5 h-3.5 text-purple-900" />
                    <span>Z-A / 9-0</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Teacher Record Count & Bulk Action Bar */}
          <div className="space-y-2">
            {selectedTeacherIds.length > 0 && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-rose-950 shadow-xs animate-fadeIn">
                <div className="flex items-center gap-2 font-bold">
                  <CheckSquare className="w-4 h-4 text-rose-600" />
                  <span>Terpilih <span className="bg-rose-600 text-white px-2 py-0.5 rounded-md font-mono">{selectedTeacherIds.length}</span> guru</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedTeacherIds([])}
                    className="px-3 py-1.5 bg-white border border-rose-200 text-slate-700 hover:bg-slate-100 font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Batal Pilih
                  </button>
                  <button
                    onClick={handleBulkDeleteTeachers}
                    disabled={isBulkDeleting}
                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus {selectedTeacherIds.length} Guru Terpilih</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-slate-500 px-1 font-medium">
              <span>
                Menampilkan <strong className="text-slate-900">{filteredAndSortedTeachers.length}</strong> dari <strong className="text-slate-900">{teachers.length}</strong> guru
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[11px] font-bold">
                <tr>
                  <th className="px-3 py-3 w-10 text-center select-none">
                    <input
                      type="checkbox"
                      checked={
                        filteredAndSortedTeachers.length > 0 &&
                        filteredAndSortedTeachers.every((t) => selectedTeacherIds.includes(t.id))
                      }
                      onChange={handleToggleSelectAllTeachers}
                      className="w-4 h-4 rounded border-slate-300 text-purple-900 focus:ring-purple-900 cursor-pointer accent-purple-900"
                      title="Pilih Semua Guru Tampil"
                    />
                  </th>
                  <th 
                    onClick={() => handleSortTeacher('code')}
                    className="px-4 py-3 whitespace-nowrap cursor-pointer hover:bg-slate-200 select-none transition-colors"
                    title="Klik untuk mengurutkan berdasarkan Kode"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Kode</span>
                      {teacherSortField === 'code' ? (
                        teacherSortOrder === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-purple-900" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-purple-900" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSortTeacher('name')}
                    className="px-4 py-3 whitespace-nowrap cursor-pointer hover:bg-slate-200 select-none transition-colors"
                    title="Klik untuk mengurutkan berdasarkan Nama Guru"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Nama Guru</span>
                      {teacherSortField === 'name' ? (
                        teacherSortOrder === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-purple-900" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-purple-900" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th 
                    onClick={() => handleSortTeacher('subject')}
                    className="px-4 py-3 whitespace-nowrap cursor-pointer hover:bg-slate-200 select-none transition-colors"
                    title="Klik untuk mengurutkan berdasarkan Mata Pelajaran"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Mata Pelajaran</span>
                      {teacherSortField === 'subject' ? (
                        teacherSortOrder === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-purple-900" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-purple-900" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filteredAndSortedTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500 text-xs font-semibold">
                      Tidak ada data guru yang sesuai dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  paginatedTeachers.map((t) => {
                    const isSelected = selectedTeacherIds.includes(t.id);
                    return (
                      <tr 
                        key={t.id} 
                        className={`transition-colors ${isSelected ? 'bg-purple-50/80 font-semibold' : 'hover:bg-slate-50'}`}
                      >
                        <td className="px-3 py-3 w-10 text-center select-none">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectTeacher(t.id)}
                            className="w-4 h-4 rounded border-slate-300 text-purple-900 focus:ring-purple-900 cursor-pointer accent-purple-900"
                          />
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-500">{t.code}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{t.name}</td>
                        <td className="px-4 py-3 text-slate-700">{t.subject}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEditTeacher(t)}
                              className="p-1 text-slate-400 hover:text-purple-700"
                              title="Edit Data Guru"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteSingleTeacher(t)}
                              className="p-1 text-slate-400 hover:text-rose-600"
                              title="Hapus Guru"
                            >
                              <Trash2 className="w-4 h-4" />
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

          {/* Teacher Pagination Controls */}
          <Pagination
            currentPage={teacherPage}
            totalPages={teacherTotalPages}
            totalItems={filteredAndSortedTeachers.length}
            itemsPerPage={teacherItemsPerPage}
            onPageChange={setTeacherPage}
            onItemsPerPageChange={(newVal) => {
              setTeacherItemsPerPage(newVal);
              setTeacherPage(1);
            }}
            itemLabel="guru"
          />
        </div>
      )}

      {/* SUB-TAB 3: CLASSES */}
      {activeSubTab === 'classes' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Master Data Kelas</h2>
              <p className="text-xs text-slate-500">Struktur rombel (rombongan belajar), jurusan, dan tingkat kelas di SMK Ekonomika Depok.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleExportClassesExcel}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Unduh file Excel master data kelas"
              >
                <Download className="w-4 h-4" /> Export Excel
              </button>
              <button
                onClick={() => setShowClassForm(!showClassForm)}
                className="px-3.5 py-2 bg-purple-900 hover:bg-purple-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Plus className="w-4 h-4" /> Tambah Kelas
              </button>
            </div>
          </div>

          {/* Search & Bulk Action Bar for Classes */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari nama kelas, tingkat, jurusan..."
                value={classSearchTerm}
                onChange={(e) => setClassSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-purple-900"
              />
            </div>

            {/* Bulk Selection Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleSelectAllClasses}
                className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 font-extrabold text-xs rounded-xl border border-slate-300 shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {filteredAndSortedClasses.length > 0 &&
                filteredAndSortedClasses.every((c) => selectedClassIds.includes(c.id)) ? (
                  <>
                    <CheckSquare className="w-4 h-4 text-purple-900" />
                    <span>Batal Pilih</span>
                  </>
                ) : (
                  <>
                    <Square className="w-4 h-4 text-slate-400" />
                    <span>Pilih Semua ({filteredAndSortedClasses.length})</span>
                  </>
                )}
              </button>

              {selectedClassIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleBulkDeleteClasses}
                  disabled={isBulkDeleting}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer transition-all animate-fadeIn disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus ({selectedClassIds.length}) Kelas</span>
                </button>
              )}
            </div>
          </div>

          {showClassForm && (
            <form onSubmit={handleAddClass} className="bg-purple-50 p-4 rounded-xl border border-purple-200 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Nama Kelas</label>
                  <input
                    type="text"
                    placeholder="e.g. X AKL 2"
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Tingkat</label>
                  <select
                    value={newClassGrade}
                    onChange={(e) => setNewClassGrade(e.target.value as 'X' | 'XI' | 'XII')}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                  >
                    <option value="X">Kelas X</option>
                    <option value="XI">Kelas XI</option>
                    <option value="XII">Kelas XII</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Jurusan</label>
                  <input
                    type="text"
                    placeholder="AKL / DKV / MPLB / PH"
                    value={newClassDept}
                    onChange={(e) => setNewClassDept(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowClassForm(false)}
                  className="px-3 py-1.5 bg-slate-200 text-slate-700 font-bold rounded-lg text-xs"
                >
                  Tutup Form
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-purple-900 text-white font-bold rounded-lg text-xs"
                >
                  Simpan Kelas
                </button>
              </div>
            </form>
          )}

          {filteredAndSortedClasses.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs font-semibold bg-slate-50 rounded-2xl border border-slate-200">
              Tidak ada data kelas yang sesuai dengan pencarian.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {paginatedClasses.map((cls) => {
                  const count = students.filter((s) => s.classId === cls.id || s.className === cls.name).length;
                  const isSelected = selectedClassIds.includes(cls.id);
                  return (
                    <div
                      key={cls.id}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-purple-50/90 border-purple-300 shadow-xs ring-2 ring-purple-500/40'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100/80'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectClass(cls.id)}
                          className="w-4 h-4 rounded border-slate-300 text-purple-900 focus:ring-purple-900 cursor-pointer accent-purple-900 shrink-0"
                        />
                        <div>
                          <div className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                            <span>{cls.name}</span>
                            <span className="px-1.5 py-0.2 bg-purple-100 text-purple-900 text-[10px] font-black rounded-md">
                              {cls.grade}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-slate-500 mt-0.5">{count} Siswa Terdaftar</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => openEditClass(cls)}
                          className="p-1.5 text-slate-400 hover:text-purple-700 hover:bg-purple-100/60 rounded-lg transition-colors cursor-pointer"
                          title="Edit Data Kelas"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSingleClass(cls)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-100/60 rounded-lg transition-colors cursor-pointer"
                          title="Hapus Kelas"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Class Pagination Controls */}
              <Pagination
                currentPage={classPage}
                totalPages={classTotalPages}
                totalItems={filteredAndSortedClasses.length}
                itemsPerPage={classItemsPerPage}
                onPageChange={setClassPage}
                onItemsPerPageChange={(newVal) => {
                  setClassItemsPerPage(newVal);
                  setClassPage(1);
                }}
                itemLabel="kelas"
              />
            </>
          )}
        </div>
      )}

      {/* SUB-TAB: TAHUN AJARAN & SEMESTER */}
      {activeSubTab === 'tahun_ajaran' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6 animate-fadeIn">
          <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-500 shrink-0" />
                <h2 className="text-base font-extrabold text-slate-900">Indikator & Pengaturan Tahun Ajaran / Semester</h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Atur Tahun Ajaran dan Semester aktif yang berlaku untuk seluruh pelaporan presensi guru piket.
              </p>
            </div>
            <div className="bg-amber-50 text-amber-950 px-4 py-2 rounded-2xl border border-amber-200 text-xs font-black flex items-center gap-2 shrink-0">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              <span>Status Aktif: TA {academicConfig.academicYear} • {academicConfig.semester}</span>
            </div>
          </div>

          {academicMsg && (
            <div className="p-4 bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{academicMsg}</span>
            </div>
          )}

          <form onSubmit={handleSaveAcademicConfig} className="bg-gradient-to-br from-slate-50 to-amber-50/40 p-5 rounded-2xl border border-amber-200/80 space-y-4 max-w-2xl">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Form Perubahan Periode Akademik</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Tahun Ajaran</label>
                <select
                  value={academicYearInput}
                  onChange={(e) => setAcademicYearInput(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-extrabold text-slate-900 focus:ring-2 focus:ring-amber-500"
                >
                  <option value="2025/2026">2025/2026</option>
                  <option value="2026/2027">2026/2027</option>
                  <option value="2027/2028">2027/2028</option>
                  <option value="2028/2029">2028/2029</option>
                  <option value="2029/2030">2029/2030</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Semester</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSemesterInput('Ganjil')}
                    className={`py-2.5 px-3 rounded-xl font-black text-xs transition-all border cursor-pointer ${
                      semesterInput === 'Ganjil'
                        ? 'bg-purple-900 text-white border-purple-900 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    Ganjil
                  </button>
                  <button
                    type="button"
                    onClick={() => setSemesterInput('Genap')}
                    className={`py-2.5 px-3 rounded-xl font-black text-xs transition-all border cursor-pointer ${
                      semesterInput === 'Genap'
                        ? 'bg-purple-900 text-white border-purple-900 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    Genap
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSavingAcademic}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-xs transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingAcademic ? 'Menyimpan...' : 'Simpan Periode Baru'}</span>
              </button>
            </div>
          </form>

          {/* Academic Info Banner & Quick Promotion Guidance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-purple-50/80 p-4 rounded-xl border border-purple-200 space-y-2 text-xs">
              <div className="font-extrabold text-purple-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-700" />
                <span>Panduan Pergantian Tahun Ajaran Baru</span>
              </div>
              <ul className="list-disc list-inside text-purple-900 space-y-1 font-medium">
                <li>Gunakan tombol <strong>"Export Backup Data"</strong> sebelum memulai pergantian tahun ajaran.</li>
                <li>Jalankan <strong>"Naik Kelas Massal"</strong> di tab Siswa untuk menaikkan seluruh murid Tingkat X ke XI dan XI ke XII.</li>
                <li>Jalankan <strong>"Hapus Siswa Lulus"</strong> di tab Siswa untuk mengosongkan data angkatan Kelas XII yang lulus.</li>
              </ul>
            </div>

            <div className="bg-blue-50/80 p-4 rounded-xl border border-blue-200 space-y-2 text-xs">
              <div className="font-extrabold text-blue-950 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <span>Statistik Database Siswa & Rombel</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="bg-white p-2.5 rounded-lg border border-blue-100">
                  <div className="text-base font-black text-blue-900">{students.length}</div>
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Siswa</div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-blue-100">
                  <div className="text-base font-black text-purple-900">{classes.length}</div>
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Kelas</div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-blue-100">
                  <div className="text-base font-black text-amber-600">{teachers.length}</div>
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Guru</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: IMPORT EXCEL / CSV SYSTEM */}
      {activeSubTab === 'import' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-6">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" /> System Input Impor Massal (Excel & CSV)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Fasilitas impor massal data <strong>Siswa</strong>, <strong>Guru</strong>, dan <strong>Kelas</strong> dari file Excel (.xlsx / .xls) atau CSV langsung ke Cloud Firestore Database.
            </p>
          </div>

          {/* Section 1: Template Downloads & Backup */}
          <div className="p-4 bg-emerald-50/90 rounded-2xl border border-emerald-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-black text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-emerald-700" /> 1. Unduh Template Format Impor (.xlsx / .csv)
                </div>
                <div className="text-xs text-emerald-800 mt-0.5">
                  Gunakan file template berikut sebagai acuan penulisan data sebelum melakukan impor massal.
                </div>
              </div>

              <button
                onClick={handleExportCompleteBackup}
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                title="Unduh seluruh database (Siswa, Guru, Kelas) ke dalam 1 file Excel"
              >
                <Download className="w-4 h-4" /> Backup Database (.xlsx)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              {/* Template Siswa */}
              <div className="bg-white p-3 rounded-xl border border-emerald-200 space-y-2">
                <div className="text-xs font-extrabold text-slate-900 flex items-center justify-between">
                  <span>Data Siswa</span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-900 text-[10px] rounded-md font-black">Siswa</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={downloadStudentXLSXTemplate}
                    className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Excel (.xlsx)
                  </button>
                  <button
                    onClick={downloadStudentCSVTemplate}
                    className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                  >
                    .csv
                  </button>
                </div>
              </div>

              {/* Template Guru */}
              <div className="bg-white p-3 rounded-xl border border-emerald-200 space-y-2">
                <div className="text-xs font-extrabold text-slate-900 flex items-center justify-between">
                  <span>Data Guru</span>
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-900 text-[10px] rounded-md font-black">Guru</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={downloadTeacherXLSXTemplate}
                    className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Excel (.xlsx)
                  </button>
                  <button
                    onClick={downloadTeacherCSVTemplate}
                    className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                  >
                    .csv
                  </button>
                </div>
              </div>

              {/* Template Kelas */}
              <div className="bg-white p-3 rounded-xl border border-emerald-200 space-y-2">
                <div className="text-xs font-extrabold text-slate-900 flex items-center justify-between">
                  <span>Data Kelas</span>
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-900 text-[10px] rounded-md font-black">Kelas</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={downloadClassXLSXTemplate}
                    className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Excel (.xlsx)
                  </button>
                  <button
                    onClick={downloadClassCSVTemplate}
                    className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg transition-colors cursor-pointer"
                  >
                    .csv
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Pilih Tipe Data & Format Visual Preview */}
          <div className="space-y-3">
            <div className="text-xs font-black text-slate-800 uppercase tracking-wider">
              2. Pilih Kategori Data Yang Akan Diimpor
            </div>

            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setCsvType('students')}
                className={`p-3 rounded-2xl border text-left font-black transition-all cursor-pointer ${
                  csvType === 'students'
                    ? 'bg-blue-900 text-white border-blue-900 shadow-md ring-2 ring-blue-500'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span>Data Siswa</span>
                  <Users className="w-4 h-4 opacity-70" />
                </div>
                <div className={`text-[10px] font-medium mt-1 ${csvType === 'students' ? 'text-blue-200' : 'text-slate-500'}`}>
                  NIS, Nama, Kelas, Gender
                </div>
              </button>

              <button
                type="button"
                onClick={() => setCsvType('teachers')}
                className={`p-3 rounded-2xl border text-left font-black transition-all cursor-pointer ${
                  csvType === 'teachers'
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md ring-2 ring-amber-400'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span>Data Guru</span>
                  <UserPlus className="w-4 h-4 opacity-70" />
                </div>
                <div className={`text-[10px] font-medium mt-1 ${csvType === 'teachers' ? 'text-amber-950/80' : 'text-slate-500'}`}>
                  Kode Guru, Nama, Mapel
                </div>
              </button>

              <button
                type="button"
                onClick={() => setCsvType('classes')}
                className={`p-3 rounded-2xl border text-left font-black transition-all cursor-pointer ${
                  csvType === 'classes'
                    ? 'bg-purple-900 text-white border-purple-900 shadow-md ring-2 ring-purple-500'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span>Data Kelas</span>
                  <BookOpen className="w-4 h-4 opacity-70" />
                </div>
                <div className={`text-[10px] font-medium mt-1 ${csvType === 'classes' ? 'text-purple-200' : 'text-slate-500'}`}>
                  Nama Kelas, Tingkat, Jurusan
                </div>
              </button>
            </div>

            {/* Format Visual Guide Table */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span>Format Kolom Tabel {csvType === 'students' ? 'Data Siswa' : csvType === 'teachers' ? 'Data Guru' : 'Data Kelas'}:</span>
                <span className="text-[11px] text-slate-500 font-medium">Header baris ke-1 diabaikan otomatis saat impor</span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 font-extrabold text-slate-800 border-b border-slate-200">
                    {csvType === 'students' && (
                      <tr>
                        <th className="px-3 py-2 border-r border-slate-200">Kolom 1: NIS</th>
                        <th className="px-3 py-2 border-r border-slate-200">Kolom 2: Nama Siswa</th>
                        <th className="px-3 py-2 border-r border-slate-200">Kolom 3: Nama Kelas</th>
                        <th className="px-3 py-2">Kolom 4: Jenis Kelamin (L/P)</th>
                      </tr>
                    )}
                    {csvType === 'teachers' && (
                      <tr>
                        <th className="px-3 py-2 border-r border-slate-200">Kolom 1: Kode Guru</th>
                        <th className="px-3 py-2 border-r border-slate-200">Kolom 2: Nama Lengkap Guru</th>
                        <th className="px-3 py-2">Kolom 3: Mata Pelajaran</th>
                      </tr>
                    )}
                    {csvType === 'classes' && (
                      <tr>
                        <th className="px-3 py-2 border-r border-slate-200">Kolom 1: Nama Kelas</th>
                        <th className="px-3 py-2 border-r border-slate-200">Kolom 2: Tingkat (X/XI/XII)</th>
                        <th className="px-3 py-2">Kolom 3: Jurusan</th>
                      </tr>
                    )}
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {csvType === 'students' && (
                      <>
                        <tr>
                          <td className="px-3 py-1.5 border-r border-slate-100 font-mono">26271020</td>
                          <td className="px-3 py-1.5 border-r border-slate-100">Ahmad Subarkah</td>
                          <td className="px-3 py-1.5 border-r border-slate-100 font-bold">X AKL 1</td>
                          <td className="px-3 py-1.5">L</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-1.5 border-r border-slate-100 font-mono">26271021</td>
                          <td className="px-3 py-1.5 border-r border-slate-100">Bunga Lestari</td>
                          <td className="px-3 py-1.5 border-r border-slate-100 font-bold">X DKV 1</td>
                          <td className="px-3 py-1.5">P</td>
                        </tr>
                      </>
                    )}
                    {csvType === 'teachers' && (
                      <>
                        <tr>
                          <td className="px-3 py-1.5 border-r border-slate-100 font-mono">G01</td>
                          <td className="px-3 py-1.5 border-r border-slate-100">Dantri Anjani, S.Hum.</td>
                          <td className="px-3 py-1.5">Bahasa Indonesia</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-1.5 border-r border-slate-100 font-mono">G02</td>
                          <td className="px-3 py-1.5 border-r border-slate-100">Pano Sanusi, S.Pd.I.</td>
                          <td className="px-3 py-1.5">Pendidikan Agama Islam</td>
                        </tr>
                      </>
                    )}
                    {csvType === 'classes' && (
                      <>
                        <tr>
                          <td className="px-3 py-1.5 border-r border-slate-100 font-bold">X AKL 1</td>
                          <td className="px-3 py-1.5 border-r border-slate-100">X</td>
                          <td className="px-3 py-1.5">AKL</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-1.5 border-r border-slate-100 font-bold">XI DKV 1</td>
                          <td className="px-3 py-1.5 border-r border-slate-100">XI</td>
                          <td className="px-3 py-1.5">DKV</td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Section 3: Upload File & Process */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div className="text-xs font-black text-slate-800 uppercase tracking-wider">
              3. Upload File Excel (.xlsx / .xls) Atau Paste Teks CSV
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Pilih File Komputer / HP:
              </label>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.txt"
                onChange={handleFileUpload}
                className="block w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-extrabold file:bg-emerald-100 file:text-emerald-950 hover:file:bg-emerald-200 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Atau Paste Teks CSV Langsung:
              </label>
              <textarea
                rows={5}
                placeholder={`Hasil pembacaan file Excel/CSV akan muncul di sini...\nAtau Anda dapat menempelkan (paste) teks CSV langsung.`}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-2xl font-mono text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            {importStatus && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-2xl text-xs font-extrabold flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{importStatus}</span>
              </div>
            )}

            <button
              onClick={handleProcessCSVImport}
              disabled={isSubmitting || !csvText.trim()}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-98"
            >
              <Upload className="w-5 h-5" />
              <span>{isSubmitting ? 'Memproses Impor Ke Cloud Database...' : `Proses Impor Data ${csvType === 'students' ? 'Siswa' : csvType === 'teachers' ? 'Guru' : 'Kelas'} Massal`}</span>
            </button>
          </div>
        </div>
      )}

      {/* EDIT STUDENT MODAL */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-purple-900" /> Edit Data Siswa
              </h3>
              <button
                onClick={() => setEditingStudent(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditStudent} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">NIS</label>
                <input
                  type="text"
                  value={editNis}
                  onChange={(e) => setEditNis(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Nama Lengkap Siswa</label>
                <input
                  type="text"
                  value={editStudentName}
                  onChange={(e) => setEditStudentName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Kelas</label>
                  <select
                    value={editStudentClassId}
                    onChange={(e) => setEditStudentClassId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                    required
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Jenis Kelamin</label>
                  <select
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value as 'L' | 'P')}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-900 hover:bg-purple-800 text-white font-extrabold rounded-xl text-xs shadow-md"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT TEACHER MODAL */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-purple-900" /> Edit Data Guru
              </h3>
              <button
                onClick={() => setEditingTeacher(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditTeacher} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Kode Guru</label>
                <input
                  type="text"
                  value={editTeacherCode}
                  onChange={(e) => setEditTeacherCode(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Nama Lengkap & Gelar</label>
                <input
                  type="text"
                  value={editTeacherName}
                  onChange={(e) => setEditTeacherName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Mata Pelajaran Utama</label>
                <input
                  type="text"
                  value={editTeacherSubject}
                  onChange={(e) => setEditTeacherSubject(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-900 hover:bg-purple-800 text-white font-extrabold rounded-xl text-xs shadow-md"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CLASS MODAL */}
      {editingClass && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-purple-900" /> Edit Data Kelas
              </h3>
              <button
                onClick={() => setEditingClass(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditClass} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Nama Kelas</label>
                <input
                  type="text"
                  value={editClassName}
                  onChange={(e) => setEditClassName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-extrabold"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Tingkat Kelas</label>
                  <select
                    value={editClassGrade}
                    onChange={(e) => setEditClassGrade(e.target.value as 'X' | 'XI' | 'XII')}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  >
                    <option value="X">Kelas X</option>
                    <option value="XI">Kelas XI</option>
                    <option value="XII">Kelas XII</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Jurusan</label>
                  <input
                    type="text"
                    value={editClassDept}
                    onChange={(e) => setEditClassDept(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-900 hover:bg-purple-800 text-white font-extrabold rounded-xl text-xs shadow-md"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* SUB-TAB 4: KELOLA JAM KBM */}
      {activeSubTab === 'schedule_kbm' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-4 sm:p-5 rounded-2xl shadow-xs">
            <div>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <h2 className="text-base sm:text-lg font-black text-white">
                  Kelola Jam Jadwal KBM & Bel Sekolah
                </h2>
              </div>
              <p className="text-xs text-blue-200 mt-1 max-w-2xl">
                Super Admin dapat mengubah susunan jam KBM, waktu mulai/selesai, serta kegiatan khusus (seperti Upacara, Istirahat, Sholat). Perubahan disimpan langsung ke Cloud Database.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              <button
                onClick={handleCopyScheduleToAllDays}
                disabled={isSavingSchedule}
                className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                title="Terapkan susunan jam hari ini ke semua hari kerja"
              >
                <Copy className="w-4 h-4" />
                <span>Salin ke Semua Hari</span>
              </button>
              <button
                onClick={handleSaveDayScheduleToFirestore}
                disabled={isSavingSchedule}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Hari {selectedScheduleDay}</span>
              </button>
            </div>
          </div>

          {/* Success Message Notification */}
          {scheduleSuccessMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 font-extrabold text-xs flex items-center gap-2 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{scheduleSuccessMsg}</span>
            </div>
          )}

          {/* Day Selector Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200">
            {['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'].map((day) => {
              const isSelected = selectedScheduleDay === day;
              const periodCount = currentScheduleMap[day]?.periods?.length || 0;
              return (
                <button
                  key={day}
                  onClick={() => setSelectedScheduleDay(day)}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-blue-950 text-white shadow-sm ring-2 ring-blue-600'
                      : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-900'
                  }`}
                >
                  <span>{day}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] ${
                      isSelected ? 'bg-amber-400 text-slate-950 font-extrabold' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {periodCount} Sesi
                  </span>
                </button>
              );
            })}
          </div>

          {/* Table Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs font-bold text-slate-700">
              Menampilkan <span className="text-blue-900 font-black">{editingPeriods.length} Sesi KBM</span> untuk Hari <span className="text-blue-900 font-black">{selectedScheduleDay}</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleSortPeriodsByTime}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Urutkan berdasarkan jam mulai"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-blue-700" />
                <span>Urutkan Jam</span>
              </button>

              <button
                onClick={openAddPeriodForm}
                className="px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Jam / Sesi Baru</span>
              </button>
            </div>
          </div>

          {/* Periods Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-100 text-slate-800 uppercase text-[11px] font-extrabold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">No / Sesi</th>
                  <th className="px-4 py-3 whitespace-nowrap">Waktu Mulai - Selesai</th>
                  <th className="px-4 py-3">Nama Kegiatan / Deskripsi</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {editingPeriods.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500 italic">
                      Belum ada jam pelajaran untuk hari {selectedScheduleDay}. Klik tombol "Tambah Jam / Sesi Baru" untuk menambahkan.
                    </td>
                  </tr>
                ) : (
                  editingPeriods.map((p, idx) => {
                    const isSpecial = p.periodNumber < 0;
                    return (
                      <tr
                        key={idx}
                        className={isSpecial ? 'bg-amber-50/70 hover:bg-amber-100/60 font-bold' : 'hover:bg-blue-50/40 text-slate-800'}
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          {p.periodNumber === 0 ? (
                            <span className="px-2.5 py-1 bg-blue-100 text-blue-900 rounded-lg font-black text-xs">
                              Jam Ke-0
                            </span>
                          ) : p.periodNumber > 0 ? (
                            <span className="font-black text-blue-950 text-xs">
                              Jam Ke-{p.periodNumber}
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 bg-amber-200 text-amber-950 rounded-lg font-black text-xs">
                              Kegiatan Khusus
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono font-black text-blue-900 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>{p.timeRange || `${p.startTime} - ${p.endTime}`}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {p.activityName ? (
                            <span className="font-extrabold text-slate-900">
                              {p.activityName}
                            </span>
                          ) : (
                            <span className="text-slate-500 text-xs italic">
                              Kegiatan Belajar Mengajar (KBM)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleMovePeriod(idx, 'up')}
                              disabled={idx === 0}
                              className="p-1 text-slate-500 hover:text-blue-900 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer"
                              title="Pindah Ke Atas"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleMovePeriod(idx, 'down')}
                              disabled={idx === editingPeriods.length - 1}
                              className="p-1 text-slate-500 hover:text-blue-900 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer"
                              title="Pindah Ke Bawah"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => openEditPeriodForm(idx)}
                              className="p-1.5 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                              title="Edit Jam"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeletePeriod(idx)}
                              className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                              title="Hapus Jam"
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

          {/* Form Modal Add / Edit Period */}
          {showPeriodForm && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-scale-up">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-extrabold text-slate-900">
                    {editingPeriodIndex !== null ? 'Edit Jam / Sesi KBM' : 'Tambah Jam / Sesi KBM Baru'}
                  </h3>
                  <button
                    onClick={() => setShowPeriodForm(false)}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSavePeriod} className="space-y-4">
                  {/* Option: Jam Pelajaran Biasa vs Kegiatan Khusus */}
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-black text-slate-900">Jenis Sesi</div>
                      <div className="text-[11px] text-slate-500">Pilih jenis jam pelajaran atau istirahat/upacara</div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsSpecialActivity(false)}
                        className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                          !isSpecialActivity ? 'bg-blue-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                      >
                        Jam KBM
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsSpecialActivity(true)}
                        className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                          isSpecialActivity ? 'bg-amber-500 text-slate-950' : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                      >
                        Kegiatan Khusus
                      </button>
                    </div>
                  </div>

                  {!isSpecialActivity && (
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        Nomor Jam Ke-
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="20"
                        value={periodNumberInput}
                        onChange={(e) => setPeriodNumberInput(Number(e.target.value))}
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-black"
                        required
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        Jam Mulai
                      </label>
                      <input
                        type="time"
                        value={startTimeInput}
                        onChange={(e) => setStartTimeInput(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold font-mono"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        Jam Selesai
                      </label>
                      <input
                        type="time"
                        value={endTimeInput}
                        onChange={(e) => setEndTimeInput(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Nama Kegiatan / Keterangan {isSpecialActivity ? '(Wajib)' : '(Opsional)'}
                    </label>
                    <input
                      type="text"
                      placeholder={isSpecialActivity ? 'mis. Upacara Bendera, Istirahat, Sholat' : 'mis. Kegiatan Belajar Mengajar'}
                      value={activityNameInput}
                      onChange={(e) => setActivityNameInput(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                      required={isSpecialActivity}
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowPeriodForm(false)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white font-extrabold rounded-xl text-xs shadow-md cursor-pointer"
                    >
                      {editingPeriodIndex !== null ? 'Simpan Perubahan' : 'Tambah Sesi'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 5: KELOLA GURU PIKET PER HARI */}
      {activeSubTab === 'piket_teachers' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white p-4 sm:p-5 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-amber-400" />
                <h2 className="text-base sm:text-lg font-black text-white">
                  Kelola Petugas Guru Piket Harian (Senin - Sabtu)
                </h2>
              </div>
              <p className="text-xs text-blue-200 mt-1 max-w-2xl">
                Super Admin dapat menentukan nama-nama Guru Piket yang bertugas pada masing-masing hari kerja. Klik "Simpan Perubahan Guru Piket" untuk memperbarui data secara instan di Dashboard.
              </p>
            </div>

            <button
              onClick={handleSaveAllPiketSchedule}
              disabled={isSavingSchedule}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-xl flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <Save className="w-4.5 h-4.5" />
              <span>{isSavingSchedule ? 'Menyimpan...' : 'Simpan Perubahan Guru Piket'}</span>
            </button>
          </div>

          {/* Success Notification */}
          {piketSuccessMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 font-extrabold text-xs flex items-center gap-2 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{piketSuccessMsg}</span>
            </div>
          )}

          {/* Grid of Days (Senin - Sabtu) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'].map((dayKey) => {
              const dayData = currentScheduleMap[dayKey] || { dayName: dayKey, teachers: [], periods: [] };
              const teacherList = dayData.teachers || [];

              return (
                <div
                  key={dayKey}
                  className="bg-slate-50/70 rounded-2xl border border-slate-200 p-4 space-y-4 hover:border-blue-300 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Day Header */}
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-blue-800" />
                        <span className="font-black text-slate-900 text-sm tracking-wide">
                          HARI {dayKey}
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 bg-blue-100 text-blue-900 rounded-full font-black text-xs">
                        {teacherList.length} Guru
                      </span>
                    </div>

                    {/* Teacher List */}
                    <div className="space-y-2">
                      {teacherList.length === 0 ? (
                        <p className="text-xs text-slate-500 italic p-3 bg-white rounded-xl border border-slate-200/60">
                          Belum ada guru piket ditambahkan untuk hari {dayKey}.
                        </p>
                      ) : (
                        teacherList.map((tName, tIdx) => (
                          <div
                            key={tIdx}
                            className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs font-bold text-slate-800 shadow-2xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                              <span className="truncate max-w-[150px] sm:max-w-[170px]">{tName}</span>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleOpenEditPiketTeacher(dayKey, tIdx, tName)}
                                className="p-1 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Nama Guru Piket"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleRemoveTeacherFromPiket(dayKey, tIdx)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Hapus dari jadwal piket"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Add Teacher to this Day Section */}
                  <div className="pt-3 border-t border-slate-200/80 space-y-2">
                    <div className="text-[11px] font-extrabold text-slate-700">
                      + Tambah Guru Piket Hari {dayKey}:
                    </div>

                    <div className="space-y-2">
                      {/* Dropdown select from existing teachers */}
                      <select
                        value={selectedTeacherForPiket}
                        onChange={(e) => {
                          setSelectedTeacherForPiket(e.target.value);
                          if (e.target.value) setCustomTeacherPiketName('');
                        }}
                        className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                      >
                        <option value="">-- Pilih Dari Master Guru --</option>
                        {teachers.map((t) => (
                          <option key={t.id} value={t.name}>
                            {t.name} ({t.subject})
                          </option>
                        ))}
                      </select>

                      {/* Manual text input if not in list */}
                      {!selectedTeacherForPiket && (
                        <input
                          type="text"
                          placeholder="Atau ketik nama guru manual..."
                          value={customTeacherPiketName}
                          onChange={(e) => setCustomTeacherPiketName(e.target.value)}
                          className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                        />
                      )}

                      <button
                        onClick={() => handleAddTeacherToPiket(dayKey)}
                        disabled={!selectedTeacherForPiket && !customTeacherPiketName.trim()}
                        className="w-full py-2 bg-blue-900 hover:bg-blue-800 disabled:opacity-40 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Ke Piket {dayKey}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* EDIT PIKET TEACHER MODAL */}
      {editingPiketTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-blue-900" /> Edit Nama Guru Piket (Hari {editingPiketTeacher.dayKey})
              </h3>
              <button
                onClick={() => setEditingPiketTeacher(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditPiketTeacher} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Nama Guru Piket Bertugas</label>
                <input
                  type="text"
                  value={editingPiketTeacherName}
                  onChange={(e) => setEditingPiketTeacherName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  placeholder="Ketik nama lengkap guru..."
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingPiketTeacher(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white font-extrabold rounded-xl text-xs shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Perubahan Nama</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 1: NAIK KELAS MASSAL */}
      {showNaikKelasModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 bg-amber-100 text-amber-700 rounded-xl flex items-center justify-center font-black">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Aksi Massal: Kenaikan Kelas</h3>
                  <p className="text-[11px] text-slate-500 font-medium">Proses kenaikan tingkat siswa untuk pergantian tahun ajaran</p>
                </div>
              </div>
              <button
                onClick={() => setShowNaikKelasModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {naikKelasSuccessMsg && (
              <div className="p-3.5 bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{naikKelasSuccessMsg}</span>
              </div>
            )}

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-amber-950 space-y-1">
                <div className="font-extrabold flex items-center gap-1">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Mekanisme Kenaikan Kelas</span>
                </div>
                <p className="text-[11px] text-amber-900 leading-relaxed font-medium">
                  Sistem akan secara otomatis memindahkan seluruh siswa di Tingkat terpilih ke Tingkat berikutnya dengan mencocokkan nama rombel (misal: <strong>X AKL 1 &rarr; XI AKL 1</strong>).
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1.5">Pilih Tingkat Siswa Yang Akan Dinaikkan</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setNaikKelasSourceGrade('X')}
                    className={`p-3 rounded-2xl border text-center font-black transition-all cursor-pointer ${
                      naikKelasSourceGrade === 'X'
                        ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-sm">Kelas X &rarr; Kelas XI</div>
                    <div className="text-[10px] font-semibold opacity-80 mt-0.5">
                      {students.filter(s => classes.find(c => c.id === s.classId || c.name === s.className)?.grade === 'X').length} Siswa Terdaftar
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNaikKelasSourceGrade('XI')}
                    className={`p-3 rounded-2xl border text-center font-black transition-all cursor-pointer ${
                      naikKelasSourceGrade === 'XI'
                        ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-sm">Kelas XI &rarr; Kelas XII</div>
                    <div className="text-[10px] font-semibold opacity-80 mt-0.5">
                      {students.filter(s => classes.find(c => c.id === s.classId || c.name === s.className)?.grade === 'XI').length} Siswa Terdaftar
                    </div>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowNaikKelasModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleNaikKelas}
                disabled={isProcessingNaikKelas}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs cursor-pointer shadow-md flex items-center gap-1.5 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isProcessingNaikKelas ? 'Memproses...' : `Jalankan Naik Kelas (${naikKelasSourceGrade} ke ${naikKelasSourceGrade === 'X' ? 'XI' : 'XII'})`}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: HAPUS SISWA KELAS XII (LULUS) */}
      {showHapusLulusModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 bg-rose-100 text-rose-700 rounded-xl flex items-center justify-center font-black">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Aksi Massal: Hapus Siswa Lulus (Kelas XII)</h3>
                  <p className="text-[11px] text-slate-500 font-medium">Pembersihan data angkatan lulusan / alumni tahun lalu</p>
                </div>
              </div>
              <button
                onClick={() => setShowHapusLulusModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 text-rose-950 space-y-2">
                <div className="font-extrabold flex items-center gap-1.5 text-rose-900 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>PERINGATAN SANGAT PENTING</span>
                </div>
                <p className="text-[11px] text-rose-900 leading-relaxed font-medium">
                  Tindakan ini akan menghapus <strong>PERMANEN</strong> seluruh data siswa yang terdaftar pada Tingkat <strong>Kelas XII</strong> di Cloud Firestore.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <div className="text-slate-700 font-bold flex items-center justify-between">
                  <span>Total Siswa Kelas XII Saat Ini:</span>
                  <span className="text-sm font-black text-purple-900 bg-purple-100 px-3 py-1 rounded-xl">
                    {students.filter(s => {
                      const cls = classes.find(c => c.id === s.classId || c.name === s.className);
                      return cls ? cls.grade === 'XII' : s.className.toUpperCase().includes('XII');
                    }).length} Siswa
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  Disarankan untuk menekan tombol <strong>"Export Excel"</strong> atau <strong>"Backup Master Data"</strong> terlebih dahulu agar memiliki arsip offline.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowHapusLulusModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleHapusSiswaLulus}
                disabled={isProcessingHapusLulus}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-xs cursor-pointer shadow-md flex items-center gap-1.5 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isProcessingHapusLulus ? 'Menghapus...' : 'Ya, Hapus Permanen Siswa Kelas XII'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
