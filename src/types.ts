export type UserRole = 'superadmin' | 'guru_piket';

export interface UserSession {
  deviceId: string;
  deviceName?: string;
  loginTime: number;
  lastActive: number;
}

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  name: string;
  role: UserRole;
  createdAt?: string;
  activeSessions?: UserSession[];
}

export type AttendanceStatus = 'hadir' | 'sakit' | 'izin' | 'alfa' | 'dispen' | 'pulang';

export interface Student {
  id: string;
  nis: string;
  name: string;
  classId: string;
  className: string;
  gender: 'L' | 'P';
}

export interface ClassModel {
  id: string;
  name: string; // e.g. "X AKL", "XI DKV"
  grade: 'X' | 'XI' | 'XII';
  department: string; // e.g. "AKL", "DKV", "MPLB", "PH"
}

export interface Teacher {
  id: string;
  code: string;
  name: string;
  subject: string;
  colorPreset?: string;
  textColor?: string;
  bgColor?: string;
  isRed?: boolean;
  subjects?: TeacherSubjectDetail[];
}

export interface StudentAbsenceRecord {
  studentId: string;
  studentName: string;
  status: 'sakit' | 'izin' | 'alfa';
  note?: string;
}

export interface ClassAttendanceDoc {
  id: string; // doc id e.g. "2026-08-10_classId"
  date: string; // YYYY-MM-DD
  classId: string;
  className: string;
  records: StudentAbsenceRecord[]; // Only students who are sakit/izin/alfa
  piketTeacher?: string;
  updatedAt: string;
}

export type KBMPermitType = 'dispen' | 'pulang' | 'keluar_sebentar';
export type KBMPermitStatus = 'aktif' | 'selesai' | 'kembali' | 'pulang_tidak_kembali';

export interface KBMPermit {
  id: string;
  date: string; // YYYY-MM-DD
  studentId?: string;
  studentName: string;
  nis?: string;
  classId?: string;
  className: string;
  type: KBMPermitType;
  reason: string;
  timeOut: string; // e.g. "09:15"
  timeIn?: string; // e.g. "10:30" or ""
  expectedTimeIn?: string; // e.g. "10:00"
  status: KBMPermitStatus;
  approvedBy: string; // Guru Piket
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AbsentTeacher {
  id: string;
  date: string; // YYYY-MM-DD
  teacherName: string;
  subject: string;
  className: string; // e.g. "X AKL, X DKV"
  reason: string; // e.g. "Sakit", "Dinas Luar", "Izin"
  hasReplacementTask: boolean;
  taskDetail?: string;
  periodRange?: string;
  createdAt: string;
}

export interface KBMPeriod {
  periodNumber: number; // 0, 1, 2, ...
  timeRange: string; // e.g. "07.00 - 07.40"
  startTime: string; // "07:00"
  endTime: string;   // "07:40"
  activityName?: string; // e.g. "Upacara", "Sholat Dzuhur", "Istirahat"
}

export interface PiketScheduleDay {
  dayName: string; // SENIN, SELASA, RABU, KAMIS, JUMAT
  teachers: string[];
  periods: KBMPeriod[];
}

export interface AcademicYearConfig {
  academicYear: string; // e.g. "2026/2027"
  semester: 'Ganjil' | 'Genap';
}

export interface TeacherSubjectDetail {
  codeLetter: string; // e.g. "", "A", "B", "C"
  fullCode: string;   // e.g. "20A"
  subjectName: string; // e.g. "Dasar-dasar Akuntansi"
  category?: 'Umum' | 'Kejuruan' | 'Muatan Lokal' | 'Pilihan';
}

export interface TeacherMapping {
  teacherNumber: number; // 1..36+
  teacherName: string;
  defaultSubject: string;
  isRed?: boolean; // Highlighted red text in timetable
  textColor?: string; // Hex e.g. '#dc2626', '#2563eb', '#16a34a', etc.
  bgColor?: string; // Light background tint e.g. '#fee2e2', '#eff6ff', etc.
  colorPreset?: string; // Preset name: 'red' | 'blue' | 'green' | 'purple' | 'orange' | 'amber' | 'cyan' | 'pink' | 'slate' | 'indigo' | 'emerald' | 'rose'
  subjects: TeacherSubjectDetail[];
}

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

export interface ScheduleDayMatrix {
  day: string; // SENIN, SELASA, RABU, KAMIS, JUMAT, SABTU
  cells: Record<string, string>; // Key: `${periodNumber}_${classId}` -> teacherCode (e.g. "20A", "27/29A")
  updatedAt?: string;
  updatedBy?: string;
}

export type ViolationCategoryType = 
  | 'Kedisiplinan' 
  | 'Kerapihan' 
  | 'Etika & Perilaku' 
  | 'Pelanggaran Berat';

export interface ViolationRule {
  id: string;
  code: string; // e.g. "D01", "K01", "E01", "B01"
  category: ViolationCategoryType;
  name: string; // e.g. "Terlambat Hadir ke Sekolah (< 15 Menit)"
  points: number; // e.g. 5, 10, 25, 50, 100
  defaultSanction: string; // Sanksi / Pembinaan standar
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentViolationRecord {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  studentId: string; // Permanent link to student
  nis: string;
  studentName: string;
  classId: string;
  className: string;
  ruleId: string;
  ruleCode?: string;
  ruleName: string;
  violationName?: string; // Alias for ruleName for backwards compatibility
  category: ViolationCategoryType;
  points: number;
  sanction: string; // Sanksi atau bentuk pembinaan yang diberikan
  sanctionStatus?: 'belum_dilakukan' | 'sedang_berjalan' | 'selesai';
  status?: string; // 'tercatat' | 'proses_pembinaan' | 'selesai_pembinaan'
  rehabilitationNotes?: string;
  handledBy?: string;
  notes?: string;
  reportedBy: string; // Nama guru piket / pelapor
  followUpNotes?: string; // Catatan bimbingan konseling / wali kelas
  academicYear?: string;
  semester?: 'Ganjil' | 'Genap';
  createdAt: string;
}

export interface SanctionTier {
  tierLevel: number;
  minPoints: number;
  maxPoints: number;
  tierName: string;
  sanctionName: string;
  actionRequired: string;
  action: string;
  handledBy: string;
  badgeColor: string;
  textColor: string;
  severity: 'low' | 'medium' | 'high' | 'critical' | 'severe';
}

export const SANCTION_TIERS: SanctionTier[] = [
  {
    tierLevel: 1,
    minPoints: 1,
    maxPoints: 15,
    tierName: 'Peringatan Lisan (Tahap 1)',
    sanctionName: 'Peringatan Lisan & Pembinaan Ringan',
    actionRequired: 'Teguran lisan & pembinaan langsung oleh Guru Piket / Wali Kelas',
    action: 'Teguran lisan, pencatatan di buku piket, dan bimbingan wali kelas',
    handledBy: 'Guru Piket & Wali Kelas',
    badgeColor: 'bg-emerald-100 border-emerald-300 text-emerald-800',
    textColor: 'text-emerald-700',
    severity: 'low'
  },
  {
    tierLevel: 2,
    minPoints: 16,
    maxPoints: 30,
    tierName: 'Peringatan Tertulis 1 (SP 1)',
    sanctionName: 'Surat Peringatan 1 (SP 1)',
    actionRequired: 'Surat Peringatan 1, Pembinaan Wali Kelas & Penugasan Edukatif',
    action: 'Pemberian SP 1 dan penugasan kebersihan/kebajikan sekolah',
    handledBy: 'Wali Kelas & Guru BK',
    badgeColor: 'bg-amber-100 border-amber-300 text-amber-800',
    textColor: 'text-amber-700',
    severity: 'medium'
  },
  {
    tierLevel: 3,
    minPoints: 31,
    maxPoints: 50,
    tierName: 'Peringatan Tertulis 2 (SP 2) & Panggilan Ortu',
    sanctionName: 'Surat Peringatan 2 (SP 2) & Pemanggilan Ortu 1',
    actionRequired: 'Surat Peringatan 2 & Pemanggilan Orang Tua / Wali Murid ke Sekolah',
    action: 'Pemanggilan orang tua ke sekolah & pembuatan surat perjanjian bermaterai',
    handledBy: 'Guru BK, Wali Kelas & Kesiswaan',
    badgeColor: 'bg-orange-100 border-orange-300 text-orange-800',
    textColor: 'text-orange-700',
    severity: 'high'
  },
  {
    tierLevel: 4,
    minPoints: 51,
    maxPoints: 75,
    tierName: 'Peringatan Tertulis 3 (SP 3) & Skorsing Ringan',
    sanctionName: 'Surat Peringatan 3 (SP 3) & Skorsing 3 Hari',
    actionRequired: 'Surat Peringatan 3, Penanganan Khusus Guru BK & Skorsing 1-3 Hari',
    action: 'Skorsing belajar di rumah selama 3 hari & pembinaan intensif',
    handledBy: 'Wakasek Kesiswaan & Kepala Sekolah',
    badgeColor: 'bg-rose-100 border-rose-300 text-rose-800',
    textColor: 'text-rose-700',
    severity: 'critical'
  },
  {
    tierLevel: 5,
    minPoints: 76,
    maxPoints: 999,
    tierName: 'Konferensi Kasus / Skorsing Berat / Drop Out',
    sanctionName: 'Sidang Pleno / Pengembalian ke Orang Tua (DO)',
    actionRequired: 'Sidang Pleno Dewan Guru, Skorsing 1 Minggu atau Dikembalikan kepada Orang Tua',
    action: 'Sidang pleno dewan guru untuk keputusan mutasi / pengembalian ke orang tua',
    handledBy: 'Kepala Sekolah & Dewan Guru',
    badgeColor: 'bg-purple-100 border-purple-300 text-purple-900',
    textColor: 'text-purple-800',
    severity: 'severe'
  }
];

export interface SchoolProfile {
  schoolName: string;
  npsn?: string;
  address: string;
  district?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  phone?: string;
  email?: string;
  website?: string;
  headmasterName?: string;
  headmasterNip?: string;
  piketLeaderName?: string;
  letterheadSubHeader?: string;
  branchOfficeName?: string;
  appTitle?: string;
  logoUrl?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export const DEFAULT_SCHOOL_PROFILE: SchoolProfile = {
  schoolName: 'SMK EKONOMIKA DEPOK',
  npsn: '20229158',
  address: 'Jl. Raya Sawangan No. 34, Pancoran Mas, Kota Depok, Jawa Barat',
  district: 'Pancoran Mas',
  city: 'Kota Depok',
  province: 'Jawa Barat',
  postalCode: '16436',
  phone: '(021) 77201234',
  email: 'smkekonomika@gmail.com',
  website: 'www.smkekonomikadepok.sch.id',
  headmasterName: 'Drs. H. Ahmad Fauzi, M.Pd',
  headmasterNip: '19750510 200501 1 005',
  piketLeaderName: 'Koordinator Guru Piket',
  letterheadSubHeader: 'YAYASAN PENDIDIKAN EKONOMIKA',
  branchOfficeName: 'DINAS PENDIDIKAN PROVINSI JAWA BARAT',
  appTitle: 'SISTEM INFORMASI GURU PIKET & PRESENSI'
};

