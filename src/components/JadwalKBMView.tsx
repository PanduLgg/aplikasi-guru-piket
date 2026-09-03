import React, { useState, useMemo, useEffect } from 'react';
import { 
  Calendar, Clock, Search, Filter, Edit3, Save, RotateCcw, AlertTriangle, 
  CheckCircle2, Users, BookOpen, Layers, Printer, Download, Upload, Sparkles, 
  X, Plus, Trash2, ArrowRight, Eye, ShieldAlert, Check, Palette, 
  Settings2, ChevronRight, School, RefreshCw, HelpCircle, FileSpreadsheet
} from 'lucide-react';
import { 
  UserAccount, ClassModel, Teacher, AbsentTeacher, PiketScheduleDay, 
  TeacherMapping, TeacherSubjectDetail, ScheduleDayMatrix 
} from '../types';
import { 
  saveScheduleDayCells, saveSingleScheduleCell, saveTeacherMapping, 
  saveAllTeacherMappings, deleteTeacherMapping, clearAllScheduleMatrix, 
  resetScheduleToFactoryDefault, getGradeRank 
} from '../lib/firebase';
import { INITIAL_TEACHER_MAPPINGS, INITIAL_SCHEDULE_MATRIX } from '../data/scheduleInitialData';
import { PIKET_SCHEDULE, INITIAL_CLASSES } from '../data/initialData';
import { ScheduleExcelImportModal } from './ScheduleExcelImportModal';
import * as XLSX from 'xlsx';

// Preset color options for teacher code color customization
export interface ColorPreset {
  id: string;
  name: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
}

export const COLOR_PRESETS: ColorPreset[] = [
  { id: 'emerald', name: 'Hijau Emerald', textColor: '#059669', bgColor: '#ecfdf5', borderColor: '#a7f3d0' },
  { id: 'blue', name: 'Biru Royal', textColor: '#2563eb', bgColor: '#eff6ff', borderColor: '#bfdbfe' },
  { id: 'indigo', name: 'Indigo / Nila', textColor: '#4f46e5', bgColor: '#eef2ff', borderColor: '#c7d2fe' },
  { id: 'purple', name: 'Ungu Violet', textColor: '#7c3aed', bgColor: '#f5f3ff', borderColor: '#ddd6fe' },
  { id: 'rose', name: 'Merah Rose', textColor: '#e11d48', bgColor: '#fff1f2', borderColor: '#fecdd3' },
  { id: 'amber', name: 'Kuning Amber', textColor: '#d97706', bgColor: '#fffbeb', borderColor: '#fde68a' },
  { id: 'orange', name: 'Oranye Hangat', textColor: '#ea580c', bgColor: '#fff7ed', borderColor: '#fed7aa' },
  { id: 'teal', name: 'Teal Pirus', textColor: '#0d9488', bgColor: '#f0fdfa', borderColor: '#99f6e4' },
  { id: 'cyan', name: 'Cyan Langit', textColor: '#0891b2', bgColor: '#ecfeff', borderColor: '#a5f3fc' },
  { id: 'pink', name: 'Pink Fuchsia', textColor: '#db2777', bgColor: '#fdf2f8', borderColor: '#fbcfe8' },
  { id: 'slate', name: 'Abu Slate', textColor: '#334155', bgColor: '#f8fafc', borderColor: '#cbd5e1' },
];

interface JadwalKBMViewProps {
  currentUser: UserAccount;
  classes?: ClassModel[];
  teachers?: Teacher[];
  absentTeachers?: AbsentTeacher[];
  piketSchedule?: Record<string, PiketScheduleDay>;
  scheduleMatrix?: Record<string, Record<string, string>>;
  teacherMappings?: TeacherMapping[];
}

export const JadwalKBMView: React.FC<JadwalKBMViewProps> = ({
  currentUser,
  classes = [],
  teachers = [],
  absentTeachers = [],
  piketSchedule = PIKET_SCHEDULE,
  scheduleMatrix = INITIAL_SCHEDULE_MATRIX,
  teacherMappings = INITIAL_TEACHER_MAPPINGS,
}) => {
  const isSuperadmin = currentUser.role === 'superadmin';

  // Determine current day in Indonesian format
  const getTodayDayName = (): string => {
    const dayIndex = new Date().getDay();
    const map = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
    const d = map[dayIndex];
    return d === 'MINGGU' ? 'SENIN' : d;
  };

  const [selectedDay, setSelectedDay] = useState<string>(getTodayDayName());
  // Sub-menu views: 'matrix' | 'byClass' | 'byTeacher' | 'masterCodes'
  const [activeSubMenu, setActiveSubMenu] = useState<'matrix' | 'byClass' | 'byTeacher' | 'masterCodes'>('matrix');
  const [selectedTeacherNumber, setSelectedTeacherNumber] = useState<number>(1);
  const [selectedClassId, setSelectedClassId] = useState<string>('cls-x-akl');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Superadmin Editing Mode
  const [isEditMode, setIsEditMode] = useState(false);
  const [isImportExcelModalOpen, setIsImportExcelModalOpen] = useState(false);
  const [editingCell, setEditingCell] = useState<{ 
    day: string;
    period: number; 
    classId: string; 
    value: string;
    sourceView?: 'matrix' | 'byClass';
  } | null>(null);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Clear Matrix Modal confirmation
  const [clearConfirmModal, setClearConfirmModal] = useState<{
    open: boolean;
    type: 'currentDay' | 'allDays';
    day?: string;
  }>({ open: false, type: 'currentDay' });

  // Inspector / Modal Detail
  const [inspectCell, setInspectCell] = useState<{
    day: string;
    period: number;
    timeRange: string;
    classId: string;
    className: string;
    code: string;
  } | null>(null);

  // Master Teacher Mapping Editing State
  const [isEditTeacherModalOpen, setIsEditTeacherModalOpen] = useState(false);
  const [teacherFormData, setTeacherFormData] = useState<TeacherMapping>({
    teacherNumber: 1,
    teacherName: '',
    defaultSubject: '',
    isRed: false,
    textColor: '#2563eb',
    bgColor: '#eff6ff',
    colorPreset: 'blue',
    subjects: []
  });
  const [isNewTeacherMode, setIsNewTeacherMode] = useState(false);

  // Real-time time tracker to highlight current period
  const [currentTimeStr, setCurrentTimeStr] = useState<string>(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTimeStr(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Helper to resolve color style for a teacher code
  const resolveTeacherColorStyle = (mapping?: TeacherMapping, isRedDefault?: boolean) => {
    if (!mapping) {
      if (isRedDefault) {
        return {
          textColor: '#dc2626',
          bgColor: '#fee2e2',
          borderColor: '#fca5a5',
          isCustom: true
        };
      }
      return {
        textColor: '#334155',
        bgColor: '#f1f5f9',
        borderColor: '#cbd5e1',
        isCustom: false
      };
    }

    if (mapping.textColor && mapping.bgColor) {
      return {
        textColor: mapping.textColor,
        bgColor: mapping.bgColor,
        borderColor: mapping.textColor + '40',
        isCustom: true
      };
    }

    if (mapping.colorPreset) {
      const foundPreset = COLOR_PRESETS.find(p => p.id === mapping.colorPreset);
      if (foundPreset) {
        return {
          textColor: foundPreset.textColor,
          bgColor: foundPreset.bgColor,
          borderColor: foundPreset.borderColor,
          isCustom: true
        };
      }
    }

    if (mapping.isRed || isRedDefault) {
      return {
        textColor: '#dc2626',
        bgColor: '#fee2e2',
        borderColor: '#fca5a5',
        isCustom: true
      };
    }

    return {
      textColor: '#1e293b',
      bgColor: '#f8fafc',
      borderColor: '#e2e8f0',
      isCustom: false
    };
  };

  // Quick helper to map teacher code (e.g. "20A", "27/29A", "13") to full details
  const resolveCodeDetails = (code: string | undefined) => {
    if (!code || !code.trim()) return null;
    const clean = code.trim();

    // Check for team teaching (e.g. "27/29A", "32B/31A")
    if (clean.includes('/')) {
      const parts = clean.split('/');
      const resolvedParts = parts.map(p => resolveCodeDetails(p));
      const hasRed = resolvedParts.some(r => r?.isRed);
      const firstColor = resolvedParts[0]?.colorStyle;

      return {
        isTeamTeaching: true,
        parts: resolvedParts,
        rawCode: clean,
        displayName: resolvedParts.map(r => r?.teacherName || r?.rawCode).join(' & '),
        subjectName: resolvedParts.map(r => r?.subjectName || '').filter(Boolean).join(' / '),
        isRed: hasRed,
        colorStyle: firstColor || { textColor: '#4f46e5', bgColor: '#eef2ff', borderColor: '#c7d2fe', isCustom: true },
        teacherNumbers: resolvedParts.map(r => r?.teacherNumber).filter((n): n is number => n !== undefined)
      };
    }

    // Extract numeric part and optional letter part (e.g. "20" and "A" from "20A")
    const match = clean.match(/^(\d+)([A-Za-z]?)$/);
    if (!match) {
      return {
        rawCode: clean,
        teacherNumber: undefined,
        letter: '',
        teacherName: `Kode ${clean}`,
        subjectName: 'Mata Pelajaran KBM',
        category: 'Umum',
        isRed: false,
        colorStyle: { textColor: '#475569', bgColor: '#f8fafc', borderColor: '#cbd5e1', isCustom: false }
      };
    }

    const num = parseInt(match[1], 10);
    const letter = match[2].toUpperCase();
    const mapping = teacherMappings.find(m => m.teacherNumber === num);
    const isRedDefault = [13, 14, 15, 16, 28].includes(num);

    if (!mapping) {
      // Check teachers array from props as fallback
      const foundTch = teachers.find(t => t.code === String(num));
      const colorStyle = resolveTeacherColorStyle(undefined, isRedDefault);
      return {
        rawCode: clean,
        teacherNumber: num,
        letter,
        teacherName: foundTch ? foundTch.name : `Guru Kode ${num}`,
        subjectName: foundTch ? foundTch.subject : 'Mata Pelajaran',
        category: 'Umum',
        isRed: isRedDefault,
        colorStyle
      };
    }

    const specificSub = mapping.subjects?.find(s => s.codeLetter.toUpperCase() === letter || s.fullCode.toUpperCase() === clean);
    const subjectName = specificSub ? specificSub.subjectName : (mapping.defaultSubject || 'Mata Pelajaran');
    const category = specificSub?.category || 'Kejuruan';
    const isRed = mapping.isRed || isRedDefault;
    const colorStyle = resolveTeacherColorStyle(mapping, isRedDefault);

    return {
      rawCode: clean,
      teacherNumber: num,
      letter,
      teacherName: mapping.teacherName,
      subjectName,
      category,
      isRed,
      colorStyle
    };
  };

  // Check if a teacher code is absent on a given day
  const isTeacherCodeAbsentToday = (code: string | undefined, day: string) => {
    if (!code || day !== getTodayDayName()) return null;
    const details = resolveCodeDetails(code);
    if (!details) return null;

    const todayDateStr = new Date().toISOString().split('T')[0];
    const todayAbsents = absentTeachers.filter(a => a.date === todayDateStr);

    if (details.teacherNumbers && details.teacherNumbers.length > 0) {
      for (const num of details.teacherNumbers) {
        const found = todayAbsents.find(a => a.teacherId === `tch-${num}` || a.teacherName.toLowerCase().includes(details.displayName?.toLowerCase() || ''));
        if (found) return found;
      }
    }

    if (details.teacherNumber) {
      const found = todayAbsents.find(a => 
        a.teacherId === `tch-${details.teacherNumber}` || 
        (details.teacherName && a.teacherName.toLowerCase().includes(details.teacherName.toLowerCase()))
      );
      if (found) return found;
    }

    return null;
  };

  // Get active period right now
  const currentActivePeriod = useMemo(() => {
    if (selectedDay !== getTodayDayName()) return null;
    const dayConfig = piketSchedule?.[selectedDay] || PIKET_SCHEDULE[selectedDay];
    if (!dayConfig || !dayConfig.periods) return null;

    for (const p of dayConfig.periods) {
      if (p.startTime && p.endTime) {
        if (currentTimeStr >= p.startTime && currentTimeStr <= p.endTime) {
          return p;
        }
      }
    }
    return null;
  }, [selectedDay, piketSchedule, currentTimeStr]);

  // Ordered Class list strictly synchronized with Master Data
  const orderedClasses = useMemo(() => {
    const sourceList = classes && classes.length > 0 ? classes : INITIAL_CLASSES;
    return [...sourceList].sort((a, b) => {
      const rankA = getGradeRank(a.grade);
      const rankB = getGradeRank(b.grade);
      if (rankA !== rankB) return rankA - rankB;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [classes]);

  // Dynamic Grade Groups for Matrix Header
  const gradeGroups = useMemo(() => {
    const groupsMap = new Map<string, ClassModel[]>();

    orderedClasses.forEach(cls => {
      const g = (cls.grade || 'Lainnya').trim();
      if (!groupsMap.has(g)) {
        groupsMap.set(g, []);
      }
      groupsMap.get(g)!.push(cls);
    });

    const gradeStyleMap: Record<string, { bgClass: string; textClass: string; badgeColor: string }> = {
      'X': { bgClass: 'bg-indigo-950/90', textClass: 'text-indigo-200', badgeColor: 'text-indigo-300' },
      'XI': { bgClass: 'bg-blue-950/90', textClass: 'text-blue-200', badgeColor: 'text-blue-300' },
      'XII': { bgClass: 'bg-slate-950/90', textClass: 'text-emerald-200', badgeColor: 'text-emerald-300' },
    };

    const result: { grade: string; gradeLabel: string; classes: ClassModel[]; bgClass: string; textClass: string; badgeColor: string }[] = [];

    groupsMap.forEach((classList, grade) => {
      const style = gradeStyleMap[grade.toUpperCase()] || {
        bgClass: 'bg-slate-900',
        textClass: 'text-slate-200',
        badgeColor: 'text-slate-300'
      };
      
      const normalizedLabel = grade.toUpperCase().startsWith('KELAS')
        ? grade.toUpperCase()
        : `KELAS ${grade.toUpperCase()}`;

      result.push({
        grade,
        gradeLabel: normalizedLabel,
        classes: classList,
        bgClass: style.bgClass,
        textClass: style.textClass,
        badgeColor: style.badgeColor
      });
    });

    return result;
  }, [orderedClasses]);

  // Keep selectedClassId valid when master classes change
  useEffect(() => {
    if (orderedClasses.length > 0) {
      if (!selectedClassId || !orderedClasses.some(c => c.id === selectedClassId)) {
        setSelectedClassId(orderedClasses[0].id);
      }
    }
  }, [orderedClasses, selectedClassId]);

  // Current day periods
  const dayPeriods = useMemo(() => {
    return (piketSchedule?.[selectedDay] || PIKET_SCHEDULE[selectedDay])?.periods || [];
  }, [selectedDay, piketSchedule]);

  // Current day piket teachers
  const dayPiketTeachers = useMemo(() => {
    return (piketSchedule?.[selectedDay] || PIKET_SCHEDULE[selectedDay])?.teachers || [];
  }, [selectedDay, piketSchedule]);

  // Day's schedule cells
  const currentDayCells = useMemo(() => {
    return scheduleMatrix?.[selectedDay] || INITIAL_SCHEDULE_MATRIX[selectedDay] || {};
  }, [selectedDay, scheduleMatrix]);

  // Count total assigned periods for the selected day
  const currentDayFilledCellsCount = useMemo(() => {
    return Object.keys(currentDayCells).filter(k => Boolean(currentDayCells[k]?.trim())).length;
  }, [currentDayCells]);

  // Handle cell click (Inspect or Edit)
  const handleCellClick = (periodNumber: number, classModel: ClassModel, currentVal: string, sourceDay = selectedDay, sourceView: 'matrix' | 'byClass' = 'matrix') => {
    const dayConfig = piketSchedule?.[sourceDay] || PIKET_SCHEDULE[sourceDay];
    const periodObj = dayConfig?.periods?.find(p => p.periodNumber === periodNumber);

    if (isEditMode && isSuperadmin) {
      setEditingCell({
        day: sourceDay,
        period: periodNumber,
        classId: classModel.id,
        value: currentVal || '',
        sourceView
      });
    } else {
      setInspectCell({
        day: sourceDay,
        period: periodNumber,
        timeRange: periodObj?.timeRange || '',
        classId: classModel.id,
        className: classModel.name,
        code: currentVal || ''
      });
    }
  };

  // Save single cell edit
  const handleSaveCell = async (newVal: string) => {
    if (!editingCell) return;
    try {
      setIsSaving(true);
      await saveSingleScheduleCell(
        editingCell.day || selectedDay,
        editingCell.period,
        editingCell.classId,
        newVal,
        currentUser.name
      );
      setEditingCell(null);
      setSaveSuccessNotice('Jadwal berhasil diperbarui & tersinkronisasi realtime ke semua tampilan!');
      setTimeout(() => setSaveSuccessNotice(null), 3000);
    } catch (err) {
      console.error('Error saving cell:', err);
      alert('Gagal menyimpan jadwal: ' + err);
    } finally {
      setIsSaving(false);
    }
  };

  // Quick duplicate cell value to subsequent periods
  const handleDuplicateToNextPeriods = async (classId: string, startPeriod: number, codeVal: string, count: number) => {
    try {
      setIsSaving(true);
      const targetDay = editingCell?.day || selectedDay;
      const targetDayConfig = piketSchedule?.[targetDay] || PIKET_SCHEDULE[targetDay];
      const targetDayPeriods = targetDayConfig?.periods || [];
      const updatedCells = { ...(scheduleMatrix?.[targetDay] || {}) };

      for (let i = 0; i < count; i++) {
        const targetPeriod = startPeriod + i;
        const exists = targetDayPeriods.some(p => p.periodNumber === targetPeriod);
        if (exists) {
          updatedCells[`${targetPeriod}_${classId}`] = codeVal.trim();
        }
      }
      await saveScheduleDayCells(targetDay, updatedCells, currentUser.name);
      setEditingCell(null);
      setSaveSuccessNotice(`Berhasil menerapkan kode ${codeVal} untuk ${count} jam berturut-turut!`);
      setTimeout(() => setSaveSuccessNotice(null), 3000);
    } catch (err) {
      console.error('Error duplicating cell:', err);
      alert('Gagal menduplikasi: ' + err);
    } finally {
      setIsSaving(false);
    }
  };

  // Clear Matrix Action
  const handleExecuteClearMatrix = async () => {
    try {
      setIsSaving(true);
      if (clearConfirmModal.type === 'currentDay') {
        const dayToClear = clearConfirmModal.day || selectedDay;
        await saveScheduleDayCells(dayToClear, {}, currentUser.name);
        setSaveSuccessNotice(`Matriks jadwal hari ${dayToClear} telah berhasil dikosongkan!`);
      } else {
        await clearAllScheduleMatrix(currentUser.name);
        setSaveSuccessNotice('Seluruh matriks jadwal KBM (Senin-Sabtu) telah berhasil dikosongkan!');
      }
      setClearConfirmModal({ open: false, type: 'currentDay' });
      setTimeout(() => setSaveSuccessNotice(null), 4000);
    } catch (err) {
      console.error('Error clearing schedule matrix:', err);
      alert('Gagal mengosongkan jadwal: ' + err);
    } finally {
      setIsSaving(false);
    }
  };

  // Open Teacher Edit Modal
  const handleOpenEditTeacher = (mapping: TeacherMapping) => {
    setIsNewTeacherMode(false);
    setTeacherFormData({
      ...mapping,
      textColor: mapping.textColor || '#2563eb',
      bgColor: mapping.bgColor || '#eff6ff',
      colorPreset: mapping.colorPreset || 'blue',
      subjects: mapping.subjects ? [...mapping.subjects] : []
    });
    setIsEditTeacherModalOpen(true);
  };

  // Open New Teacher Modal
  const handleOpenNewTeacher = () => {
    setIsNewTeacherMode(true);
    // Find next available number
    const maxNum = teacherMappings.reduce((acc, curr) => Math.max(acc, curr.teacherNumber), 0);
    const nextNum = maxNum + 1;

    setTeacherFormData({
      teacherNumber: nextNum,
      teacherName: '',
      defaultSubject: '',
      isRed: false,
      textColor: '#2563eb',
      bgColor: '#eff6ff',
      colorPreset: 'blue',
      subjects: []
    });
    setIsEditTeacherModalOpen(true);
  };

  // Save Teacher Mapping
  const handleSaveTeacherMapping = async () => {
    if (!teacherFormData.teacherName.trim()) {
      alert('Nama guru wajib diisi.');
      return;
    }
    if (!teacherFormData.defaultSubject.trim()) {
      alert('Mata pelajaran utama wajib diisi.');
      return;
    }

    try {
      setIsSaving(true);
      // Clean up subjects: if empty, standard single subject without suffix
      let finalSubjects = teacherFormData.subjects;
      if (!finalSubjects || finalSubjects.length === 0) {
        finalSubjects = [{
          codeLetter: '',
          fullCode: String(teacherFormData.teacherNumber),
          subjectName: teacherFormData.defaultSubject.trim(),
          category: 'Kejuruan'
        }];
      } else {
        finalSubjects = finalSubjects.map(s => {
          const codeLetter = (s.codeLetter || '').trim().toUpperCase();
          return {
            codeLetter,
            fullCode: codeLetter ? `${teacherFormData.teacherNumber}${codeLetter}` : String(teacherFormData.teacherNumber),
            subjectName: s.subjectName?.trim() || teacherFormData.defaultSubject.trim(),
            category: s.category || 'Kejuruan'
          };
        });
      }

      await saveTeacherMapping({
        ...teacherFormData,
        teacherName: teacherFormData.teacherName.trim(),
        defaultSubject: teacherFormData.defaultSubject.trim(),
        subjects: finalSubjects
      });
      setIsEditTeacherModalOpen(false);
      setSaveSuccessNotice(`Data Guru & Kode Mapel #${teacherFormData.teacherNumber} berhasil disimpan!`);
      setTimeout(() => setSaveSuccessNotice(null), 3000);
    } catch (err) {
      console.error('Error saving teacher mapping:', err);
      alert('Gagal menyimpan mapping: ' + err);
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Teacher Mapping
  const handleDeleteTeacherMapping = async (teacherNumber: number, name: string) => {
    if (!window.confirm(`Hapus Master Guru #${teacherNumber} (${name})?`)) {
      return;
    }
    try {
      setIsSaving(true);
      await deleteTeacherMapping(teacherNumber);
      setSaveSuccessNotice(`Guru #${teacherNumber} berhasil dihapus.`);
      setTimeout(() => setSaveSuccessNotice(null), 3000);
    } catch (err) {
      console.error('Error deleting teacher mapping:', err);
      alert('Gagal menghapus: ' + err);
    } finally {
      setIsSaving(false);
    }
  };

  // Add subject letter variant
  const handleAddSubjectVariant = () => {
    const currentLetters = teacherFormData.subjects.map(s => s.codeLetter.toUpperCase());
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let nextLetter = 'A';
    for (const char of alphabet) {
      if (!currentLetters.includes(char)) {
        nextLetter = char;
        break;
      }
    }

    setTeacherFormData({
      ...teacherFormData,
      subjects: [
        ...teacherFormData.subjects,
        {
          codeLetter: nextLetter,
          fullCode: `${teacherFormData.teacherNumber}${nextLetter}`,
          subjectName: teacherFormData.defaultSubject || '',
          category: 'Kejuruan'
        }
      ]
    });
  };

  // Export to Excel with proper SMK Ekonomika Depok branding
  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();

    ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'].forEach((day) => {
      const periods = piketSchedule[day]?.periods || [];
      const cells = scheduleMatrix[day] || {};
      const piket = piketSchedule[day]?.teachers?.join(', ') || 'Belum ditentukan';

      const headers = ['Jam Ke', 'Waktu', ...orderedClasses.map(c => c.name), 'Guru Piket'];
      const rows: any[][] = [
        [`JADWAL PEMBELAJARAN HARI ${day} - SMK EKONOMIKA DEPOK`],
        [`Tahun Pelajaran 2026/2027 • Guru Piket Bertugas: ${piket}`],
        [],
        headers
      ];

      periods.forEach((p) => {
        if (p.periodNumber <= 0) {
          rows.push([
            p.periodNumber === 0 ? '0' : '-',
            p.timeRange,
            p.activityName || 'Kegiatan Bersama',
            ...Array(orderedClasses.length - 1).fill(''),
            piket
          ]);
        } else {
          const rowData = [
            `Jam ke-${p.periodNumber}`,
            p.timeRange,
            ...orderedClasses.map(c => cells[`${p.periodNumber}_${c.id}`] || '-'),
            piket
          ];
          rows.push(rowData);
        }
      });

      const ws = XLSX.utils.aoa_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, day);
    });

    // Also add Master Codes sheet
    const masterRows: any[][] = [
      ['MASTER KODE GURU & MATA PELAJARAN - SMK EKONOMIKA DEPOK'],
      ['No Urut', 'Nama Guru', 'Mata Pelajaran Utama', 'Kode Huruf', 'Rincian Mapel', 'Warna']
    ];

    teacherMappings.forEach((m) => {
      if (m.subjects && m.subjects.length > 0) {
        m.subjects.forEach((s) => {
          masterRows.push([
            m.teacherNumber,
            m.teacherName,
            m.defaultSubject,
            s.fullCode,
            s.subjectName,
            m.colorPreset || (m.isRed ? 'Merah' : 'Standar')
          ]);
        });
      } else {
        masterRows.push([
          m.teacherNumber,
          m.teacherName,
          m.defaultSubject,
          String(m.teacherNumber),
          m.defaultSubject,
          m.colorPreset || (m.isRed ? 'Merah' : 'Standar')
        ]);
      }
    });

    const wsMaster = XLSX.utils.aoa_to_sheet(masterRows);
    XLSX.utils.book_append_sheet(wb, wsMaster, 'Master_Guru_Mapel');

    XLSX.writeFile(wb, `Jadwal_KBM_SMK_Ekonomika_Depok_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 md:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-50 text-blue-700 rounded-2xl border border-blue-100 shadow-2xs">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
                    Jadwal Pelajaran KBM & Matriks Guru
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold uppercase">
                    SMK EKONOMIKA
                  </span>
                </div>
                <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                  SMK Ekonomika Depok • Jadwal Pembelajaran Terpadu & Pantauan Guru Mengajar Realtime
                </p>
              </div>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Live Period Indicator */}
            {currentActivePeriod && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold shadow-2xs animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>
                  {currentActivePeriod.periodNumber > 0 
                    ? `Jam ke-${currentActivePeriod.periodNumber} (${currentActivePeriod.timeRange}) Aktif`
                    : `${currentActivePeriod.activityName || 'Kegiatan'} (${currentActivePeriod.timeRange})`}
                </span>
              </div>
            )}

            {/* Superadmin Mode Switch */}
            {isSuperadmin && (
              <button
                type="button"
                onClick={() => setIsEditMode(!isEditMode)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs ${
                  isEditMode 
                    ? 'bg-amber-600 text-white hover:bg-amber-700 ring-2 ring-amber-400/50' 
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
                title="Kelola & edit data jadwal KBM langsung"
              >
                <Edit3 className="w-4 h-4" />
                {isEditMode ? 'Mode Edit Aktif' : 'Edit Jadwal (Admin)'}
              </button>
            )}

            {/* Import Excel Jadwal Button */}
            {isSuperadmin && (
              <button
                type="button"
                onClick={() => setIsImportExcelModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 text-xs font-bold transition-all shadow-2xs"
                title="Import & Baca Otomatis File Excel Jadwal KBM (Senin-Sabtu)"
              >
                <Upload className="w-4 h-4 text-blue-600" />
                <span className="hidden sm:inline">Import Excel Jadwal</span>
                <span className="sm:hidden">Import</span>
              </button>
            )}

            {/* Export Excel */}
            <button
              type="button"
              onClick={exportToExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors"
              title="Export Jadwal KBM ke File Excel"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span className="hidden sm:inline">Export Excel</span>
            </button>

            {/* Print Window */}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
              title="Cetak Jadwal"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              <span className="hidden sm:inline">Cetak</span>
            </button>
          </div>
        </div>

        {/* Notifications / Alerts */}
        {saveSuccessNotice && (
          <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-semibold">{saveSuccessNotice}</span>
          </div>
        )}

        {isEditMode && (
          <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                <strong>Mode Superadmin Aktif:</strong> Anda dapat mengedit sel langsung di tabel, atau klik <strong>Import Excel</strong> untuk mengunggah seluruh jadwal otomatis sekaligus tanpa input manual satu per satu.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsImportExcelModalOpen(true)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-[11px] transition-colors flex items-center gap-1.5 shadow-2xs"
                title="Unggah file Excel untuk mengisi semua hari"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Excel Jadwal</span>
              </button>
              <button
                type="button"
                onClick={() => setClearConfirmModal({ open: true, type: 'currentDay', day: selectedDay })}
                className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-800 rounded-lg font-bold text-[11px] border border-red-200 transition-colors"
              >
                Kosongkan Hari Ini
              </button>
              <button
                type="button"
                onClick={() => setClearConfirmModal({ open: true, type: 'allDays' })}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-[11px] transition-colors"
              >
                Kosongkan Semua Hari
              </button>
              <button
                type="button"
                onClick={() => setIsEditMode(false)}
                className="px-3 py-1.5 bg-amber-200/80 hover:bg-amber-300 rounded-lg text-amber-950 font-bold text-[11px]"
              >
                Selesai Edit
              </button>
            </div>
          </div>
        )}
      </div>

      {/* SUB MENU NAVIGATION TABS */}
      <div className="bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1">
          {/* Sub Menu 1: Matriks Lengkap */}
          <button
            type="button"
            onClick={() => setActiveSubMenu('matrix')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeSubMenu === 'matrix' 
                ? 'bg-white text-blue-900 shadow-xs ring-1 ring-slate-200' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Layers className="w-4 h-4 text-blue-600" />
            <span>Matriks Jadwal (Tabel Lengkap)</span>
          </button>

          {/* Sub Menu 2: Jadwal Per Kelas (Sinkron Otomatis) */}
          <button
            type="button"
            onClick={() => setActiveSubMenu('byClass')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeSubMenu === 'byClass' 
                ? 'bg-white text-blue-900 shadow-xs ring-1 ring-slate-200' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <School className="w-4 h-4 text-indigo-600" />
            <span>Jadwal Per Kelas</span>
          </button>

          {/* Sub Menu 3: Jadwal Per Guru */}
          <button
            type="button"
            onClick={() => setActiveSubMenu('byTeacher')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeSubMenu === 'byTeacher' 
                ? 'bg-white text-blue-900 shadow-xs ring-1 ring-slate-200' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Users className="w-4 h-4 text-emerald-600" />
            <span>Jadwal Per Guru</span>
          </button>

          {/* Sub Menu 4: Master Kode Guru & Mapel */}
          <button
            type="button"
            onClick={() => setActiveSubMenu('masterCodes')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeSubMenu === 'masterCodes' 
                ? 'bg-white text-blue-900 shadow-xs ring-1 ring-slate-200' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Settings2 className="w-4 h-4 text-amber-600" />
            <span>Master Kode Guru & Mapel</span>
            {isSuperadmin && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-extrabold uppercase">
                Admin
              </span>
            )}
          </button>
        </div>

        {/* Day Selector (Shown for Matrix & Class views) */}
        {(activeSubMenu === 'matrix' || activeSubMenu === 'byClass') && (
          <div className="flex items-center gap-1 overflow-x-auto p-0.5 max-w-full">
            {['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'].map((day) => {
              const isToday = day === getTodayDayName();
              const isSelected = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200/60'
                  }`}
                >
                  <span>{day}</span>
                  {isToday && (
                    <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold uppercase ${
                      isSelected ? 'bg-blue-800 text-blue-100' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      Hari Ini
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Piket Teachers Header Bar (for Matrix view) */}
      {activeSubMenu === 'matrix' && (
        <div className="bg-slate-900 text-white rounded-2xl p-4 md:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-blue-300 font-bold">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-blue-200 font-bold">
                  Guru Piket Bertugas Hari {selectedDay} (SMK EKONOMIKA DEPOK)
                </div>
                <div className="text-sm md:text-base font-semibold text-white mt-0.5">
                  {dayPiketTeachers.length > 0 ? dayPiketTeachers.join(' • ') : 'Belum ditentukan'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-xs text-blue-200 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 font-medium">
                {currentDayFilledCellsCount > 0 
                  ? `${currentDayFilledCellsCount} Jam Terisi` 
                  : 'Tabel Masih Kosong'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB MENU 1: MATRIX TABLE (Matriks Lengkap) */}
      {activeSubMenu === 'matrix' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50/90 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                Matriks Pembelajaran Hari {selectedDay}
              </span>
              <span className="text-[11px] text-slate-500 hidden md:inline">
                • Klik pada kode kotak untuk melihat rincian guru pengajar
              </span>
            </div>

            {/* Red Text & Custom Color Legend Note */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                <span className="text-[11px] font-medium text-slate-700">Kode Berwarna: Sesuai Master Guru</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                <span className="text-[11px] font-medium text-amber-800">Tanda Seru (!): Guru Berhalangan Hadir</span>
              </span>
            </div>
          </div>

          {/* Empty Table Helper Banner */}
          {currentDayFilledCellsCount === 0 && (
            <div className="p-8 text-center bg-slate-50/50 border-b border-slate-200/60">
              <div className="max-w-md mx-auto space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900">Matriks Hari {selectedDay} Default Kosong</h4>
                <p className="text-xs text-slate-500">
                  Tabel ini default kosong siap diisi sesuai jadwal KBM SMK Ekonomika Depok. Anda dapat menginput kode guru langsung dengan mengaktifkan Mode Edit.
                </p>
                {isSuperadmin && !isEditMode && (
                  <button
                    type="button"
                    onClick={() => setIsEditMode(true)}
                    className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Mulai Isi Jadwal KBM Hari {selectedDay}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="overflow-x-auto max-w-full">
            <table className="w-full text-center border-collapse min-w-[1100px]">
              {/* Header Rows */}
              <thead>
                {/* Level 1: Dynamic Grade Header based on Master Data */}
                <tr className="bg-slate-800 text-white text-xs font-bold divide-x divide-slate-700">
                  <th rowSpan={2} className="py-2.5 px-3 w-16 sticky left-0 z-20 bg-slate-900 shadow-sm">
                    JAM
                  </th>
                  <th rowSpan={2} className="py-2.5 px-3 w-28 sticky left-16 z-20 bg-slate-900 shadow-sm">
                    WAKTU
                  </th>
                  {gradeGroups.map((group) => (
                    <th 
                      key={group.grade} 
                      colSpan={group.classes.length} 
                      className={`py-2 px-2 tracking-wider uppercase text-[11px] font-bold ${group.bgClass} ${group.textClass}`}
                    >
                      {group.gradeLabel} ({group.classes.length} Rombel)
                    </th>
                  ))}
                </tr>

                {/* Level 2: Dynamic Individual Classes Header */}
                <tr className="bg-slate-900 text-white text-xs font-semibold divide-x divide-slate-800 border-b border-slate-700">
                  {orderedClasses.map((cls) => {
                    let badgeColor = 'text-indigo-300';
                    const g = (cls.grade || '').toUpperCase();
                    if (g === 'XI' || g === '11') badgeColor = 'text-blue-300';
                    if (g === 'XII' || g === '12') badgeColor = 'text-emerald-300';

                    return (
                      <th key={cls.id} className="py-2 px-2.5 text-[12px] font-bold min-w-[76px]">
                        <span className={badgeColor} title={`${cls.name} (${cls.department}) • Tingkat ${cls.grade}`}>
                          {cls.name.replace(/^Kelas\s+/i, '')}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              {/* Body Rows */}
              <tbody className="divide-y divide-slate-200 text-xs">
                {dayPeriods.map((period) => {
                  const isCurrent = currentActivePeriod?.periodNumber === period.periodNumber;
                  const isSpecial = period.periodNumber <= 0;

                  // Handle Special Row (Upacara, Dhuha, Istirahat, Sholat)
                  if (isSpecial) {
                    return (
                      <tr 
                        key={`period-${period.periodNumber}-${period.timeRange}`}
                        className={`${
                          isCurrent 
                            ? 'bg-amber-100/90 font-bold text-amber-950 ring-2 ring-amber-400 ring-inset' 
                            : 'bg-slate-100/90 text-slate-700 font-semibold'
                        }`}
                      >
                        <td className="py-2.5 px-2 font-mono font-bold sticky left-0 z-10 bg-inherit border-r border-slate-300">
                          {period.periodNumber === 0 ? '0' : '-'}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] sticky left-16 z-10 bg-inherit border-r border-slate-300 whitespace-nowrap">
                          {period.timeRange}
                        </td>
                        <td 
                          colSpan={orderedClasses.length} 
                          className="py-2.5 px-4 text-center tracking-wide uppercase text-[11px] font-bold text-slate-700"
                        >
                          <div className="flex items-center justify-center gap-2">
                            <span>{period.activityName || 'Istirahat / Kegiatan'}</span>
                            {isCurrent && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] uppercase font-bold animate-pulse">
                                Berlangsung Sekarang
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  // Normal Period Row
                  return (
                    <tr 
                      key={`period-${period.periodNumber}`}
                      className={`hover:bg-blue-50/40 transition-colors divide-x divide-slate-200 ${
                        isCurrent ? 'bg-blue-50/60 font-semibold text-slate-900' : ''
                      }`}
                    >
                      {/* Period Number */}
                      <td className={`py-2 px-2 font-bold font-mono text-center sticky left-0 z-10 ${
                        isCurrent ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-700 border-r border-slate-200'
                      }`}>
                        {period.periodNumber}
                      </td>

                      {/* Time Range */}
                      <td className={`py-2 px-2 font-mono text-[11px] text-center sticky left-16 z-10 whitespace-nowrap ${
                        isCurrent ? 'bg-blue-100 text-blue-950 font-bold' : 'bg-slate-50 text-slate-600 border-r border-slate-200'
                      }`}>
                        {period.timeRange}
                      </td>

                      {/* Each Class Cell */}
                      {orderedClasses.map((cls) => {
                        const cellKey = `${period.periodNumber}_${cls.id}`;
                        const codeVal = currentDayCells[cellKey] || '';
                        const details = resolveCodeDetails(codeVal);
                        const absentToday = isTeacherCodeAbsentToday(codeVal, selectedDay);
                        const colorStyle = details?.colorStyle;

                        return (
                          <td 
                            key={cellKey}
                            onClick={() => handleCellClick(period.periodNumber, cls, codeVal, selectedDay, 'matrix')}
                            style={codeVal && colorStyle?.isCustom ? { backgroundColor: colorStyle.bgColor } : undefined}
                            className={`py-2 px-1 text-center cursor-pointer transition-all relative group select-none ${
                              !codeVal ? 'bg-slate-50/20' : ''
                            } ${isEditMode ? 'hover:bg-amber-100 hover:ring-2 hover:ring-amber-400' : 'hover:opacity-80'}`}
                          >
                            {codeVal ? (
                              <div className="flex flex-col items-center justify-center">
                                <span 
                                  style={colorStyle?.isCustom ? { color: colorStyle.textColor } : undefined}
                                  className="text-[13px] font-extrabold tracking-tight"
                                >
                                  {codeVal}
                                </span>

                                {/* Absent Warning Badge */}
                                {absentToday && (
                                  <span 
                                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold shadow-xs"
                                    title={`Guru Berhalangan Hadir: ${absentToday.teacherName} (${absentToday.reason})`}
                                  >
                                    !
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-300 text-xs">-</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB MENU 2: JADWAL PER KELAS (Sinkron 100% dengan Matriks) */}
      {activeSubMenu === 'byClass' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <School className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Jadwal Pembelajaran Per Kelas (Sinkron Realtime)</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Data otomatis tersinkron dengan matriks utama. Mengubah data di sini otomatis memperbarui matriks dan sebaliknya.
              </p>
            </div>

            {/* Class Select */}
            <div className="w-full sm:w-72">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Pilih Rombongan Belajar:
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                {orderedClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.department})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Class Banner */}
          {(() => {
            const currentSelectedClass = orderedClasses.find(c => c.id === selectedClassId);
            return (
              <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div>
                  <div className="text-xs text-blue-200 font-bold uppercase">Jadwal Pembelajaran Kelas</div>
                  <div className="text-lg font-black text-white">{currentSelectedClass?.name || 'Kelas'} • SMK Ekonomika Depok</div>
                  <div className="text-xs text-blue-100">Jurusan: {currentSelectedClass?.department || '-'} • Tingkat: Kelas {currentSelectedClass?.grade || '-'}</div>
                </div>
                {isSuperadmin && (
                  <div className="text-xs text-blue-200 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
                    {isEditMode ? 'Mode Edit Aktif: Klik baris jam untuk edit' : 'Aktifkan "Edit Jadwal" untuk mengisi'}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Weekly Schedule Grid (Senin to Sabtu) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'].map((day) => {
              const dayConfig = piketSchedule?.[day] || PIKET_SCHEDULE[day];
              const dayPeriodsList = dayConfig?.periods || [];
              const dayCells = scheduleMatrix?.[day] || INITIAL_SCHEDULE_MATRIX[day] || {};
              const isToday = day === getTodayDayName();

              return (
                <div 
                  key={day} 
                  className={`p-4 rounded-xl border transition-all ${
                    isToday 
                      ? 'border-blue-300 bg-blue-50/20 shadow-xs ring-1 ring-blue-300' 
                      : 'border-slate-200 bg-white shadow-2xs'
                  } space-y-3`}
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-xs text-slate-900">{day}</span>
                      {isToday && (
                        <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase">
                          Hari Ini
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 truncate max-w-[130px]" title={dayConfig?.teachers?.join(', ')}>
                      Piket: {dayConfig?.teachers?.[0]?.split(',')[0] || '-'}
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-[450px] overflow-y-auto pr-1">
                    {dayPeriodsList.map((p) => {
                      if (p.periodNumber <= 0) {
                        return (
                          <div key={p.timeRange} className="p-2 rounded-lg bg-slate-100 text-slate-600 text-[11px] text-center font-semibold">
                            {p.activityName || 'Kegiatan Bersama / Istirahat'} ({p.timeRange})
                          </div>
                        );
                      }

                      const code = dayCells[`${p.periodNumber}_${selectedClassId}`] || '';
                      const details = resolveCodeDetails(code);
                      const absentToday = isTeacherCodeAbsentToday(code, day);
                      const colorStyle = details?.colorStyle;
                      const selectedClassModel = orderedClasses.find(c => c.id === selectedClassId) || { id: selectedClassId, name: 'Kelas', grade: 'X', department: 'Umum' };

                      return (
                        <div 
                          key={p.periodNumber}
                          onClick={() => handleCellClick(p.periodNumber, selectedClassModel, code, day, 'byClass')}
                          style={code && colorStyle?.isCustom ? { backgroundColor: colorStyle.bgColor, borderColor: colorStyle.borderColor } : undefined}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                            !code ? 'bg-slate-50/50 border-slate-200/60' : 'bg-white border-slate-200'
                          } ${isEditMode ? 'hover:ring-2 hover:ring-amber-400 hover:bg-amber-50' : 'hover:shadow-2xs'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5 flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-xs text-slate-900">Jam ke-{p.periodNumber}</span>
                                <span className="text-[10px] text-slate-500">({p.timeRange})</span>
                              </div>
                              
                              {code ? (
                                <>
                                  <div 
                                    style={colorStyle?.isCustom ? { color: colorStyle.textColor } : undefined}
                                    className="text-xs font-bold truncate mt-0.5"
                                  >
                                    {details?.subjectName || 'Mata Pelajaran'}
                                  </div>
                                  <div className="text-[11px] text-slate-600 font-medium truncate">
                                    {details?.teacherName || details?.displayName || '-'}
                                  </div>
                                </>
                              ) : (
                                <div className="text-[11px] text-slate-400 italic">
                                  {isEditMode ? 'Klik untuk mengisi jadwal...' : 'Belum diisi (Kosong)'}
                                </div>
                              )}
                            </div>

                            <div className="shrink-0 flex flex-col items-end gap-1">
                              <span 
                                style={code && colorStyle?.isCustom ? { color: colorStyle.textColor, borderColor: colorStyle.borderColor } : undefined}
                                className={`px-2 py-0.5 rounded-md text-xs font-black uppercase border ${
                                  !code ? 'bg-slate-100 text-slate-400 border-slate-200' : 'bg-white text-slate-800 border-slate-200'
                                }`}
                              >
                                {code || '-'}
                              </span>

                              {absentToday && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-500 text-white text-[9px] font-bold">
                                  Absen
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB MENU 3: JADWAL PER GURU */}
      {activeSubMenu === 'byTeacher' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">Jadwal Mengajar Per Guru</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Lihat jam dan kelas tempat setiap guru mengajar dalam sepekan di SMK Ekonomika Depok
              </p>
            </div>

            {/* Teacher Select */}
            <div className="w-full sm:w-80">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Pilih Guru Pengajar:
              </label>
              <select
                value={selectedTeacherNumber}
                onChange={(e) => setSelectedTeacherNumber(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                {teacherMappings.map((m) => (
                  <option key={m.teacherNumber} value={m.teacherNumber}>
                    #{m.teacherNumber} • {m.teacherName} ({m.defaultSubject})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Teacher Profile Card */}
          {(() => {
            const currentMapping = teacherMappings.find(m => m.teacherNumber === selectedTeacherNumber) || teacherMappings[0];
            if (!currentMapping) return null;
            const colorStyle = resolveTeacherColorStyle(currentMapping);

            // Compute total teaching periods in a week
            let totalPeriodsWeek = 0;
            const weekDays = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
            const teachingPerDay: Record<string, Array<{ period: number; classId: string; className: string; code: string; subject: string }>> = {};

            weekDays.forEach((day) => {
              teachingPerDay[day] = [];
              const cells = scheduleMatrix?.[day] || {};
              Object.entries(cells).forEach(([key, code]) => {
                if (!code) return;
                const details = resolveCodeDetails(code);
                if (details?.teacherNumber === currentMapping.teacherNumber || details?.teacherNumbers?.includes(currentMapping.teacherNumber)) {
                  const [periodStr, classId] = key.split('_');
                  const periodNum = parseInt(periodStr, 10);
                  const cls = orderedClasses.find(c => c.id === classId);
                  totalPeriodsWeek++;
                  teachingPerDay[day].push({
                    period: periodNum,
                    classId,
                    className: cls?.name || classId,
                    code,
                    subject: details.subjectName
                  });
                }
              });
              teachingPerDay[day].sort((a, b) => a.period - b.period);
            });

            return (
              <div className="space-y-6">
                <div 
                  style={{ backgroundColor: colorStyle.bgColor, borderColor: colorStyle.borderColor }}
                  className="p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-3.5">
                    <div 
                      style={{ backgroundColor: colorStyle.textColor }}
                      className="w-12 h-12 rounded-2xl text-white font-black text-lg flex items-center justify-center shadow-xs"
                    >
                      {currentMapping.teacherNumber}
                    </div>
                    <div>
                      <h4 className="text-base font-black text-slate-900">{currentMapping.teacherName}</h4>
                      <p className="text-xs font-semibold text-slate-600">{currentMapping.defaultSubject}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold">
                          Nomor Urut #{currentMapping.teacherNumber}
                        </span>
                        {currentMapping.subjects && currentMapping.subjects.length > 0 && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold">
                            {currentMapping.subjects.length} Variasi Kode Huruf
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white rounded-xl border border-slate-200/80 text-center min-w-[120px]">
                      <div className="text-[10px] font-bold text-slate-500 uppercase">Beban Mengajar</div>
                      <div className="text-lg font-black text-blue-900">{totalPeriodsWeek} Jam / Minggu</div>
                    </div>
                  </div>
                </div>

                {/* Day by day teaching schedule */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {weekDays.map((day) => {
                    const classesThisDay = teachingPerDay[day] || [];
                    const isToday = day === getTodayDayName();

                    return (
                      <div 
                        key={day} 
                        className={`p-4 rounded-xl border transition-all ${
                          isToday 
                            ? 'border-blue-300 bg-blue-50/20 shadow-xs ring-1 ring-blue-200' 
                            : 'border-slate-200 bg-white shadow-2xs'
                        } space-y-2.5`}
                      >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-xs text-slate-900">{day}</span>
                            {isToday && (
                              <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase">
                                Hari Ini
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-bold text-slate-500">
                            {classesThisDay.length} Jam Mengajar
                          </span>
                        </div>

                        {classesThisDay.length === 0 ? (
                          <div className="py-8 text-center text-slate-400 text-xs italic">
                            Tidak ada jadwal mengajar di hari {day}.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {classesThisDay.map((item, idx) => (
                              <div 
                                key={idx}
                                className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs"
                              >
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-slate-900">Jam ke-{item.period}</span>
                                    <span className="px-1.5 py-0.2 rounded bg-blue-100 text-blue-900 font-bold text-[10px]">
                                      {item.className}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-600 line-clamp-1">
                                    {item.subject}
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-white border border-slate-200 text-slate-800">
                                  {item.code}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* SUB MENU 4: MASTER KODE GURU, KODE MAPEL & WARNA */}
      {activeSubMenu === 'masterCodes' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">Master Kode Guru, Kode Mapel & Warna Jadwal</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Kelola nomor urut guru (1-36+), variasi kode huruf (A, B, C, D), nama mapel, dan kustomisasi kode warna jadwal SMK Ekonomika Depok
              </p>
            </div>

            {/* Top Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {isSuperadmin && (
                <button
                  type="button"
                  onClick={handleOpenNewTeacher}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Guru / Kode Baru</span>
                </button>
              )}
            </div>
          </div>

          {/* Search Filter & Color Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nomor kode (misal: 20), nama guru, atau mapel..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="text-xs text-slate-500">
              Menampilkan {teacherMappings.filter(m => {
                if (!searchTerm) return true;
                const q = searchTerm.toLowerCase();
                return (
                  String(m.teacherNumber).includes(q) ||
                  m.teacherName.toLowerCase().includes(q) ||
                  m.defaultSubject.toLowerCase().includes(q) ||
                  m.subjects?.some(s => s.fullCode.toLowerCase().includes(q) || s.subjectName.toLowerCase().includes(q))
                );
              }).length} dari {teacherMappings.length} Guru Terdaftar
            </div>
          </div>

          {/* Teacher Mappings List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teacherMappings
              .filter(m => {
                if (!searchTerm) return true;
                const q = searchTerm.toLowerCase();
                return (
                  String(m.teacherNumber).includes(q) ||
                  m.teacherName.toLowerCase().includes(q) ||
                  m.defaultSubject.toLowerCase().includes(q) ||
                  m.subjects?.some(s => s.fullCode.toLowerCase().includes(q) || s.subjectName.toLowerCase().includes(q))
                );
              })
              .map((m) => {
                const colorStyle = resolveTeacherColorStyle(m);

                return (
                  <div 
                    key={m.teacherNumber}
                    style={{ borderColor: colorStyle.borderColor }}
                    className="p-4 rounded-xl border bg-white hover:shadow-xs transition-all space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span 
                            style={{ backgroundColor: colorStyle.bgColor, color: colorStyle.textColor, borderColor: colorStyle.borderColor }}
                            className="w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-black shadow-2xs"
                          >
                            {m.teacherNumber}
                          </span>
                          <div>
                            <div className="text-xs font-extrabold text-slate-900 line-clamp-1">{m.teacherName}</div>
                            <div className="text-[11px] text-slate-500 line-clamp-1">{m.defaultSubject}</div>
                          </div>
                        </div>

                        {/* Edit & Delete Controls for Superadmin */}
                        {isSuperadmin && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditTeacher(m)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Edit Data Guru & Warna"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTeacherMapping(m.teacherNumber, m.teacherName)}
                              className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              title="Hapus Guru"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Detail Mapel Letters if Any */}
                      {m.subjects && m.subjects.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 space-y-1.5">
                          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                            Rincian Kode Huruf & Mapel:
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {m.subjects.map((sub, sIdx) => (
                              <span 
                                key={sIdx}
                                style={{ backgroundColor: colorStyle.bgColor, borderColor: colorStyle.borderColor }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px]"
                                title={`${sub.fullCode}: ${sub.subjectName} (${sub.category || 'Kejuruan'})`}
                              >
                                <strong style={{ color: colorStyle.textColor }} className="font-mono font-bold">
                                  {sub.fullCode}:
                                </strong>
                                <span className="truncate max-w-[150px] text-slate-800 font-medium">
                                  {sub.subjectName}
                                </span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Warna Jadwal:</span>
                      <span 
                        style={{ color: colorStyle.textColor }}
                        className="font-bold flex items-center gap-1"
                      >
                        <span 
                          style={{ backgroundColor: colorStyle.textColor }}
                          className="w-2.5 h-2.5 rounded-full inline-block"
                        ></span>
                        {COLOR_PRESETS.find(p => p.id === m.colorPreset)?.name || 'Kustom'}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* INSPECT CELL MODAL (Detail Guru & Mapel) */}
      {inspectCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">Detail Jadwal Pembelajaran</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {inspectCell.className} • Hari {inspectCell.day}
                </h3>
                <p className="text-xs text-slate-500">
                  Jam ke-{inspectCell.period} ({inspectCell.timeRange}) • SMK Ekonomika Depok
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectCell(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const details = resolveCodeDetails(inspectCell.code);
              const absentToday = isTeacherCodeAbsentToday(inspectCell.code, inspectCell.day);
              const colorStyle = details?.colorStyle;

              if (!inspectCell.code || !details) {
                return (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    Tidak ada jadwal guru di jam ini (Kosong).
                  </div>
                );
              }

              return (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  {/* Absent Notice If Today */}
                  {absentToday && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-amber-800">
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        <span>Guru Berhalangan Hadir Hari Ini</span>
                      </div>
                      <p className="text-[11px] text-amber-950">
                        <strong>Keterangan:</strong> {absentToday.reason} {absentToday.taskGiven ? `• Tugas: ${absentToday.taskGiven}` : '• Belum ada tugas'}
                      </p>
                    </div>
                  )}

                  {/* Code Badge */}
                  <div 
                    style={colorStyle?.isCustom ? { backgroundColor: colorStyle.bgColor, borderColor: colorStyle.borderColor } : undefined}
                    className="flex items-center justify-between p-3 rounded-xl border"
                  >
                    <span className="text-xs text-slate-600 font-medium">Kode di Jadwal:</span>
                    <span 
                      style={colorStyle?.isCustom ? { color: colorStyle.textColor } : undefined}
                      className="px-3 py-1 rounded-lg text-base font-black bg-white shadow-2xs border border-slate-200"
                    >
                      {inspectCell.code}
                    </span>
                  </div>

                  {/* Teacher Name */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-[11px] text-slate-500 uppercase font-semibold">Guru Pengajar</div>
                    <div className="text-sm font-bold text-slate-900">{details.teacherName || details.displayName}</div>
                    {details.teacherNumber && (
                      <div className="text-xs text-blue-600 font-semibold">Nomor Urut Guru #{details.teacherNumber}</div>
                    )}
                  </div>

                  {/* Subject Name */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-[11px] text-slate-500 uppercase font-semibold">Mata Pelajaran</div>
                    <div className="text-sm font-semibold text-slate-800">{details.subjectName}</div>
                    <div className="text-xs text-slate-500">Kategori: {details.category || 'Kejuruan / Umum'}</div>
                  </div>
                </div>
              );
            })()}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setInspectCell(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT CELL MODAL (Superadmin Only - Synchronized for Matrix & Class Views) */}
      {editingCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wide">Edit Jadwal (Superadmin)</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {orderedClasses.find(c => c.id === editingCell.classId)?.name} • Jam ke-{editingCell.period}
                </h3>
                <p className="text-xs text-slate-500">Hari {editingCell.day || selectedDay} • SMK Ekonomika Depok</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 pt-2">
              {/* Input Value */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kode Guru / Mapel (Contoh: 20A, 36B, 13, 27/29A):
                </label>
                <input
                  type="text"
                  value={editingCell.value}
                  onChange={(e) => setEditingCell({ ...editingCell, value: e.target.value })}
                  placeholder="Ketik kode guru / mapel..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold uppercase focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              {/* Resolved Preview */}
              {editingCell.value && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="text-slate-500 font-medium">Pratinjau Hasil Sinkronisasi:</div>
                  {(() => {
                    const d = resolveCodeDetails(editingCell.value);
                    if (!d) return <div className="text-slate-400 italic">Kode kosong</div>;
                    return (
                      <div>
                        <div className="font-bold text-slate-900">{d.teacherName || d.displayName}</div>
                        <div className="text-blue-700 font-semibold">{d.subjectName}</div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Quick Select Buttons from Teachers */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                  Pilih Cepat dari Master Guru:
                </label>
                <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto p-1 border border-slate-200 rounded-xl bg-slate-50">
                  {teacherMappings.map((m) => (
                    <button
                      key={m.teacherNumber}
                      type="button"
                      onClick={() => setEditingCell({ ...editingCell, value: String(m.teacherNumber) })}
                      className="p-1.5 bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50 rounded-lg text-left text-[11px] transition-colors"
                    >
                      <div className="font-extrabold text-slate-900">#{m.teacherNumber}</div>
                      <div className="text-[10px] text-slate-500 truncate">{m.teacherName.split(',')[0]}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Batch Duplicate Options */}
              {editingCell.value && (
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl space-y-1.5">
                  <div className="text-[11px] font-bold text-blue-900">
                    Opsi Cepat: Terapkan Berurutan (Blok Jam KBM)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleDuplicateToNextPeriods(editingCell.classId, editingCell.period, editingCell.value, 2)}
                      className="px-2.5 py-1 bg-white border border-blue-200 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold"
                    >
                      Isi 2 Jam Berturut-turut
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateToNextPeriods(editingCell.classId, editingCell.period, editingCell.value, 3)}
                      className="px-2.5 py-1 bg-white border border-blue-200 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold"
                    >
                      Isi 3 Jam Berturut-turut
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateToNextPeriods(editingCell.classId, editingCell.period, editingCell.value, 4)}
                      className="px-2.5 py-1 bg-white border border-blue-200 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold"
                    >
                      Isi 4 Jam Berturut-turut
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Buttons */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleSaveCell('')}
                className="px-3.5 py-2 text-red-600 hover:bg-red-50 rounded-xl text-xs font-semibold transition-colors"
              >
                Hapus (Kosongkan)
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCell(null)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSaveCell(editingCell.value)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs disabled:opacity-50"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan & Sinkronkan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MASTER TEACHER & COLOR CODE MODAL */}
      {isEditTeacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <Palette className="w-5 h-5 text-blue-400" />
                <div>
                  <h3 className="text-base font-bold">
                    {isNewTeacherMode ? 'Tambah Guru & Kode Mapel Baru' : `Edit Guru #${teacherFormData.teacherNumber} & Kode Warna`}
                  </h3>
                  <p className="text-xs text-slate-400">SMK Ekonomika Depok • Konfigurasi Kode & Palet Warna</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditTeacherModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
              {/* Teacher Number & Name */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor Urut Guru:</label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={teacherFormData.teacherNumber}
                    onChange={(e) => setTeacherFormData({ ...teacherFormData, teacherNumber: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Nama Lengkap & Gelar:</label>
                  <input
                    type="text"
                    value={teacherFormData.teacherName}
                    onChange={(e) => setTeacherFormData({ ...teacherFormData, teacherName: e.target.value })}
                    placeholder="Contoh: Budi Santoso, S.Pd"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Default Subject */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Mata Pelajaran Utama / Default:</label>
                <input
                  type="text"
                  value={teacherFormData.defaultSubject}
                  onChange={(e) => setTeacherFormData({ ...teacherFormData, defaultSubject: e.target.value })}
                  placeholder="Contoh: Dasar-dasar Akuntansi / Bahasa Inggris"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              {/* Color Code Customizer */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-blue-600" />
                    <span>Pilihan Kode Warna Jadwal</span>
                  </div>
                  <span className="text-[11px] text-slate-500">Pilih palet untuk membedakan warna kotak jadwal</span>
                </div>

                {/* Color Preset Palette Selection */}
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {COLOR_PRESETS.map((preset) => {
                    const isSelected = teacherFormData.colorPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setTeacherFormData({
                          ...teacherFormData,
                          colorPreset: preset.id,
                          textColor: preset.textColor,
                          bgColor: preset.bgColor
                        })}
                        style={{ backgroundColor: preset.bgColor, borderColor: preset.borderColor }}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                          isSelected ? 'ring-2 ring-blue-500 font-bold' : 'hover:opacity-90'
                        }`}
                      >
                        <span style={{ color: preset.textColor }} className="font-bold text-[11px]">
                          {preset.name}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5" style={{ color: preset.textColor }} />}
                      </button>
                    );
                  })}
                </div>

                {/* Live Preview Box */}
                <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                  <span className="text-slate-600 font-medium text-xs">Pratinjau Tampilan di Jadwal:</span>
                  <span 
                    style={{ backgroundColor: teacherFormData.bgColor, color: teacherFormData.textColor }}
                    className="px-3 py-1 rounded-lg font-black text-sm border shadow-2xs"
                  >
                    {teacherFormData.subjects.length > 0 && teacherFormData.subjects[0]?.codeLetter
                      ? `${teacherFormData.teacherNumber}${teacherFormData.subjects[0].codeLetter}`
                      : teacherFormData.teacherNumber}
                  </span>
                </div>
              </div>

              {/* Subject Letter Variants (A, B, C, D) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="font-bold text-slate-900">Rincian Kode Huruf (Mapel Tambahan)</span>
                    <p className="text-[11px] text-slate-500">Jika guru hanya mengajar 1 mapel, gunakan kode standar (<strong>{teacherFormData.teacherNumber}</strong>) tanpa huruf suffix.</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {teacherFormData.subjects.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setTeacherFormData({ ...teacherFormData, subjects: [] })}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                        title="Gunakan 1 mapel standar tanpa suffix"
                      >
                        1 Mapel Standar Saja
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleAddSubjectVariant}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Huruf</span>
                    </button>
                  </div>
                </div>

                {teacherFormData.subjects.length === 0 || (teacherFormData.subjects.length === 1 && !teacherFormData.subjects[0].codeLetter) ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                    <span>Guru ini menggunakan <strong>Kode Standar ({teacherFormData.teacherNumber})</strong> tanpa suffix huruf untuk mapel <em>{teacherFormData.defaultSubject || 'Utama'}</em>.</span>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {teacherFormData.subjects.map((sub, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2">
                        <div className="w-16">
                          <label className="text-[9px] text-slate-400 font-bold block">Suffix</label>
                          <input
                            type="text"
                            value={sub.codeLetter}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase().trim();
                              const updated = [...teacherFormData.subjects];
                              updated[idx].codeLetter = val;
                              updated[idx].fullCode = val ? `${teacherFormData.teacherNumber}${val}` : `${teacherFormData.teacherNumber}`;
                              setTeacherFormData({ ...teacherFormData, subjects: updated });
                            }}
                            className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg font-black text-center text-xs uppercase"
                            placeholder="Tanpa"
                          />
                        </div>
                        <div className="w-20">
                          <label className="text-[9px] text-slate-400 font-bold block">Kode</label>
                          <span className="block p-1 bg-purple-50 border border-purple-200 rounded text-xs font-mono font-extrabold text-purple-900 text-center truncate">
                            {sub.codeLetter ? `${teacherFormData.teacherNumber}${sub.codeLetter}` : `${teacherFormData.teacherNumber}`}
                          </span>
                        </div>
                        <div className="flex-1">
                          <label className="text-[9px] text-slate-400 font-bold block">Nama Mapel</label>
                          <input
                            type="text"
                            value={sub.subjectName}
                            onChange={(e) => {
                              const updated = [...teacherFormData.subjects];
                              updated[idx].subjectName = e.target.value;
                              setTeacherFormData({ ...teacherFormData, subjects: updated });
                            }}
                            placeholder="Nama mata pelajaran..."
                            className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                          />
                        </div>
                        <div className="w-32">
                          <label className="text-[9px] text-slate-400 font-bold block">Kategori</label>
                          <select
                            value={sub.category || 'Kejuruan'}
                            onChange={(e) => {
                              const updated = [...teacherFormData.subjects];
                              updated[idx].category = e.target.value as any;
                              setTeacherFormData({ ...teacherFormData, subjects: updated });
                            }}
                            className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700"
                          >
                            <option value="Kejuruan">Kejuruan</option>
                            <option value="Umum">Umum</option>
                            <option value="Muatan Lokal">Muatan Lokal</option>
                            <option value="Pilihan">Pilihan</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = teacherFormData.subjects.filter((_, i) => i !== idx);
                            setTeacherFormData({ ...teacherFormData, subjects: updated });
                          }}
                          className="mt-3.5 p-1 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                          title="Hapus baris suffix"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setIsEditTeacherModalOpen(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveTeacherMapping}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs disabled:opacity-50"
              >
                {isSaving ? 'Menyimpan...' : 'Simpan Master Guru'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLEAR MATRIX CONFIRMATION MODAL */}
      {clearConfirmModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-2.5 bg-red-100 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {clearConfirmModal.type === 'currentDay' 
                  ? `Kosongkan Matriks Hari ${clearConfirmModal.day || selectedDay}?` 
                  : 'Kosongkan Seluruh Matriks Jadwal KBM?'}
              </h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {clearConfirmModal.type === 'currentDay'
                ? `Tindakan ini akan mengosongkan seluruh jam pelajaran untuk hari ${clearConfirmModal.day || selectedDay} di SMK Ekonomika Depok. Tabel akan bersih kembali dan siap diinput ulang.`
                : 'Tindakan ini akan mengosongkan seluruh hari (Senin - Sabtu) untuk seluruh rombongan belajar. Data di Firestore akan direset ke matriks kosong.'}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setClearConfirmModal({ open: false, type: 'currentDay' })}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleExecuteClearMatrix}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs disabled:opacity-50"
              >
                {isSaving ? 'Mengosongkan...' : 'Ya, Kosongkan Tabel'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* EXCEL IMPORT AUTOMATION MODAL */}
      <ScheduleExcelImportModal
        isOpen={isImportExcelModalOpen}
        onClose={() => setIsImportExcelModalOpen(false)}
        classes={orderedClasses}
        teacherMappings={teacherMappings}
        currentScheduleMatrix={scheduleMatrix}
        onSuccess={(msg) => {
          setSaveSuccessNotice(msg);
          setTimeout(() => setSaveSuccessNotice(null), 7000);
        }}
      />
    </div>
  );
};
