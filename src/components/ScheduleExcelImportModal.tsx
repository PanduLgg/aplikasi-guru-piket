import React, { useState, useMemo, useRef } from 'react';
import { 
  Upload, FileSpreadsheet, Download, CheckCircle2, AlertTriangle, 
  X, ChevronRight, Layers, School, Users, RefreshCw, FileText, 
  Check, Eye, ArrowRight, Sparkles, Info, HelpCircle, ShieldAlert
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { ClassModel, TeacherMapping, Teacher } from '../types';
import { saveMultipleDaysSchedule, saveAllTeacherMappings, getGradeRank } from '../lib/firebase';
import { PIKET_SCHEDULE } from '../data/initialData';

interface ScheduleExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  classes: ClassModel[];
  teacherMappings: TeacherMapping[];
  currentScheduleMatrix: Record<string, Record<string, string>>;
  onSuccess: (message: string) => void;
}

interface DayParseResult {
  dayName: string;
  totalCells: number;
  cells: Record<string, string>; // key: `${period}_${classId}` => teacherCode
  matchedClasses: { colIndex: number; headerName: string; classObj: ClassModel }[];
  unmatchedHeaders: { colIndex: number; headerName: string }[];
  periodsFound: number[];
  unknownTeacherCodes: string[];
}

interface ParsedTeacherMapping {
  teacherNumber: number;
  teacherName: string;
  defaultSubject: string;
  subjects: { codeLetter: string; fullCode: string; subjectName: string; category?: string }[];
  colorPreset?: string;
}

export const ScheduleExcelImportModal: React.FC<ScheduleExcelImportModalProps> = ({
  isOpen,
  onClose,
  classes,
  teacherMappings,
  currentScheduleMatrix,
  onSuccess
}) => {
  const [step, setStep] = useState<'upload' | 'preview' | 'saving'>('upload');
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [parsedDays, setParsedDays] = useState<Record<string, DayParseResult>>({});
  const [selectedDaysToImport, setSelectedDaysToImport] = useState<Record<string, boolean>>({
    'SENIN': true,
    'SELASA': true,
    'RABU': true,
    'KAMIS': true,
    'JUMAT': true,
    'SABTU': true
  });
  const [importMode, setImportMode] = useState<'overwrite' | 'merge'>('overwrite');
  const [parsedMasterCodes, setParsedMasterCodes] = useState<ParsedTeacherMapping[]>([]);
  const [importMasterCodesToo, setImportMasterCodesToo] = useState<boolean>(true);
  const [previewDayTab, setPreviewDayTab] = useState<string>('SENIN');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Known teacher codes lookup set (e.g., '1', '1A', '1B', '2', '2A', '15', 'PKL', 'LIBUR', '-')
  const validTeacherCodesSet = useMemo(() => {
    const set = new Set<string>();
    // Add standard codes
    set.add('-');
    set.add('PKL');
    set.add('LIBUR');
    set.add('UPACARA');
    set.add('ISTIRAHAT');
    set.add('DHUHA');
    set.add('JUMATAN');

    teacherMappings.forEach((m) => {
      set.add(String(m.teacherNumber));
      if (m.subjects && m.subjects.length > 0) {
        m.subjects.forEach((s) => {
          if (s.fullCode) set.add(s.fullCode.toUpperCase().trim());
          if (s.codeLetter) set.add(`${m.teacherNumber}${s.codeLetter}`.toUpperCase().trim());
        });
      }
    });
    return set;
  }, [teacherMappings]);

  // Normalize string for fuzzy matching
  const normalizeKey = (str: string): string => {
    return (str || '')
      .toLowerCase()
      .replace(/^kelas\s+/i, '')
      .replace(/\s+/g, '')
      .replace(/[^a-z0-9]/g, '');
  };

  // Find class by loose header name
  const findMatchingClass = (header: string): ClassModel | undefined => {
    if (!header || typeof header !== 'string') return undefined;
    const clean = header.trim();
    if (!clean) return undefined;

    // 1. Exact match by name
    const exact = classes.find(c => c.name.toLowerCase() === clean.toLowerCase() || c.name.toLowerCase() === `kelas ${clean.toLowerCase()}`);
    if (exact) return exact;

    // 2. Match by ID
    const byId = classes.find(c => c.id.toLowerCase() === clean.toLowerCase());
    if (byId) return byId;

    // 3. Match normalized
    const norm = normalizeKey(clean);
    const byNorm = classes.find(c => normalizeKey(c.name) === norm || normalizeKey(c.id) === norm);
    if (byNorm) return byNorm;

    // 4. Roman to Arabic or Arabic to Roman variants (e.g. 10 AKL 1 <-> X AKL 1)
    let altNorm = norm;
    if (norm.startsWith('10')) altNorm = 'x' + norm.substring(2);
    else if (norm.startsWith('11')) altNorm = 'xi' + norm.substring(2);
    else if (norm.startsWith('12')) altNorm = 'xii' + norm.substring(2);
    else if (norm.startsWith('x') && !norm.startsWith('xi') && !norm.startsWith('xii')) altNorm = '10' + norm.substring(1);
    else if (norm.startsWith('xi') && !norm.startsWith('xii')) altNorm = '11' + norm.substring(2);
    else if (norm.startsWith('xii')) altNorm = '12' + norm.substring(3);

    return classes.find(c => normalizeKey(c.name) === altNorm || normalizeKey(c.id) === altNorm);
  };

  // Extract period number from raw text or cell
  const extractPeriodNumber = (val: any): number | null => {
    if (val === null || val === undefined) return null;
    const str = String(val).trim();
    if (!str) return null;

    // Direct number
    const num = parseInt(str, 10);
    if (!isNaN(num) && num >= 0 && num <= 15) return num;

    // 'Jam ke-1', 'Jam 1', 'Ke 1', '1.'
    const match = str.match(/(?:jam\s*(?:ke-?|ke)?\s*|ke\s*)(\d+)/i) || str.match(/^(\d+)[.\s]/);
    if (match && match[1]) {
      const parsed = parseInt(match[1], 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 15) return parsed;
    }

    return null;
  };

  // Parse Master Codes sheet if present in Excel
  const parseMasterCodesSheet = (ws: XLSX.WorkSheet): ParsedTeacherMapping[] => {
    try {
      const rawRows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (rawRows.length < 2) return [];

      let headerRowIndex = -1;
      let colNo = -1;
      let colName = -1;
      let colSubject = -1;
      let colCode = -1;
      let colDetail = -1;
      let colColor = -1;

      for (let r = 0; r < Math.min(rawRows.length, 10); r++) {
        const row = rawRows[r] || [];
        for (let c = 0; c < row.length; c++) {
          const val = String(row[c] || '').toLowerCase().trim();
          if (val.includes('no') || val.includes('urut') || val.includes('nomor')) colNo = c;
          if (val.includes('nama') || val.includes('guru')) colName = c;
          if (val.includes('mapel') || val.includes('pelajaran')) {
            if (val.includes('rincian') || val.includes('detail')) colDetail = c;
            else colSubject = c;
          }
          if (val.includes('kode') || val.includes('huruf')) colCode = c;
          if (val.includes('warna') || val.includes('color')) colColor = c;
        }
        if (colNo !== -1 && (colName !== -1 || colSubject !== -1)) {
          headerRowIndex = r;
          break;
        }
      }

      if (headerRowIndex === -1) return [];

      const mapByTeacherNo = new Map<number, ParsedTeacherMapping>();

      for (let r = headerRowIndex + 1; r < rawRows.length; r++) {
        const row = rawRows[r] || [];
        const noVal = parseInt(String(row[colNo] || ''), 10);
        if (isNaN(noVal) || noVal <= 0) continue;

        const nameVal = String(row[colName] || '').trim();
        const subVal = String(row[colSubject] || '').trim();
        const codeVal = String(row[colCode] || '').trim().toUpperCase();
        const detailVal = String(row[colDetail] || '').trim();
        const colorVal = colColor !== -1 ? String(row[colColor] || '').trim().toLowerCase() : undefined;

        if (!mapByTeacherNo.has(noVal)) {
          mapByTeacherNo.set(noVal, {
            teacherNumber: noVal,
            teacherName: nameVal || `Guru No ${noVal}`,
            defaultSubject: subVal || 'Mata Pelajaran',
            subjects: [],
            colorPreset: colorVal || 'blue'
          });
        }

        const currentTeacher = mapByTeacherNo.get(noVal)!;
        if (nameVal && !currentTeacher.teacherName) currentTeacher.teacherName = nameVal;
        if (subVal && !currentTeacher.defaultSubject) currentTeacher.defaultSubject = subVal;

        // If code letter exists
        if (codeVal) {
          const letter = codeVal.replace(String(noVal), '').trim();
          currentTeacher.subjects.push({
            codeLetter: letter,
            fullCode: codeVal,
            subjectName: detailVal || subVal || currentTeacher.defaultSubject,
            category: 'Kejuruan'
          });
        }
      }

      return Array.from(mapByTeacherNo.values()).sort((a, b) => a.teacherNumber - b.teacherNumber);
    } catch (err) {
      console.warn('Could not parse Master Codes sheet:', err);
      return [];
    }
  };

  // Main file processor
  const processExcelFile = (file: File) => {
    setErrorMessage(null);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buffer = e.target?.result as ArrayBuffer;
        const wb = XLSX.read(buffer, { type: 'array', cellDates: true });

        const daysResult: Record<string, DayParseResult> = {};
        let masterCodesResult: ParsedTeacherMapping[] = [];

        const dayNames = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];

        // 1. Scan for Master Codes Sheet
        for (const sheetName of wb.SheetNames) {
          const normSheet = sheetName.toUpperCase().trim();
          if (normSheet.includes('MASTER') || normSheet.includes('KODE_GURU') || normSheet.includes('MAPEL')) {
            const ws = wb.Sheets[sheetName];
            masterCodesResult = parseMasterCodesSheet(ws);
            break;
          }
        }
        setParsedMasterCodes(masterCodesResult);

        // 2. Scan each sheet for day schedule
        wb.SheetNames.forEach((sheetName) => {
          const upperSheet = sheetName.toUpperCase().trim();
          let targetDay: string | null = null;

          for (const d of dayNames) {
            if (upperSheet === d || upperSheet.includes(d)) {
              targetDay = d;
              break;
            }
          }

          // If workbook has only 1 sheet and it's named 'Sheet1' or 'Jadwal', we can default to 'SENIN' or parse as combined
          if (!targetDay && wb.SheetNames.length === 1) {
            targetDay = 'SENIN';
          }

          if (!targetDay) return;

          const ws = wb.Sheets[sheetName];
          const rawRows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
          if (rawRows.length < 2) return;

          // Find header row containing class names or JAM / WAKTU
          let headerRowIndex = -1;
          let jamColIndex = 0;
          let waktuColIndex = 1;

          for (let r = 0; r < Math.min(rawRows.length, 12); r++) {
            const row = rawRows[r] || [];
            let matchedClassCount = 0;

            row.forEach((cellVal: any, cIdx: number) => {
              const str = String(cellVal || '').toLowerCase().trim();
              if (str.includes('jam') || str === 'no' || str === 'ke') jamColIndex = cIdx;
              if (str.includes('waktu') || str.includes('pukul') || str.includes('time')) waktuColIndex = cIdx;
              if (findMatchingClass(String(cellVal))) {
                matchedClassCount++;
              }
            });

            if (matchedClassCount >= 2) {
              headerRowIndex = r;
              break;
            }
          }

          // Fallback header row if not found: try row 0, 1, or 2
          if (headerRowIndex === -1) {
            for (let r = 0; r < Math.min(rawRows.length, 4); r++) {
              if ((rawRows[r] || []).some((c: any) => findMatchingClass(String(c)))) {
                headerRowIndex = r;
                break;
              }
            }
          }

          if (headerRowIndex === -1) {
            headerRowIndex = 0;
          }

          const headerRow = rawRows[headerRowIndex] || [];
          const matchedClasses: { colIndex: number; headerName: string; classObj: ClassModel }[] = [];
          const unmatchedHeaders: { colIndex: number; headerName: string }[] = [];

          headerRow.forEach((colVal: any, cIdx: number) => {
            const strVal = String(colVal || '').trim();
            if (!strVal) return;
            const lower = strVal.toLowerCase();
            if (lower.includes('jam') || lower.includes('waktu') || lower.includes('piket') || lower === 'no') {
              return;
            }

            const matched = findMatchingClass(strVal);
            if (matched) {
              matchedClasses.push({ colIndex: cIdx, headerName: strVal, classObj: matched });
            } else {
              unmatchedHeaders.push({ colIndex: cIdx, headerName: strVal });
            }
          });

          // Parse data rows (cells)
          const cells: Record<string, string> = {};
          const periodsFound: number[] = [];
          const unknownCodesSet = new Set<string>();

          for (let r = headerRowIndex + 1; r < rawRows.length; r++) {
            const row = rawRows[r] || [];
            const jamCell = row[jamColIndex];
            const periodNum = extractPeriodNumber(jamCell);

            // If period number is null or 0 (kegiatan umum seperti upacara/istirahat), skip cell mapping or handle
            if (periodNum === null || periodNum <= 0) continue;

            if (!periodsFound.includes(periodNum)) {
              periodsFound.push(periodNum);
            }

            matchedClasses.forEach(({ colIndex, classObj }) => {
              const rawCode = row[colIndex];
              if (rawCode === undefined || rawCode === null) return;
              const codeStr = String(rawCode).trim().toUpperCase();
              
              if (!codeStr || codeStr === '-' || codeStr === 'KOSONG') {
                // If explicit '-' or empty, we keep it empty or '-'
                return;
              }

              // Save cell
              const cellKey = `${periodNum}_${classObj.id}`;
              cells[cellKey] = codeStr;

              // Check if valid teacher code
              if (!validTeacherCodesSet.has(codeStr)) {
                unknownCodesSet.add(codeStr);
              }
            });
          }

          periodsFound.sort((a, b) => a - b);

          daysResult[targetDay] = {
            dayName: targetDay,
            totalCells: Object.keys(cells).length,
            cells,
            matchedClasses,
            unmatchedHeaders,
            periodsFound,
            unknownTeacherCodes: Array.from(unknownCodesSet)
          };
        });

        const detectedDayKeys = Object.keys(daysResult);
        if (detectedDayKeys.length === 0) {
          setErrorMessage('Tidak ditemukan tabel jadwal yang valid dalam file Excel ini. Pastikan nama sheet atau kolom memuat nama hari (SENIN-SABTU) dan nama kelas yang sesuai.');
          return;
        }

        setParsedDays(daysResult);
        setPreviewDayTab(detectedDayKeys[0]);

        // Enable detected days in selector
        const initSelected: Record<string, boolean> = {
          'SENIN': !!daysResult['SENIN'],
          'SELASA': !!daysResult['SELASA'],
          'RABU': !!daysResult['RABU'],
          'KAMIS': !!daysResult['KAMIS'],
          'JUMAT': !!daysResult['JUMAT'],
          'SABTU': !!daysResult['SABTU']
        };
        setSelectedDaysToImport(initSelected);

        setStep('preview');
      } catch (err: any) {
        console.error('Error reading excel file:', err);
        setErrorMessage(`Gagal memproses file Excel: ${err?.message || 'Format file tidak sesuai'}`);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processExcelFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processExcelFile(e.target.files[0]);
    }
  };

  // Generate & Download Pristine Standard Excel Template
  const handleDownloadTemplate = () => {
    const wb = XLSX.utils.book_new();

    // Sort classes cleanly
    const sortedClasses = [...classes].sort((a, b) => {
      const rankA = getGradeRank(a.grade);
      const rankB = getGradeRank(b.grade);
      if (rankA !== rankB) return rankA - rankB;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });

    const days = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];

    days.forEach((day) => {
      const dayScheduleConfig = PIKET_SCHEDULE[day];
      const periods = dayScheduleConfig?.periods || [];

      const rows: any[][] = [];

      // Title & School info
      rows.push([`JADWAL PEMBELAJARAN (KBM) HARI ${day} - SMK EKONOMIKA DEPOK`]);
      rows.push([`Tahun Ajaran 2026/2027 • Gunakan kode guru & mapel sesuai daftar referensi Master Guru`]);
      rows.push([]);

      // Header Row 1: Grade summary
      const gradeHeaderRow: any[] = ['JAM', 'WAKTU'];
      sortedClasses.forEach((c) => {
        gradeHeaderRow.push(c.grade ? `KELAS ${c.grade}` : 'KELAS');
      });
      gradeHeaderRow.push('GURU PIKET');
      rows.push(gradeHeaderRow);

      // Header Row 2: Class Names
      const classHeaderRow: any[] = ['JAM', 'WAKTU'];
      sortedClasses.forEach((c) => {
        classHeaderRow.push(c.name.replace(/^Kelas\s+/i, ''));
      });
      classHeaderRow.push('PETUGAS PIKET');
      rows.push(classHeaderRow);

      // Data Rows
      periods.forEach((p) => {
        if (p.periodNumber === 0 || p.activityName) {
          const actRow = [
            '0',
            p.timeRange,
            ...sortedClasses.map(() => `[ ${p.activityName || 'ISTIRAHAT'} ]`),
            '-'
          ];
          rows.push(actRow);
        } else {
          // Pre-fill existing cell value if available
          const existingDayCells = currentScheduleMatrix[day] || {};
          const rowData = [
            `Jam ke-${p.periodNumber}`,
            p.timeRange,
            ...sortedClasses.map(c => existingDayCells[`${p.periodNumber}_${c.id}`] || '-'),
            '-'
          ];
          rows.push(rowData);
        }
      });

      const ws = XLSX.utils.aoa_to_sheet(rows);

      // Set column widths
      ws['!cols'] = [
        { wch: 14 },
        { wch: 18 },
        ...sortedClasses.map(() => ({ wch: 14 })),
        { wch: 22 }
      ];

      XLSX.utils.book_append_sheet(wb, ws, day);
    });

    // Reference Sheet: Master_Guru_Mapel
    const masterRows: any[][] = [
      ['DAFTAR KODE GURU & MATA PELAJARAN (REFERENSI PENGISIAN JADWAL)'],
      ['Petunjuk: Isi kode ini pada kolom kelas di tabel hari Senin - Sabtu'],
      [],
      ['No Urut', 'Nama Guru', 'Mata Pelajaran Utama', 'Kode Jadwal', 'Rincian Mapel', 'Warna Label']
    ];

    teacherMappings.forEach((m) => {
      if (m.subjects && m.subjects.length > 0) {
        m.subjects.forEach((s) => {
          masterRows.push([
            m.teacherNumber,
            m.teacherName,
            m.defaultSubject,
            s.fullCode || `${m.teacherNumber}${s.codeLetter || ''}`,
            s.subjectName || m.defaultSubject,
            m.colorPreset || 'Biru'
          ]);
        });
      } else {
        masterRows.push([
          m.teacherNumber,
          m.teacherName,
          m.defaultSubject,
          String(m.teacherNumber),
          m.defaultSubject,
          m.colorPreset || 'Biru'
        ]);
      }
    });

    const wsMaster = XLSX.utils.aoa_to_sheet(masterRows);
    wsMaster['!cols'] = [
      { wch: 10 },
      { wch: 32 },
      { wch: 28 },
      { wch: 14 },
      { wch: 28 },
      { wch: 16 }
    ];
    XLSX.utils.book_append_sheet(wb, wsMaster, 'Master_Guru_Mapel');

    // Guide Sheet: Petunjuk Pengisian
    const guideRows: any[][] = [
      ['PANDUAN LENGKAP PENGISIAN FILE EXCEL JADWAL KBM - SMK EKONOMIKA DEPOK'],
      [],
      ['1. CARA MENGISI JADWAL:'],
      ['   • Buka sheet hari yang ingin diubah (SENIN, SELASA, RABU, KAMIS, JUMAT, SABTU).'],
      ['   • Pada baris Jam ke-1 s/d Jam ke-11, masukkan KODE GURU / MAPEL pada kolom kelas yang sesuai.'],
      ['   • Contoh Kode:'],
      ['     - Isi "1" jika Guru No 1 mengajar mapel utamanya.'],
      ['     - Isi "1A" jika Guru No 1 mengajar mapel A (misal: Bahasa Indonesia).'],
      ['     - Isi "1B" jika Guru No 1 mengajar mapel B.'],
      ['     - Isi "PKL" jika kelas sedang menjalani Praktik Kerja Lapangan.'],
      ['     - Isi "-" jika jam kosong / bebas.'],
      [],
      ['2. NAMA KELAS & KOLOM:'],
      ['   • Nama kelas di baris header (misal: "X AKL 1", "XI MPLB 2", "XII TKJ 1") sudah diselaraskan dengan Master Data.'],
      ['   • Anda dapat menyalin / copy-paste langsung antar baris atau drag and drop di Excel.'],
      [],
      ['3. MENGIMPOR KEMBALI KE APLIKASI:'],
      ['   • Simpan file Excel ini (.xlsx).'],
      ['   • Di aplikasi, buka menu "Jadwal KBM" > Klik tombol "Import Excel Jadwal".'],
      ['   • Upload file Excel ini, tinjau ringkasan & klik "Terapkan & Simpan Jadwal".'],
      ['   • Jadwal seluruh kelas akan otomatis tersinkron realtime ke seluruh guru dan staf!']
    ];

    const wsGuide = XLSX.utils.aoa_to_sheet(guideRows);
    wsGuide['!cols'] = [{ wch: 90 }];
    XLSX.utils.book_append_sheet(wb, wsGuide, 'Petunjuk_Pengisian');

    XLSX.writeFile(wb, `Template_Jadwal_KBM_SMK_Ekonomika_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Execute Save & Sync to Firebase
  const handleApplyImport = async () => {
    setStep('saving');
    try {
      // 1. Prepare schedule payload for selected days
      const updatedScheduleByDay: Record<string, Record<string, string>> = {};
      let totalUpdatedCells = 0;
      let totalUpdatedDays = 0;

      Object.entries(parsedDays).forEach(([dayKey, dayData]) => {
        if (!selectedDaysToImport[dayKey]) return;

        const typedDayData = dayData as DayParseResult;
        let finalCells: Record<string, string> = {};

        if (importMode === 'merge') {
          // Merge mode: keep existing cells and override with parsed ones
          finalCells = { ...(currentScheduleMatrix[dayKey] || {}), ...typedDayData.cells };
        } else {
          // Overwrite mode: replace entire day
          finalCells = { ...typedDayData.cells };
        }

        updatedScheduleByDay[dayKey] = finalCells;
        totalUpdatedCells += Object.keys(typedDayData.cells).length;
        totalUpdatedDays++;
      });

      // 2. Save multiple days schedule
      if (totalUpdatedDays > 0) {
        await saveMultipleDaysSchedule(updatedScheduleByDay, 'admin-excel-import');
      }

      // 3. If master codes sheet was present and user opted in, sync teacher mappings
      let syncedTeacherCount = 0;
      if (importMasterCodesToo && parsedMasterCodes.length > 0) {
        const fullMappings: TeacherMapping[] = parsedMasterCodes.map(p => ({
          teacherNumber: p.teacherNumber,
          teacherName: p.teacherName,
          defaultSubject: p.defaultSubject,
          subjects: p.subjects,
          colorPreset: p.colorPreset || 'blue'
        }));
        await saveAllTeacherMappings(fullMappings);
        syncedTeacherCount = fullMappings.length;
      }

      // 4. Success summary message
      let summaryMsg = `Sukses mengimpor jadwal KBM! ${totalUpdatedCells} jam pembelajaran di ${totalUpdatedDays} hari berhasil diperbarui.`;
      if (syncedTeacherCount > 0) {
        summaryMsg += ` Sekaligus menyinkronkan ${syncedTeacherCount} Master Kode Guru.`;
      }

      onSuccess(summaryMsg);
      onClose();
    } catch (err: any) {
      console.error('Error applying excel import:', err);
      setErrorMessage(`Gagal menyimpan jadwal ke database: ${err?.message || 'Terjadi kesalahan'}`);
      setStep('preview');
    }
  };

  if (!isOpen) return null;

  const currentPreviewDayData = parsedDays[previewDayTab];
  const detectedDaysList = Object.keys(parsedDays);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-5xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* MODAL HEADER */}
        <div className="bg-slate-900 text-white p-5 sm:p-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 shadow-inner">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  Import Otomatis Jadwal KBM dari Excel
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-extrabold uppercase">
                  Multi-Hari & Realtime
                </span>
              </div>
              <p className="text-xs text-blue-200/80 mt-0.5">
                SMK Ekonomika Depok • Unggah file Excel untuk memperbarui jadwal Senin-Sabtu sekaligus secara instan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* ERROR NOTICE */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-3 animate-fadeIn">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <strong className="font-bold">Terjadi Kesalahan:</strong>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
              <button 
                type="button" 
                onClick={() => setErrorMessage(null)} 
                className="text-red-500 hover:text-red-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 1: UPLOAD SCREEN */}
          {step === 'upload' && (
            <div className="space-y-6">
              
              {/* Drag & Drop Area */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-4 ${
                  dragActive
                    ? 'border-blue-500 bg-blue-50/80 scale-[0.99]'
                    : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50/70 bg-slate-50/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
                
                <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shadow-xs">
                  <Upload className="w-8 h-8" />
                </div>

                <div className="space-y-1 max-w-md">
                  <h3 className="text-base font-bold text-slate-800">
                    Pilih atau Tarik (Drag & Drop) File Excel Jadwal ke Sini
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mendukung format <strong>.xlsx</strong>, <strong>.xls</strong>, atau <strong>.csv</strong> (Mendukung multi-sheet hari Senin s/d Sabtu).
                  </p>
                </div>

                <button
                  type="button"
                  className="mt-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all flex items-center gap-2"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Pilih File dari Komputer</span>
                </button>
              </div>

              {/* Template Downloader & Tips Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Download Template Box */}
                <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                      <Download className="w-4 h-4 text-emerald-600" />
                      <span>Belum punya format Excel yang pas?</span>
                    </div>
                    <p className="text-xs text-emerald-800/80 leading-relaxed">
                      Download template resmi yang sudah otomatis memuat semua kolom kelas aktif dari Master Data, jam KBM, dan referensi kode guru. Anda tinggal mengisi kodenya saja!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Template Excel Jadwal KBM (.xlsx)</span>
                  </button>
                </div>

                {/* Quick Guidelines Box */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Kemudahan Sistem Impor Otomatis:</span>
                  </div>
                  <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
                    <li>
                      <strong>Deteksi Otomatis Hari:</strong> Sheet dinamai <span className="font-semibold text-slate-800">SENIN, SELASA, RABU, KAMIS, JUMAT, SABTU</span>.
                    </li>
                    <li>
                      <strong>Pencocokan Cerdas Kelas:</strong> Sistem otomatis mengenali format <span className="font-semibold text-slate-800">X AKL 1</span>, <span className="font-semibold text-slate-800">Kelas X AKL 1</span>, maupun huruf kecil.
                    </li>
                    <li>
                      <strong>Kode Guru & Mapel:</strong> Tulis kode seperti <span className="font-semibold text-slate-800">1</span>, <span className="font-semibold text-slate-800">1A</span>, <span className="font-semibold text-slate-800">2B</span>, <span className="font-semibold text-slate-800">PKL</span>, atau <span className="font-semibold text-slate-800">-</span>.
                    </li>
                    <li>
                      <strong>Pratinjau Sebelum Simpan:</strong> Anda dapat memeriksa dan memilih hari mana saja yang ingin diterapkan sebelum disimpan ke database.
                    </li>
                  </ul>
                </div>

              </div>

            </div>
          )}

          {/* STEP 2: PREVIEW & VERIFICATION SCREEN */}
          {step === 'preview' && (
            <div className="space-y-5">
              
              {/* File summary banner */}
              <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-blue-100 text-blue-700 rounded-xl font-bold">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-blue-900 font-extrabold flex items-center gap-2">
                      <span>{fileName}</span>
                      <span className="px-2 py-0.5 bg-blue-200/80 text-blue-900 rounded-md text-[10px]">
                        {detectedDaysList.length} Hari Terdeteksi
                      </span>
                    </div>
                    <p className="text-xs text-blue-700 mt-0.5">
                      Periksa hasil pembacaan jadwal di bawah. Pilih opsi impor dan hari yang ingin diterapkan.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStep('upload');
                    setParsedDays({});
                  }}
                  className="text-xs font-bold text-blue-800 hover:text-blue-950 underline px-2 py-1 shrink-0"
                >
                  Ganti File Excel
                </button>
              </div>

              {/* Import Options & Mode */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/80 p-4 rounded-2xl border border-slate-200">
                
                {/* Mode selection */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
                    <span>Mode Penggantian Jadwal:</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setImportMode('overwrite')}
                      className={`p-2.5 rounded-xl text-left border text-xs font-semibold transition-all ${
                        importMode === 'overwrite'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-bold">Timpa Total</div>
                      <div className={`text-[10px] mt-0.5 ${importMode === 'overwrite' ? 'text-blue-100' : 'text-slate-500'}`}>
                        Ganti jadwal hari terpilih dengan data Excel ini
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setImportMode('merge')}
                      className={`p-2.5 rounded-xl text-left border text-xs font-semibold transition-all ${
                        importMode === 'merge'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-bold">Gabung (Merge)</div>
                      <div className={`text-[10px] mt-0.5 ${importMode === 'merge' ? 'text-blue-100' : 'text-slate-500'}`}>
                        Hanya update sel yang terisi di Excel
                      </div>
                    </button>
                  </div>
                </div>

                {/* Master Codes sync option */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-amber-600" />
                    <span>Penyelarasan Master Guru:</span>
                  </label>
                  {parsedMasterCodes.length > 0 ? (
                    <label className="flex items-center gap-2.5 p-2.5 bg-white border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={importMasterCodesToo}
                        onChange={(e) => setImportMasterCodesToo(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                      />
                      <div className="text-xs">
                        <div className="font-bold text-slate-800">
                          Update juga Master Kode Guru ({parsedMasterCodes.length} Guru Ditemukan)
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Memperbarui nama guru, rincian mapel, dan kode huruf dari sheet Master_Guru_Mapel
                        </div>
                      </div>
                    </label>
                  ) : (
                    <div className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-500 flex items-center gap-2">
                      <Info className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>Sheet Master Guru tidak terdeteksi (Hanya jadwal KBM yang diperbarui).</span>
                    </div>
                  )}
                </div>

              </div>

              {/* Day selection checkboxes & Tab selector */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-800">
                    Pilih Hari yang Ingin Diimpor & Pratinjau:
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const allSelected: Record<string, boolean> = {};
                        detectedDaysList.forEach(d => allSelected[d] = true);
                        setSelectedDaysToImport(allSelected);
                      }}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-800 underline"
                    >
                      Pilih Semua
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={() => setSelectedDaysToImport({})}
                      className="text-[11px] font-bold text-slate-500 hover:text-slate-700 underline"
                    >
                      Hapus Pilihan
                    </button>
                  </div>
                </div>

                {/* Day Tabs */}
                <div className="flex flex-wrap gap-2">
                  {detectedDaysList.map((dayKey) => {
                    const dData = parsedDays[dayKey];
                    const isChecked = !!selectedDaysToImport[dayKey];
                    const isTabActive = previewDayTab === dayKey;

                    return (
                      <div
                        key={dayKey}
                        className={`flex items-center rounded-xl border transition-all overflow-hidden ${
                          isTabActive
                            ? 'border-blue-600 bg-blue-50/80 shadow-xs'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <label className="flex items-center px-3 py-2 cursor-pointer border-r border-slate-200/80 bg-slate-100/50">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              setSelectedDaysToImport(prev => ({
                                ...prev,
                                [dayKey]: e.target.checked
                              }));
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setPreviewDayTab(dayKey)}
                          className="px-3.5 py-2 text-left flex items-center gap-2"
                        >
                          <span className={`text-xs font-black ${isTabActive ? 'text-blue-900' : 'text-slate-700'}`}>
                            {dayKey}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                            isChecked ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {dData?.totalCells || 0} Jam
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ACTIVE PREVIEW TAB DETAILS */}
              {currentPreviewDayData ? (
                <div className="space-y-3">
                  
                  {/* Day statistics chips */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-semibold">
                      Kelas Terpetakan: <strong className="text-slate-900">{currentPreviewDayData.matchedClasses.length} Kelas</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                      Jam Terisi: <strong className="text-emerald-950">{currentPreviewDayData.totalCells} Sel</strong>
                    </span>
                    {currentPreviewDayData.unknownTeacherCodes.length > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>Kode Belum Terdaftar: {currentPreviewDayData.unknownTeacherCodes.join(', ')}</span>
                      </span>
                    )}
                  </div>

                  {/* Preview Table */}
                  <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs max-h-72 overflow-y-auto">
                    <table className="w-full text-xs text-center border-collapse">
                      <thead className="bg-slate-900 text-white font-bold sticky top-0 z-10">
                        <tr className="divide-x divide-slate-800">
                          <th className="py-2 px-2.5 w-16 bg-slate-950">JAM</th>
                          {currentPreviewDayData.matchedClasses.map(({ classObj }) => (
                            <th key={classObj.id} className="py-2 px-2 min-w-[70px]">
                              {classObj.name.replace(/^Kelas\s+/i, '')}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {currentPreviewDayData.periodsFound.map((pNum) => (
                          <tr key={pNum} className="hover:bg-slate-50/80 divide-x divide-slate-100">
                            <td className="py-1.5 px-2 font-bold bg-slate-100 text-slate-800">
                              Jam {pNum}
                            </td>
                            {currentPreviewDayData.matchedClasses.map(({ classObj }) => {
                              const code = currentPreviewDayData.cells[`${pNum}_${classObj.id}`];
                              return (
                                <td key={classObj.id} className="py-1.5 px-2">
                                  {code ? (
                                    <span className="inline-block px-2 py-0.5 rounded-md font-extrabold text-[11px] bg-blue-100 text-blue-900 border border-blue-200">
                                      {code}
                                    </span>
                                  ) : (
                                    <span className="text-slate-300 font-bold">-</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 rounded-2xl border border-slate-200">
                  Pilih salah satu tab hari di atas untuk melihat pratinjau tabel.
                </div>
              )}

            </div>
          )}

          {/* STEP 3: SAVING SCREEN */}
          {step === 'saving' && (
            <div className="py-16 flex flex-col items-center justify-center gap-4 text-center">
              <div className="w-16 h-16 rounded-3xl bg-blue-100 text-blue-600 flex items-center justify-center animate-spin">
                <RefreshCw className="w-8 h-8" />
              </div>
              <div className="space-y-1 max-w-sm">
                <h3 className="text-base font-bold text-slate-900">
                  Menyimpan & Menyinkronkan Jadwal KBM...
                </h3>
                <p className="text-xs text-slate-500">
                  Database Firestore sedang diperbarui secara batch. Semua perangkat akan menerima jadwal baru secara realtime.
                </p>
              </div>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="bg-slate-50 p-4 sm:p-5 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          {step === 'upload' ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-4 py-2 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-100/80 hover:bg-emerald-200 transition-colors flex items-center gap-1.5"
              >
                <Download className="w-4 h-4 text-emerald-700" />
                <span>Download Template Excel</span>
              </button>
            </>
          ) : step === 'preview' ? (
            <>
              <button
                type="button"
                onClick={() => setStep('upload')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Kembali ke Upload
              </button>
              
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleApplyImport}
                  disabled={Object.values(selectedDaysToImport).every(v => !v)}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Terapkan & Simpan Jadwal KBM</span>
                </button>
              </div>
            </>
          ) : null}
        </div>

      </div>
    </div>
  );
};
