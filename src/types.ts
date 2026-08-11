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

export interface KBMPermit {
  id: string;
  date: string; // YYYY-MM-DD
  studentId?: string;
  studentName: string;
  className: string;
  type: 'dispen' | 'pulang' | 'keluar_sebentar';
  reason: string;
  timeOut: string; // e.g. "09:15"
  timeIn?: string; // e.g. "10:30" or ""
  status: 'aktif' | 'selesai';
  approvedBy: string; // Guru Piket
  createdAt: string;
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

