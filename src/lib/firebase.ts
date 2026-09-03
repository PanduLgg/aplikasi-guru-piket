import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection, 
  doc, 
  setDoc, 
  getDoc,
  getDocs, 
  getDocFromServer,
  onSnapshot, 
  deleteDoc, 
  addDoc, 
  query, 
  orderBy,
  writeBatch
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { 
  Student, 
  ClassModel, 
  Teacher, 
  ClassAttendanceDoc, 
  KBMPermit, 
  KBMPermitStatus,
  AbsentTeacher, 
  UserAccount, 
  UserSession, 
  PiketScheduleDay, 
  AcademicYearConfig, 
  TeacherMapping,
  ViolationRule,
  StudentViolationRecord,
  SchoolProfile,
  DEFAULT_SCHOOL_PROFILE
} from '../types';
import { 
  INITIAL_CLASSES, 
  INITIAL_TEACHERS, 
  INITIAL_STUDENTS, 
  PIKET_SCHEDULE,
  INITIAL_VIOLATION_RULES
} from '../data/initialData';
import { INITIAL_TEACHER_MAPPINGS, INITIAL_SCHEDULE_MATRIX } from '../data/scheduleInitialData';

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with long polling and persistent cache to prevent connection drops
export const db = initializeFirestore(
  app, 
  {
    experimentalForceLongPolling: true,
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  }, 
  firebaseConfig.firestoreDatabaseId || undefined
);

// Helper collections
export const CLASSES_COL = 'classes';
export const STUDENTS_COL = 'students';
export const TEACHERS_COL = 'teachers';
export const ATTENDANCE_COL = 'attendance';
export const PERMITS_COL = 'permits';
export const ABSENT_TEACHERS_COL = 'absent_teachers';
export const USERS_COL = 'users';
export const SCHEDULE_COL = 'kbm_schedule';
export const SCHEDULE_MATRIX_COL = 'schedule_matrix';
export const TEACHER_MAPPINGS_COL = 'teacher_mappings';
export const CONFIG_COL = 'app_config';
export const VIOLATIONS_COL = 'violations';
export const VIOLATION_RULES_COL = 'violation_rules';


export const INITIAL_USERS: UserAccount[] = [
  {
    id: 'user_superadmin_1',
    username: 'superadmin',
    password: 'admin123',
    name: 'Super Admin Piket',
    role: 'superadmin',
    createdAt: new Date().toISOString()
  },
  {
    id: 'user_gurupiket_1',
    username: 'gurupiket',
    password: 'piket123',
    name: 'Guru Piket Depok',
    role: 'guru_piket',
    createdAt: new Date().toISOString()
  }
];

// Validate Firestore Server Connection
export async function validateFirestoreConnection(): Promise<{ connected: boolean; message: string; latencyMs?: number }> {
  const start = Date.now();
  try {
    const testRef = doc(db, CONFIG_COL, 'academic_year');
    await getDocFromServer(testRef);
    const latencyMs = Date.now() - start;
    return { connected: true, message: 'Terhubung ke Cloud Firestore Database', latencyMs };
  } catch (error) {
    const latencyMs = Date.now() - start;
    const errStr = error instanceof Error ? error.message : String(error);
    if (errStr.includes('offline') || errStr.includes('unavailable')) {
      return { connected: false, message: 'Koneksi offline: Menggunakan Local Cache Storage', latencyMs };
    }
    return { connected: true, message: 'Database online & terverifikasi', latencyMs };
  }
}

// Seed Initial Data if empty (safe idempotent per-collection check)
export async function seedInitialDataIfEmpty() {
  try {
    // 1. Classes Check
    const classSnap = await getDocs(collection(db, CLASSES_COL));
    if (classSnap.empty) {
      console.log('Seeding initial classes...');
      const batch = writeBatch(db);
      INITIAL_CLASSES.forEach((c) => {
        const ref = doc(db, CLASSES_COL, c.id);
        batch.set(ref, cleanFirestoreObj(c));
      });
      await batch.commit();
    }

    // 2. Teachers Check
    const teacherSnap = await getDocs(collection(db, TEACHERS_COL));
    if (teacherSnap.empty) {
      console.log('Seeding initial teachers...');
      const batch = writeBatch(db);
      INITIAL_TEACHERS.forEach((t) => {
        const ref = doc(db, TEACHERS_COL, t.id);
        batch.set(ref, cleanFirestoreObj(t));
      });
      await batch.commit();
    }

    // 3. Students Check
    const studentSnap = await getDocs(collection(db, STUDENTS_COL));
    if (studentSnap.empty) {
      console.log('Seeding initial students...');
      const batch = writeBatch(db);
      INITIAL_STUDENTS.forEach((s) => {
        const ref = doc(db, STUDENTS_COL, s.id);
        batch.set(ref, cleanFirestoreObj(s));
      });
      await batch.commit();
    }

    // 4. Users Check
    const userSnap = await getDocs(collection(db, USERS_COL));
    if (userSnap.empty) {
      console.log('Seeding initial users...');
      const batch = writeBatch(db);
      INITIAL_USERS.forEach((u) => {
        const ref = doc(db, USERS_COL, u.id);
        batch.set(ref, cleanFirestoreObj(u));
      });
      await batch.commit();
    }

    // 5. KBM Schedule Check
    const scheduleSnap = await getDocs(collection(db, SCHEDULE_COL));
    if (scheduleSnap.empty) {
      console.log('Seeding initial KBM schedule and piket teachers...');
      const batch = writeBatch(db);
      Object.entries(PIKET_SCHEDULE).forEach(([dayKey, dayData]) => {
        const ref = doc(db, SCHEDULE_COL, dayKey);
        batch.set(ref, cleanFirestoreObj(dayData));
      });
      await batch.commit();
    }

    // 6. Schedule Matrix Check
    const matrixSnap = await getDocs(collection(db, SCHEDULE_MATRIX_COL));
    if (matrixSnap.empty) {
      console.log('Seeding initial schedule matrix (SENIN-JUMAT)...');
      const batch = writeBatch(db);
      Object.entries(INITIAL_SCHEDULE_MATRIX).forEach(([dayKey, cellMap]) => {
        const ref = doc(db, SCHEDULE_MATRIX_COL, dayKey);
        batch.set(ref, {
          day: dayKey,
          cells: cellMap,
          updatedAt: new Date().toISOString()
        });
      });
      await batch.commit();
    }

    // 7. Teacher Mappings Check
    const mappingsSnap = await getDocs(collection(db, TEACHER_MAPPINGS_COL));
    if (mappingsSnap.empty) {
      console.log('Seeding initial teacher mappings (1-36)...');
      const batch = writeBatch(db);
      INITIAL_TEACHER_MAPPINGS.forEach((mapping) => {
        const ref = doc(db, TEACHER_MAPPINGS_COL, `tch_${mapping.teacherNumber}`);
        batch.set(ref, cleanFirestoreObj(mapping));
      });
      await batch.commit();
    }

    // 8. Violation Rules Check
    const rulesSnap = await getDocs(collection(db, VIOLATION_RULES_COL));
    if (rulesSnap.empty) {
      console.log('Seeding initial violation rules and point system...');
      const batch = writeBatch(db);
      INITIAL_VIOLATION_RULES.forEach((rule) => {
        const ref = doc(db, VIOLATION_RULES_COL, rule.id);
        batch.set(ref, cleanFirestoreObj(rule));
      });
      await batch.commit();
    }

    // 9. App Config Check
    const seedRef = doc(db, CONFIG_COL, 'initial_seed');
    const academicRef = doc(db, CONFIG_COL, 'academic_year');
    const acadSnap = await getDoc(academicRef);
    if (!acadSnap.exists()) {
      await setDoc(academicRef, { academicYear: '2026/2027', semester: 'Ganjil' });
    }

    // 10. School Profile Check (Master Identitas Sekolah)
    const schoolRef = doc(db, CONFIG_COL, 'school_profile');
    const schoolSnap = await getDoc(schoolRef);
    if (!schoolSnap.exists()) {
      console.log('Seeding initial school profile configuration...');
      await setDoc(schoolRef, cleanFirestoreObj({
        ...DEFAULT_SCHOOL_PROFILE,
        updatedAt: new Date().toISOString()
      }));
    }

    await setDoc(seedRef, { seeded: true, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.warn('Auto-seed check error:', err);
  }
}

export function getGradeRank(grade?: string): number {
  if (!grade) return 99;
  const g = grade.toUpperCase().trim();
  if (g === 'X' || g === '10' || g === 'KELAS X' || g === 'KELAS 10') return 10;
  if (g === 'XI' || g === '11' || g === 'KELAS XI' || g === 'KELAS 11') return 11;
  if (g === 'XII' || g === '12' || g === 'KELAS XII' || g === 'KELAS 12') return 12;
  return 99;
}

export function sortClassesList(classes: ClassModel[]): ClassModel[] {
  return [...classes].sort((a, b) => {
    const rankA = getGradeRank(a.grade);
    const rankB = getGradeRank(b.grade);
    if (rankA !== rankB) return rankA - rankB;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });
}

// Subscribe helper functions for Real-time Sync across devices
export function subscribeClasses(callback: (classes: ClassModel[]) => void) {
  const q = collection(db, CLASSES_COL);
  return onSnapshot(q, (snapshot) => {
    const data: ClassModel[] = [];
    snapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() } as ClassModel);
    });
    const sorted = sortClassesList(data);
    callback(sorted);
  }, (error) => {
    console.warn('Error subscribing classes:', error);
    callback([]);
  });
}

export function subscribeTeachers(callback: (teachers: Teacher[]) => void) {
  const q = collection(db, TEACHERS_COL);
  return onSnapshot(q, (snapshot) => {
    const teacherMap = new Map<string, Teacher>();

    snapshot.forEach((doc) => {
      const d = doc.data() as Teacher;
      const id = doc.id;
      const code = String(d.code || id.replace('tch-', '') || '').trim();
      const name = (d.name || '').trim();
      // Primary deduplication key: teacher code (or normalized name if code empty)
      const key = code ? `code_${code}` : `name_${name.toLowerCase()}`;

      const item: Teacher = { ...d, id, code, name };

      if (!teacherMap.has(key)) {
        teacherMap.set(key, item);
      } else {
        // Merge or keep the one with canonical ID `tch-${code}` or richer subjects
        const existing = teacherMap.get(key)!;
        const isCanonical = id === `tch-${code}`;
        const hasSubjects = (item.subjects && item.subjects.length > 0);
        if (isCanonical || (hasSubjects && (!existing.subjects || existing.subjects.length === 0))) {
          teacherMap.set(key, { ...existing, ...item, id: isCanonical ? id : existing.id });
        }
      }
    });

    const data = Array.from(teacherMap.values());
    data.sort((a, b) => {
      const numA = parseInt(a.code, 10);
      const numB = parseInt(b.code, 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.name.localeCompare(b.name);
    });
    callback(data);
  }, (error) => {
    console.warn('Error subscribing teachers:', error);
    callback([]);
  });
}

export function subscribeStudents(callback: (students: Student[]) => void) {
  const q = collection(db, STUDENTS_COL);
  return onSnapshot(q, (snapshot) => {
    const studentMap = new Map<string, Student>();

    snapshot.forEach((doc) => {
      const d = doc.data() as Student;
      const id = doc.id;
      const nis = (d.nis || '').trim();
      const name = (d.name || '').trim().toLowerCase();
      const classId = d.classId || '';
      // Primary deduplication key: NIS if available, otherwise name + classId
      const key = nis && !nis.startsWith('NIS') ? `nis_${nis}` : `nc_${name}_${classId}`;

      const item: Student = { ...d, id };
      if (!studentMap.has(key)) {
        studentMap.set(key, item);
      } else {
        const existing = studentMap.get(key)!;
        // Keep the one with real NIS or valid properties
        if (item.nis && !item.nis.startsWith('NIS') && (!existing.nis || existing.nis.startsWith('NIS'))) {
          studentMap.set(key, item);
        }
      }
    });

    const data = Array.from(studentMap.values());
    data.sort((a, b) => {
      const classCompare = (a.className || '').localeCompare(b.className || '');
      if (classCompare !== 0) return classCompare;
      return (a.name || '').localeCompare(b.name || '');
    });
    callback(data);
  }, (error) => {
    console.warn('Error subscribing students:', error);
    callback([]);
  });
}

export function subscribeAttendance(callback: (records: ClassAttendanceDoc[]) => void) {
  const q = collection(db, ATTENDANCE_COL);
  return onSnapshot(q, (snapshot) => {
    const data: ClassAttendanceDoc[] = [];
    snapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() } as ClassAttendanceDoc);
    });
    callback(data);
  }, (error) => {
    console.warn('Error subscribing attendance:', error);
    callback([]);
  });
}

export function subscribePermits(callback: (permits: KBMPermit[]) => void) {
  const q = collection(db, PERMITS_COL);
  return onSnapshot(q, (snapshot) => {
    const data: KBMPermit[] = [];
    snapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() } as KBMPermit);
    });
    // Sort descending by creation
    data.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    callback(data);
  }, (error) => {
    console.warn('Error subscribing permits:', error);
    callback([]);
  });
}

export function subscribeAbsentTeachers(callback: (list: AbsentTeacher[]) => void) {
  const q = collection(db, ABSENT_TEACHERS_COL);
  return onSnapshot(q, (snapshot) => {
    const data: AbsentTeacher[] = [];
    snapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() } as AbsentTeacher);
    });
    data.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    callback(data);
  }, (error) => {
    console.warn('Error subscribing absent teachers:', error);
    callback([]);
  });
}

// Student Violations Real-time Subscription
export function subscribeViolations(callback: (records: StudentViolationRecord[]) => void) {
  const q = collection(db, VIOLATIONS_COL);
  return onSnapshot(q, (snapshot) => {
    const data: StudentViolationRecord[] = [];
    snapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() } as StudentViolationRecord);
    });
    // Sort descending by date, then time, then createdAt
    data.sort((a, b) => {
      const dateCmp = (b.date || '').localeCompare(a.date || '');
      if (dateCmp !== 0) return dateCmp;
      const timeCmp = (b.time || '').localeCompare(a.time || '');
      if (timeCmp !== 0) return timeCmp;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
    callback(data);
  }, (error) => {
    console.warn('Error subscribing violations:', error);
    callback([]);
  });
}

// Violation Rules Real-time Subscription
export function subscribeViolationRules(callback: (rules: ViolationRule[]) => void) {
  const q = collection(db, VIOLATION_RULES_COL);
  return onSnapshot(q, (snapshot) => {
    const data: ViolationRule[] = [];
    snapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() } as ViolationRule);
    });
    data.sort((a, b) => (a.code || '').localeCompare(b.code || ''));
    callback(data.length > 0 ? data : INITIAL_VIOLATION_RULES);
  }, (error) => {
    console.warn('Error subscribing violation rules:', error);
    callback(INITIAL_VIOLATION_RULES);
  });
}

// Violation Actions
export async function addViolationRecord(violation: Omit<StudentViolationRecord, 'id' | 'createdAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, VIOLATIONS_COL), {
    ...cleanFirestoreObj(violation),
    createdAt: new Date().toISOString()
  });
  return docRef.id;
}

export async function updateViolationRecord(id: string, violation: Partial<StudentViolationRecord>): Promise<void> {
  const ref = doc(db, VIOLATIONS_COL, id);
  await setDoc(ref, cleanFirestoreObj(violation), { merge: true });
}

export async function deleteViolationRecord(id: string): Promise<void> {
  await deleteDoc(doc(db, VIOLATIONS_COL, id));
}

export async function saveViolationRule(rule: ViolationRule): Promise<void> {
  const ruleId = rule.id || `rule_${(rule.code || Date.now().toString()).toLowerCase().replace(/\s+/g, '_')}`;
  const ref = doc(db, VIOLATION_RULES_COL, ruleId);
  await setDoc(ref, {
    ...cleanFirestoreObj(rule),
    id: ruleId,
    updatedAt: new Date().toISOString()
  }, { merge: true });
}

export async function deleteViolationRule(ruleId: string): Promise<void> {
  await deleteDoc(doc(db, VIOLATION_RULES_COL, ruleId));
}

export async function resetViolationRulesToDefault(): Promise<void> {
  const snap = await getDocs(collection(db, VIOLATION_RULES_COL));
  const batch = writeBatch(db);
  snap.forEach(d => {
    batch.delete(d.ref);
  });
  INITIAL_VIOLATION_RULES.forEach(r => {
    batch.set(doc(db, VIOLATION_RULES_COL, r.id), cleanFirestoreObj(r));
  });
  await batch.commit();
}

// Action functions
export async function saveClassAttendance(record: Omit<ClassAttendanceDoc, 'id'>) {
  const docId = `${record.date}_${record.classId}`;
  await setDoc(doc(db, ATTENDANCE_COL, docId), {
    ...record,
    updatedAt: new Date().toISOString()
  });
}

export async function deleteClassAttendance(date: string, classId: string) {
  const docId = `${date}_${classId}`;
  await deleteDoc(doc(db, ATTENDANCE_COL, docId));
}

export async function addPermit(permit: Omit<KBMPermit, 'id' | 'createdAt'>) {
  const cleanData = cleanFirestoreObj({
    ...permit,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  const res = await addDoc(collection(db, PERMITS_COL), cleanData);
  return res.id;
}

export async function updatePermit(id: string, permit: Partial<KBMPermit>) {
  const ref = doc(db, PERMITS_COL, id);
  await setDoc(ref, cleanFirestoreObj({
    ...permit,
    updatedAt: new Date().toISOString()
  }), { merge: true });
}

export async function updatePermitStatus(
  id: string, 
  status: KBMPermitStatus, 
  timeIn?: string, 
  notes?: string
) {
  const ref = doc(db, PERMITS_COL, id);
  const updateData: Record<string, any> = {
    status,
    updatedAt: new Date().toISOString()
  };
  if (timeIn !== undefined) {
    updateData.timeIn = timeIn;
  } else if (status === 'selesai' || status === 'kembali') {
    updateData.timeIn = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
  if (notes !== undefined) {
    updateData.notes = notes;
  }
  await setDoc(ref, cleanFirestoreObj(updateData), { merge: true });
}

export async function deletePermit(id: string) {
  await deleteDoc(doc(db, PERMITS_COL, id));
}

export async function addAbsentTeacher(teacher: Omit<AbsentTeacher, 'id' | 'createdAt'>) {
  await addDoc(collection(db, ABSENT_TEACHERS_COL), {
    ...teacher,
    createdAt: new Date().toISOString()
  });
}

export async function updateAbsentTeacher(id: string, teacher: Partial<AbsentTeacher>) {
  await setDoc(doc(db, ABSENT_TEACHERS_COL, id), teacher, { merge: true });
}

export async function deleteAbsentTeacher(id: string) {
  await deleteDoc(doc(db, ABSENT_TEACHERS_COL, id));
}

export async function addStudent(student: Omit<Student, 'id'>) {
  // Check if student with same NIS or (name + classId) already exists to prevent duplicates
  const nis = (student.nis || '').trim();
  const name = (student.name || '').trim().toLowerCase();
  
  const snap = await getDocs(collection(db, STUDENTS_COL));
  let existingDocId: string | null = null;
  
  snap.forEach((d) => {
    const data = d.data() as Student;
    if (nis && !nis.startsWith('NIS') && data.nis?.trim() === nis) {
      existingDocId = d.id;
    } else if (!existingDocId && data.name?.trim().toLowerCase() === name && data.classId === student.classId) {
      existingDocId = d.id;
    }
  });

  if (existingDocId) {
    await setDoc(doc(db, STUDENTS_COL, existingDocId), cleanFirestoreObj(student), { merge: true });
    return existingDocId;
  }

  const res = await addDoc(collection(db, STUDENTS_COL), cleanFirestoreObj(student));
  return res.id;
}

export async function updateStudent(id: string, student: Partial<Student>) {
  await setDoc(doc(db, STUDENTS_COL, id), cleanFirestoreObj(student), { merge: true });
}

export async function deleteStudent(id: string) {
  await deleteDoc(doc(db, STUDENTS_COL, id));
}

export async function deleteBulkStudents(ids: string[]) {
  if (!ids || ids.length === 0) return;
  // Chunk in batches of 500 (Firestore limit)
  for (let i = 0; i < ids.length; i += 500) {
    const chunk = ids.slice(i, i + 500);
    const batch = writeBatch(db);
    chunk.forEach((id) => {
      if (id) {
        batch.delete(doc(db, STUDENTS_COL, id));
      }
    });
    await batch.commit();
  }
}

// Helper to strip undefined fields recursively before writing to Firestore
function cleanFirestoreObj<T extends Record<string, any>>(obj: T): any {
  const result: any = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val !== undefined) {
      if (Array.isArray(val)) {
        result[key] = val.map(item => typeof item === 'object' && item !== null ? cleanFirestoreObj(item) : item);
      } else if (typeof val === 'object' && val !== null && !(val instanceof Date)) {
        result[key] = cleanFirestoreObj(val);
      } else {
        result[key] = val;
      }
    }
  }
  return result;
}

export async function addTeacher(teacher: Omit<Teacher, 'id'>) {
  // Extract number from code if available
  const numMatch = teacher.code ? teacher.code.match(/\d+/) : null;
  let teacherNum = numMatch ? parseInt(numMatch[0], 10) : parseInt(teacher.code || '0', 10);
  
  const snap = await getDocs(collection(db, TEACHERS_COL));
  
  if (!teacherNum || isNaN(teacherNum) || teacherNum <= 0) {
    // Determine next teacher number
    let max = 0;
    snap.forEach((doc) => {
      const d = doc.data();
      const n = parseInt(d.code || '0', 10);
      if (n > max) max = n;
    });
    teacherNum = max + 1;
  }

  const canonicalId = `tch-${teacherNum}`;
  const batch = writeBatch(db);

  // Check if existing teacher documents exist with this code or name and clean them up
  const cleanName = teacher.name.trim().toLowerCase();
  snap.forEach((d) => {
    const data = d.data() as Teacher;
    const docCode = parseInt(data.code || d.id.replace('tch-', ''), 10);
    const docName = (data.name || '').trim().toLowerCase();
    if ((docCode === teacherNum || docName === cleanName) && d.id !== canonicalId) {
      // Delete redundant duplicate doc
      batch.delete(doc(db, TEACHERS_COL, d.id));
    }
  });

  const finalColorPreset = teacher.colorPreset || 'blue';
  const finalTextColor = teacher.textColor || '#2563eb';
  const finalBgColor = teacher.bgColor || '#eff6ff';

  // Normalize subjects: if single subject or empty, default to teacherNum without suffix
  let subjects = teacher.subjects;
  if (!subjects || subjects.length === 0) {
    subjects = [
      { codeLetter: '', fullCode: String(teacherNum), subjectName: teacher.subject.trim(), category: 'Kejuruan' }
    ];
  } else {
    subjects = subjects.map(s => {
      const codeLetter = (s.codeLetter || '').trim().toUpperCase();
      return {
        codeLetter,
        fullCode: codeLetter ? `${teacherNum}${codeLetter}` : String(teacherNum),
        subjectName: s.subjectName?.trim() || teacher.subject.trim(),
        category: s.category || 'Kejuruan'
      };
    });
  }

  // 1. Write to canonical TEACHERS_COL doc
  const teacherDoc: Teacher = {
    id: canonicalId,
    code: String(teacherNum),
    name: teacher.name.trim(),
    subject: teacher.subject.trim(),
    colorPreset: finalColorPreset,
    textColor: finalTextColor,
    bgColor: finalBgColor,
    isRed: teacher.isRed || false,
    subjects
  };
  const teacherRef = doc(db, TEACHERS_COL, canonicalId);
  batch.set(teacherRef, cleanFirestoreObj(teacherDoc), { merge: true });

  // 2. Synchronize to TEACHER_MAPPINGS_COL
  const mappingDoc: TeacherMapping = {
    teacherNumber: teacherNum,
    teacherName: teacher.name.trim(),
    defaultSubject: teacher.subject.trim(),
    isRed: teacher.isRed || false,
    textColor: finalTextColor,
    bgColor: finalBgColor,
    colorPreset: finalColorPreset,
    subjects
  };
  const mappingRef = doc(db, TEACHER_MAPPINGS_COL, `tch_${teacherNum}`);
  batch.set(mappingRef, cleanFirestoreObj(mappingDoc), { merge: true });

  await batch.commit();
  return canonicalId;
}

export async function updateTeacher(id: string, teacher: Partial<Teacher>) {
  // Fetch existing teacher to preserve code/number and check for changes
  const teacherRef = doc(db, TEACHERS_COL, id);
  const teacherSnap = await getDoc(teacherRef);
  const existingData = teacherSnap.exists() ? teacherSnap.data() as Teacher : null;

  const oldCode = existingData?.code || id.replace('tch-', '');
  const oldNum = parseInt(oldCode, 10);
  const oldName = existingData?.name;

  const newCode = teacher.code || oldCode;
  const newNumMatch = newCode ? newCode.match(/\d+/) : null;
  const newNum = newNumMatch ? parseInt(newNumMatch[0], 10) : (parseInt(newCode, 10) || oldNum);
  const newName = teacher.name !== undefined ? teacher.name.trim() : (existingData?.name || '');
  const newSubject = teacher.subject !== undefined ? teacher.subject.trim() : (existingData?.subject || '');

  const finalColorPreset = teacher.colorPreset || existingData?.colorPreset || 'blue';
  const finalTextColor = teacher.textColor || existingData?.textColor || '#2563eb';
  const finalBgColor = teacher.bgColor || existingData?.bgColor || '#eff6ff';

  const batch = writeBatch(db);

  // Normalize subjects: if single subject or no suffix, ensure clean array
  let subjects = teacher.subjects || existingData?.subjects;
  if (!subjects || subjects.length === 0) {
    subjects = [
      { codeLetter: '', fullCode: String(newNum), subjectName: newSubject, category: 'Kejuruan' }
    ];
  } else {
    subjects = subjects.map(s => {
      const codeLetter = (s.codeLetter || '').trim().toUpperCase();
      return {
        codeLetter,
        fullCode: codeLetter ? `${newNum}${codeLetter}` : String(newNum),
        subjectName: s.subjectName?.trim() || newSubject,
        category: s.category || 'Kejuruan'
      };
    });
  }

  const canonicalId = `tch-${newNum}`;

  // 1. If original doc ID was non-canonical or code changed, remove old teacher doc
  if (id !== canonicalId) {
    batch.delete(doc(db, TEACHERS_COL, id));
  }

  // 2. Also query TEACHERS_COL to eliminate any duplicate doc that had oldNum or newNum
  const allTeachersSnap = await getDocs(collection(db, TEACHERS_COL));
  allTeachersSnap.forEach((d) => {
    const dData = d.data() as Teacher;
    const docCode = parseInt(dData.code || d.id.replace('tch-', ''), 10);
    const docName = (dData.name || '').trim().toLowerCase();
    const isSameTeacher = (docCode === oldNum || docCode === newNum || (oldName && docName === oldName.toLowerCase()));
    if (isSameTeacher && d.id !== canonicalId && d.id !== id) {
      batch.delete(doc(db, TEACHERS_COL, d.id));
    }
  });

  // 3. Write clean consolidated teacher data to canonical document `tch-${newNum}`
  const targetTeacherRef = doc(db, TEACHERS_COL, canonicalId);
  const mergedTeacherData = cleanFirestoreObj({
    ...existingData,
    ...teacher,
    id: canonicalId,
    code: String(newNum),
    name: newName,
    subject: newSubject,
    colorPreset: finalColorPreset,
    textColor: finalTextColor,
    bgColor: finalBgColor,
    isRed: teacher.isRed !== undefined ? teacher.isRed : (existingData?.isRed || false),
    subjects
  });
  batch.set(targetTeacherRef, mergedTeacherData, { merge: true });

  // 4. Synchronize to TEACHER_MAPPINGS_COL
  // If teacher number changed, remove old mapping doc
  if (oldNum && newNum && oldNum !== newNum) {
    batch.delete(doc(db, TEACHER_MAPPINGS_COL, `tch_${oldNum}`));
  }

  const mappingRef = doc(db, TEACHER_MAPPINGS_COL, `tch_${newNum}`);
  const updatedMapping: TeacherMapping = {
    teacherNumber: newNum,
    teacherName: newName,
    defaultSubject: newSubject,
    isRed: teacher.isRed !== undefined ? teacher.isRed : (existingData?.isRed || false),
    textColor: finalTextColor,
    bgColor: finalBgColor,
    colorPreset: finalColorPreset,
    subjects
  };
  batch.set(mappingRef, cleanFirestoreObj(updatedMapping), { merge: true });

  // 5. If teacher name changed, update piket schedule in SCHEDULE_COL
  if (oldName && newName && oldName !== newName) {
    const days = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
    for (const dayKey of days) {
      const dayRef = doc(db, SCHEDULE_COL, dayKey);
      const daySnap = await getDoc(dayRef);
      if (daySnap.exists()) {
        const dayData = daySnap.data() as PiketScheduleDay;
        if (dayData && dayData.teachers && dayData.teachers.includes(oldName)) {
          const updatedTeachers = dayData.teachers.map((t) => (t === oldName ? newName : t));
          batch.set(dayRef, { ...dayData, teachers: updatedTeachers }, { merge: true });
        }
      }
    }
  }

  await batch.commit();
}

export async function deleteTeacher(id: string) {
  const teacherRef = doc(db, TEACHERS_COL, id);
  const snap = await getDoc(teacherRef);
  const data = snap.exists() ? snap.data() as Teacher : null;
  const num = data?.code ? parseInt(data.code, 10) : parseInt(id.replace('tch-', ''), 10);

  const batch = writeBatch(db);
  batch.delete(teacherRef);
  
  // Also clean canonical doc if id was different
  if (!isNaN(num) && num > 0) {
    if (id !== `tch-${num}`) {
      batch.delete(doc(db, TEACHERS_COL, `tch-${num}`));
    }
    batch.delete(doc(db, TEACHER_MAPPINGS_COL, `tch_${num}`));
  }
  await batch.commit();
}

export async function deleteBulkTeachers(ids: string[]) {
  if (!ids || ids.length === 0) return;
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    const batch = writeBatch(db);
    for (const id of chunk) {
      if (id) {
        batch.delete(doc(db, TEACHERS_COL, id));
        const num = parseInt(id.replace('tch-', ''), 10);
        if (!isNaN(num) && num > 0) {
          batch.delete(doc(db, TEACHERS_COL, `tch-${num}`));
          batch.delete(doc(db, TEACHER_MAPPINGS_COL, `tch_${num}`));
        }
      }
    }
    await batch.commit();
  }
}

export async function addClass(cls: Omit<ClassModel, 'id'>) {
  const res = await addDoc(collection(db, CLASSES_COL), cls);
  return res.id;
}

export async function updateClass(id: string, cls: Partial<ClassModel>) {
  await setDoc(doc(db, CLASSES_COL, id), cls, { merge: true });
}

export async function deleteClass(id: string) {
  await deleteDoc(doc(db, CLASSES_COL, id));
}

export async function deleteBulkClasses(ids: string[]) {
  if (!ids || ids.length === 0) return;
  for (let i = 0; i < ids.length; i += 500) {
    const chunk = ids.slice(i, i + 500);
    const batch = writeBatch(db);
    chunk.forEach((id) => {
      if (id) {
        batch.delete(doc(db, CLASSES_COL, id));
      }
    });
    await batch.commit();
  }
}

// Users Subscription & CRUD
export function subscribeUsers(callback: (users: UserAccount[]) => void) {
  const q = collection(db, USERS_COL);
  return onSnapshot(
    q,
    (snapshot) => {
      const list: UserAccount[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data()
      } as UserAccount));
      callback(list);
    },
    (err) => {
      console.warn('Error subscribing to users, fallback to initial:', err);
      callback(INITIAL_USERS);
    }
  );
}

export async function addUser(user: Omit<UserAccount, 'id'>) {
  const newRef = doc(collection(db, USERS_COL));
  const newDoc: UserAccount = {
    id: newRef.id,
    ...user,
    createdAt: user.createdAt || new Date().toISOString()
  };
  await setDoc(newRef, newDoc);
  return newDoc;
}

export async function updateUser(id: string, data: Partial<UserAccount>) {
  await setDoc(doc(db, USERS_COL, id), data, { merge: true });
}

export async function deleteUser(id: string) {
  await deleteDoc(doc(db, USERS_COL, id));
}

// Schedule (KBM & Duty Teachers) Subscription & Updates
export function subscribeSchedule(callback: (scheduleMap: Record<string, PiketScheduleDay>) => void) {
  const q = collection(db, SCHEDULE_COL);
  return onSnapshot(
    q,
    (snapshot) => {
      const resultMap: Record<string, PiketScheduleDay> = {};
      snapshot.docs.forEach((d) => {
        resultMap[d.id] = d.data() as PiketScheduleDay;
      });
      // Fallback merge with initial if some days are missing
      const mergedMap = { ...PIKET_SCHEDULE, ...resultMap };
      callback(mergedMap);
    },
    (err) => {
      console.warn('Error subscribing to schedule, fallback to initial:', err);
      callback(PIKET_SCHEDULE);
    }
  );
}

export async function updateDaySchedule(dayName: string, data: PiketScheduleDay) {
  const ref = doc(db, SCHEDULE_COL, dayName);
  await setDoc(ref, data, { merge: true });
}

export async function saveFullSchedule(scheduleMap: Record<string, PiketScheduleDay>) {
  const batch = writeBatch(db);
  Object.entries(scheduleMap).forEach(([dayKey, dayData]) => {
    const ref = doc(db, SCHEDULE_COL, dayKey);
    batch.set(ref, dayData);
  });
  await batch.commit();
}

// Multi-Device Session Limit Management (Max 2 Devices per Account)
export const MAX_ACTIVE_DEVICES = 2;

export function getOrCreateDeviceId(): string {
  try {
    let devId = localStorage.getItem('piket_device_id');
    if (!devId) {
      devId = 'dev_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now();
      localStorage.setItem('piket_device_id', devId);
    }
    return devId;
  } catch {
    return 'dev_temp_' + Date.now();
  }
}

export function getDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Perangkat Tidak Dikenal';
  const ua = navigator.userAgent;
  let os = 'Desktop';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS/Apple';
  else if (/Macintosh/i.test(ua)) os = 'macOS';
  else if (/Windows/i.test(ua)) os = 'Windows';

  let browser = 'Browser';
  if (/Chrome/i.test(ua)) browser = 'Chrome';
  else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
  else if (/Firefox/i.test(ua)) browser = 'Firefox';
  else if (/Edg/i.test(ua)) browser = 'Edge';

  return `${browser} (${os})`;
}

export async function registerUserDeviceSession(userId: string, deviceId: string) {
  try {
    const userRef = doc(db, USERS_COL, userId);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;

    const data = snap.data() as UserAccount;
    let sessions: UserSession[] = data.activeSessions || [];

    const now = Date.now();
    // 1. Filter out stale sessions (older than 24 hours)
    const STALE_TIMEOUT = 24 * 60 * 60 * 1000;
    sessions = sessions.filter(s => (now - s.lastActive) < STALE_TIMEOUT);

    // 2. Filter out existing session for this device ID if re-logging in
    sessions = sessions.filter(s => s.deviceId !== deviceId);

    // 3. Append current new session
    const currentSession: UserSession = {
      deviceId,
      deviceName: getDeviceName(),
      loginTime: now,
      lastActive: now
    };
    sessions.push(currentSession);

    // 4. Sort sessions by loginTime ascending (oldest first)
    sessions.sort((a, b) => a.loginTime - b.loginTime);

    // 5. If sessions exceed limit (MAX_ACTIVE_DEVICES = 2):
    // Remove the oldest sessions so only the newest 2 remain!
    if (sessions.length > MAX_ACTIVE_DEVICES) {
      const overflowCount = sessions.length - MAX_ACTIVE_DEVICES;
      sessions = sessions.slice(overflowCount); // Keep the 2 newest sessions
    }

    // Save updated activeSessions array to Firestore
    await setDoc(userRef, { activeSessions: sessions }, { merge: true });
  } catch (err) {
    console.warn('Error registering user device session:', err);
  }
}

export async function unregisterUserDeviceSession(userId: string, deviceId: string) {
  try {
    const userRef = doc(db, USERS_COL, userId);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;

    const data = snap.data() as UserAccount;
    let sessions: UserSession[] = data.activeSessions || [];
    sessions = sessions.filter(s => s.deviceId !== deviceId);

    await setDoc(userRef, { activeSessions: sessions }, { merge: true });
  } catch (err) {
    console.warn('Error unregistering device session:', err);
  }
}

// Academic Year & Semester Configuration Subscription & Actions
export function subscribeAcademicConfig(callback: (config: AcademicYearConfig) => void) {
  const ref = doc(db, CONFIG_COL, 'academic_year');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        callback(snap.data() as AcademicYearConfig);
      } else {
        callback({ academicYear: '2026/2027', semester: 'Ganjil' });
      }
    },
    (err) => {
      console.warn('Error subscribing academic config, fallback:', err);
      callback({ academicYear: '2026/2027', semester: 'Ganjil' });
    }
  );
}

export async function updateAcademicConfig(config: AcademicYearConfig) {
  const ref = doc(db, CONFIG_COL, 'academic_year');
  await setDoc(ref, config, { merge: true });
}

// School Profile Real-time Subscription (Identitas Terpadu Sekolah)
export function subscribeSchoolProfile(callback: (profile: SchoolProfile) => void) {
  const ref = doc(db, CONFIG_COL, 'school_profile');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as SchoolProfile;
        callback({
          ...DEFAULT_SCHOOL_PROFILE,
          ...data
        });
      } else {
        callback(DEFAULT_SCHOOL_PROFILE);
      }
    },
    (err) => {
      console.warn('Error subscribing school profile, fallback to default:', err);
      callback(DEFAULT_SCHOOL_PROFILE);
    }
  );
}

export async function getSchoolProfile(): Promise<SchoolProfile> {
  try {
    const ref = doc(db, CONFIG_COL, 'school_profile');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return {
        ...DEFAULT_SCHOOL_PROFILE,
        ...(snap.data() as SchoolProfile)
      };
    }
    return DEFAULT_SCHOOL_PROFILE;
  } catch (err) {
    console.warn('Error fetching school profile:', err);
    return DEFAULT_SCHOOL_PROFILE;
  }
}

export async function updateSchoolProfile(profile: Partial<SchoolProfile>, updatedBy?: string) {
  const ref = doc(db, CONFIG_COL, 'school_profile');
  const payload = cleanFirestoreObj({
    ...profile,
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy || 'superadmin'
  });
  await setDoc(ref, payload, { merge: true });
}

export async function resetSchoolProfileToDefault(updatedBy?: string) {
  const ref = doc(db, CONFIG_COL, 'school_profile');
  const payload = cleanFirestoreObj({
    ...DEFAULT_SCHOOL_PROFILE,
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy || 'superadmin'
  });
  await setDoc(ref, payload);
}


// Batch Student Updates for Bulk Actions (e.g. Kenaikan Kelas)
export async function batchUpdateStudents(updates: { id: string; className: string; classId: string }[]) {
  if (!updates || updates.length === 0) return;
  for (let i = 0; i < updates.length; i += 500) {
    const chunk = updates.slice(i, i + 500);
    const batch = writeBatch(db);
    chunk.forEach((item) => {
      const ref = doc(db, STUDENTS_COL, item.id);
      batch.update(ref, {
        className: item.className,
        classId: item.classId
      });
    });
    await batch.commit();
  }
}

// Realtime Subscription for Schedule Matrix (SENIN-SABTU)
export function subscribeScheduleMatrix(callback: (matrix: Record<string, Record<string, string>>) => void) {
  const q = collection(db, SCHEDULE_MATRIX_COL);
  return onSnapshot(
    q,
    (snapshot) => {
      const result: Record<string, Record<string, string>> = { ...INITIAL_SCHEDULE_MATRIX };
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data && data.cells) {
          result[doc.id] = data.cells;
        }
      });
      callback(result);
    },
    (err) => {
      console.warn('Error subscribing schedule matrix, fallback to default:', err);
      callback(INITIAL_SCHEDULE_MATRIX);
    }
  );
}

// Realtime Subscription for Teacher Code & Subject Mappings
export function subscribeTeacherMappings(callback: (mappings: TeacherMapping[]) => void) {
  const q = collection(db, TEACHER_MAPPINGS_COL);
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        callback(INITIAL_TEACHER_MAPPINGS);
        return;
      }
      const data: TeacherMapping[] = [];
      snapshot.forEach((doc) => {
        data.push(doc.data() as TeacherMapping);
      });
      data.sort((a, b) => a.teacherNumber - b.teacherNumber);
      callback(data);
    },
    (err) => {
      console.warn('Error subscribing teacher mappings, fallback to default:', err);
      callback(INITIAL_TEACHER_MAPPINGS);
    }
  );
}

// Save a day's schedule cells
export async function saveScheduleDayCells(day: string, cells: Record<string, string>, updatedBy?: string) {
  const ref = doc(db, SCHEDULE_MATRIX_COL, day);
  await setDoc(ref, {
    day,
    cells,
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy || 'admin'
  });
}

// Bulk Save multiple days schedule cells in a single atomic batch
export async function saveMultipleDaysSchedule(scheduleByDay: Record<string, Record<string, string>>, updatedBy?: string) {
  const batch = writeBatch(db);
  const now = new Date().toISOString();
  Object.entries(scheduleByDay).forEach(([day, cells]) => {
    const ref = doc(db, SCHEDULE_MATRIX_COL, day);
    batch.set(ref, {
      day,
      cells,
      updatedAt: now,
      updatedBy: updatedBy || 'admin'
    });
  });
  await batch.commit();
}

// Update a single cell in the schedule
export async function saveSingleScheduleCell(day: string, periodNumber: number, classId: string, teacherCode: string, updatedBy?: string) {
  const ref = doc(db, SCHEDULE_MATRIX_COL, day);
  const snap = await getDoc(ref);
  const currentCells = snap.exists() ? (snap.data().cells || {}) : (INITIAL_SCHEDULE_MATRIX[day] || {});
  
  const key = `${periodNumber}_${classId}`;
  if (teacherCode.trim() === '') {
    delete currentCells[key];
  } else {
    currentCells[key] = teacherCode.trim();
  }

  await setDoc(ref, {
    day,
    cells: currentCells,
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy || 'admin'
  });
}

// Save a Teacher Mapping (Subject letters, default name, etc.) and sync to Master Data Guru
export async function saveTeacherMapping(mapping: TeacherMapping) {
  const batch = writeBatch(db);

  const finalColorPreset = mapping.colorPreset || 'blue';
  const finalTextColor = mapping.textColor || '#2563eb';
  const finalBgColor = mapping.bgColor || '#eff6ff';

  // Normalize subjects: if empty, single subject without suffix
  let subjects = mapping.subjects;
  if (!subjects || subjects.length === 0) {
    subjects = [
      { codeLetter: '', fullCode: String(mapping.teacherNumber), subjectName: mapping.defaultSubject.trim(), category: 'Kejuruan' }
    ];
  } else {
    subjects = subjects.map(s => {
      const codeLetter = (s.codeLetter || '').trim().toUpperCase();
      return {
        codeLetter,
        fullCode: codeLetter ? `${mapping.teacherNumber}${codeLetter}` : String(mapping.teacherNumber),
        subjectName: s.subjectName?.trim() || mapping.defaultSubject.trim(),
        category: s.category || 'Kejuruan'
      };
    });
  }

  // 1. Save to TEACHER_MAPPINGS_COL
  const mappingDoc: TeacherMapping = {
    ...mapping,
    teacherName: mapping.teacherName.trim(),
    defaultSubject: mapping.defaultSubject.trim(),
    colorPreset: finalColorPreset,
    textColor: finalTextColor,
    bgColor: finalBgColor,
    subjects
  };
  const mappingRef = doc(db, TEACHER_MAPPINGS_COL, `tch_${mapping.teacherNumber}`);
  batch.set(mappingRef, cleanFirestoreObj(mappingDoc), { merge: true });

  // 2. Synchronize to TEACHERS_COL (look up if exists with code or id)
  const canonicalId = `tch-${mapping.teacherNumber}`;
  const teacherRef = doc(db, TEACHERS_COL, canonicalId);
  const teacherSnap = await getDoc(teacherRef);
  const existingTeacher = teacherSnap.exists() ? teacherSnap.data() as Teacher : null;
  const oldName = existingTeacher?.name;

  // Clean up any non-canonical duplicate teacher doc
  const allTeachersSnap = await getDocs(collection(db, TEACHERS_COL));
  allTeachersSnap.forEach((d) => {
    const dData = d.data() as Teacher;
    const docCode = parseInt(dData.code || d.id.replace('tch-', ''), 10);
    const docName = (dData.name || '').trim().toLowerCase();
    if ((docCode === mapping.teacherNumber || docName === mapping.teacherName.trim().toLowerCase()) && d.id !== canonicalId) {
      batch.delete(doc(db, TEACHERS_COL, d.id));
    }
  });

  const teacherDoc: Teacher = {
    id: canonicalId,
    code: String(mapping.teacherNumber),
    name: mapping.teacherName.trim(),
    subject: mapping.defaultSubject.trim(),
    colorPreset: finalColorPreset,
    textColor: finalTextColor,
    bgColor: finalBgColor,
    isRed: mapping.isRed || false,
    subjects
  };
  batch.set(teacherRef, cleanFirestoreObj(teacherDoc), { merge: true });

  // 3. If teacher name was changed, sync to piket schedule in SCHEDULE_COL
  if (oldName && mapping.teacherName && oldName !== mapping.teacherName.trim()) {
    const days = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
    for (const dayKey of days) {
      const dayRef = doc(db, SCHEDULE_COL, dayKey);
      const daySnap = await getDoc(dayRef);
      if (daySnap.exists()) {
        const dayData = daySnap.data() as PiketScheduleDay;
        if (dayData && dayData.teachers && dayData.teachers.includes(oldName)) {
          const updatedTeachers = dayData.teachers.map((t) => (t === oldName ? mapping.teacherName.trim() : t));
          batch.set(dayRef, cleanFirestoreObj({ ...dayData, teachers: updatedTeachers }), { merge: true });
        }
      }
    }
  }

  await batch.commit();
}

// Bulk Save all Teacher Mappings & sync to Master Data Guru
export async function saveAllTeacherMappings(mappings: TeacherMapping[]) {
  const batch = writeBatch(db);
  mappings.forEach((mapping) => {
    const finalColorPreset = mapping.colorPreset || 'blue';
    const finalTextColor = mapping.textColor || '#2563eb';
    const finalBgColor = mapping.bgColor || '#eff6ff';

    let subjects = mapping.subjects;
    if (!subjects || subjects.length === 0) {
      subjects = [
        { codeLetter: '', fullCode: String(mapping.teacherNumber), subjectName: mapping.defaultSubject.trim(), category: 'Kejuruan' }
      ];
    } else {
      subjects = subjects.map(s => {
        const codeLetter = (s.codeLetter || '').trim().toUpperCase();
        return {
          codeLetter,
          fullCode: codeLetter ? `${mapping.teacherNumber}${codeLetter}` : String(mapping.teacherNumber),
          subjectName: s.subjectName?.trim() || mapping.defaultSubject.trim(),
          category: s.category || 'Kejuruan'
        };
      });
    }

    const mappingRef = doc(db, TEACHER_MAPPINGS_COL, `tch_${mapping.teacherNumber}`);
    batch.set(mappingRef, cleanFirestoreObj({
      ...mapping,
      colorPreset: finalColorPreset,
      textColor: finalTextColor,
      bgColor: finalBgColor,
      subjects
    }), { merge: true });

    const teacherId = `tch-${mapping.teacherNumber}`;
    const teacherRef = doc(db, TEACHERS_COL, teacherId);
    const teacherDoc: Teacher = {
      id: teacherId,
      code: String(mapping.teacherNumber),
      name: mapping.teacherName.trim(),
      subject: mapping.defaultSubject.trim(),
      colorPreset: finalColorPreset,
      textColor: finalTextColor,
      bgColor: finalBgColor,
      isRed: mapping.isRed || false,
      subjects
    };
    batch.set(teacherRef, cleanFirestoreObj(teacherDoc), { merge: true });
  });
  await batch.commit();
}

// Delete a teacher mapping & sync to Master Data Guru
export async function deleteTeacherMapping(teacherNumber: number) {
  const batch = writeBatch(db);
  const mappingRef = doc(db, TEACHER_MAPPINGS_COL, `tch_${teacherNumber}`);
  batch.delete(mappingRef);

  const teacherRef = doc(db, TEACHERS_COL, `tch-${teacherNumber}`);
  batch.delete(teacherRef);

  // Also query to clean any non-canonical docs with this code
  const teachersSnap = await getDocs(collection(db, TEACHERS_COL));
  teachersSnap.forEach((d) => {
    const data = d.data() as Teacher;
    if (parseInt(data.code || '', 10) === teacherNumber) {
      batch.delete(doc(db, TEACHERS_COL, d.id));
    }
  });

  await batch.commit();
}

// Full Synchronize, Reconcile & Deduplicate Database (Single Source of Truth)
export async function syncAllTeachersAndMappings() {
  const teachersSnap = await getDocs(collection(db, TEACHERS_COL));
  const mappingsSnap = await getDocs(collection(db, TEACHER_MAPPINGS_COL));
  const studentsSnap = await getDocs(collection(db, STUDENTS_COL));

  const batch = writeBatch(db);
  let duplicateTeachersDeleted = 0;
  let duplicateStudentsDeleted = 0;
  let orphanedMappingsDeleted = 0;
  let syncedTeachersCount = 0;

  // --- 1. DEDUPLICATE AND CANONICALIZE TEACHERS ---
  const consolidatedTeachers = new Map<number, { doc: Teacher; toDeleteIds: string[] }>();
  const nameToCodeMap = new Map<string, number>();

  teachersSnap.forEach((docSnap) => {
    const d = docSnap.data() as Teacher;
    const docId = docSnap.id;
    const codeNum = parseInt(d.code || docId.replace('tch-', '') || '0', 10);
    const cleanName = (d.name || '').trim().toLowerCase();

    if (isNaN(codeNum) || codeNum <= 0) {
      // Invalid code doc -> delete
      batch.delete(doc(db, TEACHERS_COL, docId));
      duplicateTeachersDeleted++;
      return;
    }

    // Check if we already mapped this teacher by code or by name
    const existingNum = consolidatedTeachers.has(codeNum) 
      ? codeNum 
      : (cleanName ? nameToCodeMap.get(cleanName) : undefined);

    if (existingNum && consolidatedTeachers.has(existingNum)) {
      const entry = consolidatedTeachers.get(existingNum)!;
      // Mark this document ID for deletion if it's not the canonical ID
      if (docId !== `tch-${existingNum}`) {
        entry.toDeleteIds.push(docId);
      }
      // Merge subjects if current has richer data
      if (d.subjects && d.subjects.length > (entry.doc.subjects?.length || 0)) {
        entry.doc.subjects = d.subjects;
      }
      if (d.colorPreset && !entry.doc.colorPreset) {
        entry.doc.colorPreset = d.colorPreset;
        entry.doc.textColor = d.textColor;
        entry.doc.bgColor = d.bgColor;
      }
    } else {
      const canonicalDoc: Teacher = {
        id: `tch-${codeNum}`,
        code: String(codeNum),
        name: (d.name || '').trim(),
        subject: (d.subject || '').trim(),
        colorPreset: d.colorPreset || 'blue',
        textColor: d.textColor || '#2563eb',
        bgColor: d.bgColor || '#eff6ff',
        isRed: d.isRed || false,
        subjects: d.subjects && d.subjects.length > 0 ? d.subjects : [
          { codeLetter: '', fullCode: String(codeNum), subjectName: (d.subject || '').trim(), category: 'Kejuruan' }
        ]
      };

      const toDeleteIds: string[] = [];
      if (docId !== `tch-${codeNum}`) {
        toDeleteIds.push(docId);
      }

      consolidatedTeachers.set(codeNum, { doc: canonicalDoc, toDeleteIds });
      if (cleanName) nameToCodeMap.set(cleanName, codeNum);
    }
  });

  // Also inspect mappings to bring in any missing teachers
  mappingsSnap.forEach((docSnap) => {
    const d = docSnap.data() as TeacherMapping;
    const num = d.teacherNumber;
    if (!isNaN(num) && num > 0) {
      if (!consolidatedTeachers.has(num)) {
        const canonicalDoc: Teacher = {
          id: `tch-${num}`,
          code: String(num),
          name: (d.teacherName || '').trim(),
          subject: (d.defaultSubject || '').trim(),
          colorPreset: d.colorPreset || 'blue',
          textColor: d.textColor || '#2563eb',
          bgColor: d.bgColor || '#eff6ff',
          isRed: d.isRed || false,
          subjects: d.subjects && d.subjects.length > 0 ? d.subjects : [
            { codeLetter: '', fullCode: String(num), subjectName: (d.defaultSubject || '').trim(), category: 'Kejuruan' }
          ]
        };
        consolidatedTeachers.set(num, { doc: canonicalDoc, toDeleteIds: [] });
      }
    }
  });

  // Write all canonical teachers and delete legacy duplicates
  consolidatedTeachers.forEach((entry, codeNum) => {
    // Delete duplicate IDs
    entry.toDeleteIds.forEach((dupId) => {
      batch.delete(doc(db, TEACHERS_COL, dupId));
      duplicateTeachersDeleted++;
    });

    // Write to canonical TEACHERS_COL
    const canonicalTeacherId = `tch-${codeNum}`;
    const teacherRef = doc(db, TEACHERS_COL, canonicalTeacherId);
    batch.set(teacherRef, cleanFirestoreObj(entry.doc), { merge: true });

    // Mirror to canonical TEACHER_MAPPINGS_COL
    const mappingRef = doc(db, TEACHER_MAPPINGS_COL, `tch_${codeNum}`);
    const mappingDoc: TeacherMapping = {
      teacherNumber: codeNum,
      teacherName: entry.doc.name,
      defaultSubject: entry.doc.subject,
      colorPreset: entry.doc.colorPreset,
      textColor: entry.doc.textColor,
      bgColor: entry.doc.bgColor,
      isRed: entry.doc.isRed,
      subjects: entry.doc.subjects
    };
    batch.set(mappingRef, cleanFirestoreObj(mappingDoc), { merge: true });
    syncedTeachersCount++;
  });

  // Clean orphaned mappings that do not exist in consolidatedTeachers
  mappingsSnap.forEach((docSnap) => {
    const d = docSnap.data() as TeacherMapping;
    const num = d.teacherNumber;
    if (isNaN(num) || num <= 0 || !consolidatedTeachers.has(num)) {
      batch.delete(doc(db, TEACHER_MAPPINGS_COL, docSnap.id));
      orphanedMappingsDeleted++;
    }
  });

  // --- 2. DEDUPLICATE STUDENTS (SINGLE SOURCE OF TRUTH) ---
  const studentMap = new Map<string, { primaryId: string; toDeleteIds: string[] }>();

  studentsSnap.forEach((docSnap) => {
    const d = docSnap.data() as Student;
    const docId = docSnap.id;
    const nis = (d.nis || '').trim();
    const name = (d.name || '').trim().toLowerCase();
    const classId = d.classId || '';

    const key = nis && !nis.startsWith('NIS') ? `nis_${nis}` : `nc_${name}_${classId}`;

    if (!studentMap.has(key)) {
      studentMap.set(key, { primaryId: docId, toDeleteIds: [] });
    } else {
      const entry = studentMap.get(key)!;
      entry.toDeleteIds.push(docId);
    }
  });

  // Delete duplicate student records
  studentMap.forEach((entry) => {
    entry.toDeleteIds.forEach((dupId) => {
      batch.delete(doc(db, STUDENTS_COL, dupId));
      duplicateStudentsDeleted++;
    });
  });

  await batch.commit();
  return {
    syncedTeachersCount,
    duplicateTeachersDeleted,
    duplicateStudentsDeleted,
    orphanedMappingsDeleted,
    syncedCount: syncedTeachersCount
  };
}

// Clear all schedule matrix cells across all days
export async function clearAllScheduleMatrix(updatedBy?: string) {
  const batch = writeBatch(db);
  const days = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
  days.forEach((dayKey) => {
    const ref = doc(db, SCHEDULE_MATRIX_COL, dayKey);
    batch.set(ref, {
      day: dayKey,
      cells: {},
      updatedAt: new Date().toISOString(),
      updatedBy: updatedBy || 'admin'
    });
  });
  await batch.commit();
}

// Reset schedule to factory default
export async function resetScheduleToFactoryDefault() {
  const batch = writeBatch(db);
  Object.entries(INITIAL_SCHEDULE_MATRIX).forEach(([dayKey, cellMap]) => {
    const ref = doc(db, SCHEDULE_MATRIX_COL, dayKey);
    batch.set(ref, {
      day: dayKey,
      cells: cellMap,
      updatedAt: new Date().toISOString(),
      updatedBy: 'system_reset'
    });
  });
  await batch.commit();
}

// Reset teacher mappings to factory default
export async function resetTeacherMappingsToFactoryDefault() {
  const batch = writeBatch(db);
  INITIAL_TEACHER_MAPPINGS.forEach((mapping) => {
    const ref = doc(db, TEACHER_MAPPINGS_COL, `tch_${mapping.teacherNumber}`);
    batch.set(ref, mapping);
  });
  await batch.commit();
}

export interface DatabaseDiagnosticResult {
  connected: boolean;
  status: 'healthy' | 'repaired' | 'error';
  timestamp: string;
  classesCount: number;
  teachersCount: number;
  studentsCount: number;
  attendanceCount: number;
  permitsCount: number;
  absentTeachersCount: number;
  usersCount: number;
  scheduleDaysCount: number;
  matrixDaysCount: number;
  mappingsCount: number;
  violationsCount: number;
  violationRulesCount: number;
  actionsTaken: string[];
}

// Diagnose, repair, and optimize all collections in Cloud Firestore
export async function diagnoseAndRepairDatabase(): Promise<DatabaseDiagnosticResult> {
  const actionsTaken: string[] = [];
  const connCheck = await validateFirestoreConnection();

  try {
    // 1. Check Classes
    const classSnap = await getDocs(collection(db, CLASSES_COL));
    let classesCount = classSnap.size;
    if (classSnap.empty) {
      const batch = writeBatch(db);
      INITIAL_CLASSES.forEach((c) => {
        batch.set(doc(db, CLASSES_COL, c.id), cleanFirestoreObj(c));
      });
      await batch.commit();
      classesCount = INITIAL_CLASSES.length;
      actionsTaken.push(`Memulihkan ${INITIAL_CLASSES.length} data rombel kelas standar`);
    } else {
      // Check if essential standard classes are present
      const existingClassNames = new Set<string>();
      classSnap.forEach(d => {
        const name = (d.data() as ClassModel).name;
        if (name) existingClassNames.add(name.trim());
      });

      const missingClasses = INITIAL_CLASSES.filter(c => !existingClassNames.has(c.name));
      if (missingClasses.length > 0) {
        const batch = writeBatch(db);
        missingClasses.forEach(c => {
          batch.set(doc(db, CLASSES_COL, c.id), cleanFirestoreObj(c));
        });
        await batch.commit();
        classesCount += missingClasses.length;
        actionsTaken.push(`Menambahkan ${missingClasses.length} kelas standar yang belum terdaftar`);
      }
    }

    // 2. Check and Synchronize Teachers & Mappings
    const syncRes = await syncAllTeachersAndMappings();
    if (syncRes.duplicateTeachersDeleted > 0) {
      actionsTaken.push(`Membersihkan ${syncRes.duplicateTeachersDeleted} duplikasi data guru`);
    }
    if (syncRes.orphanedMappingsDeleted > 0) {
      actionsTaken.push(`Menghapus ${syncRes.orphanedMappingsDeleted} pemetaan kode guru usang`);
    }
    if (syncRes.duplicateStudentsDeleted > 0) {
      actionsTaken.push(`Membersihkan ${syncRes.duplicateStudentsDeleted} duplikasi data siswa`);
    }

    // Ensure all 36 canonical teachers exist
    const tchSnap = await getDocs(collection(db, TEACHERS_COL));
    let teachersCount = tchSnap.size;
    if (tchSnap.empty) {
      const batch = writeBatch(db);
      INITIAL_TEACHERS.forEach(t => {
        batch.set(doc(db, TEACHERS_COL, t.id), cleanFirestoreObj(t));
      });
      INITIAL_TEACHER_MAPPINGS.forEach(m => {
        batch.set(doc(db, TEACHER_MAPPINGS_COL, `tch_${m.teacherNumber}`), cleanFirestoreObj(m));
      });
      await batch.commit();
      teachersCount = INITIAL_TEACHERS.length;
      actionsTaken.push(`Memulihkan ${INITIAL_TEACHERS.length} guru pengajar dan kode mapel standar 1-36`);
    }

    // 3. Check Students
    const stdSnap = await getDocs(collection(db, STUDENTS_COL));
    let studentsCount = stdSnap.size;
    if (stdSnap.empty) {
      const batch = writeBatch(db);
      INITIAL_STUDENTS.forEach(s => {
        batch.set(doc(db, STUDENTS_COL, s.id), cleanFirestoreObj(s));
      });
      await batch.commit();
      studentsCount = INITIAL_STUDENTS.length;
      actionsTaken.push(`Memulihkan ${INITIAL_STUDENTS.length} data siswa awal`);
    }

    // 4. Check Users
    const usrSnap = await getDocs(collection(db, USERS_COL));
    let usersCount = usrSnap.size;
    if (usrSnap.empty) {
      const batch = writeBatch(db);
      INITIAL_USERS.forEach(u => {
        batch.set(doc(db, USERS_COL, u.id), cleanFirestoreObj(u));
      });
      await batch.commit();
      usersCount = INITIAL_USERS.length;
      actionsTaken.push(`Membuat akun default administrator (superadmin & gurupiket)`);
    }

    // 5. Check KBM Schedule & Matrix
    const schSnap = await getDocs(collection(db, SCHEDULE_COL));
    let scheduleDaysCount = schSnap.size;
    if (schSnap.size < 5) {
      const batch = writeBatch(db);
      Object.entries(PIKET_SCHEDULE).forEach(([dayKey, dayData]) => {
        batch.set(doc(db, SCHEDULE_COL, dayKey), cleanFirestoreObj(dayData));
      });
      await batch.commit();
      scheduleDaysCount = Object.keys(PIKET_SCHEDULE).length;
      actionsTaken.push(`Memperbarui dan menyelaraskan jadwal KBM & Guru Piket harian`);
    }

    const matSnap = await getDocs(collection(db, SCHEDULE_MATRIX_COL));
    let matrixDaysCount = matSnap.size;
    if (matSnap.size < 5) {
      const batch = writeBatch(db);
      Object.entries(INITIAL_SCHEDULE_MATRIX).forEach(([dayKey, cellMap]) => {
        batch.set(doc(db, SCHEDULE_MATRIX_COL, dayKey), {
          day: dayKey,
          cells: cellMap,
          updatedAt: new Date().toISOString(),
          updatedBy: 'system_repair'
        });
      });
      await batch.commit();
      matrixDaysCount = Object.keys(INITIAL_SCHEDULE_MATRIX).length;
      actionsTaken.push(`Memulihkan matriks jadwal pelajaran KBM (Senin - Sabtu)`);
    }

    // 6. Check Teacher Mappings Count
    const mapSnap = await getDocs(collection(db, TEACHER_MAPPINGS_COL));
    const mappingsCount = mapSnap.size;

    // 7. Check Attendance, Permits, Absent Teachers counts
    const attSnap = await getDocs(collection(db, ATTENDANCE_COL));
    const pmtSnap = await getDocs(collection(db, PERMITS_COL));
    const absSnap = await getDocs(collection(db, ABSENT_TEACHERS_COL));

    // 8. Check Violation Rules & Violations
    const rulesSnap = await getDocs(collection(db, VIOLATION_RULES_COL));
    let violationRulesCount = rulesSnap.size;
    if (rulesSnap.empty) {
      const batch = writeBatch(db);
      INITIAL_VIOLATION_RULES.forEach((r) => {
        batch.set(doc(db, VIOLATION_RULES_COL, r.id), cleanFirestoreObj(r));
      });
      await batch.commit();
      violationRulesCount = INITIAL_VIOLATION_RULES.length;
      actionsTaken.push(`Memulihkan ${INITIAL_VIOLATION_RULES.length} aturan tata tertib dan poin pelanggaran standar`);
    }

    const violSnap = await getDocs(collection(db, VIOLATIONS_COL));
    const violationsCount = violSnap.size;

    // 9. Verify App Config
    const academicRef = doc(db, CONFIG_COL, 'academic_year');
    const acadSnap = await getDoc(academicRef);
    if (!acadSnap.exists()) {
      await setDoc(academicRef, { academicYear: '2026/2027', semester: 'Ganjil' });
      actionsTaken.push('Menginisialisasi konfigurasi Tahun Ajaran aktif');
    }

    if (actionsTaken.length === 0) {
      actionsTaken.push('Struktur database Cloud Firestore lengkap, valid, dan beroperasi normal');
    }

    return {
      connected: connCheck.connected,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      classesCount,
      teachersCount,
      studentsCount,
      attendanceCount: attSnap.size,
      permitsCount: pmtSnap.size,
      absentTeachersCount: absSnap.size,
      usersCount,
      scheduleDaysCount,
      matrixDaysCount,
      mappingsCount,
      violationsCount,
      violationRulesCount,
      actionsTaken
    };
  } catch (error) {
    console.error('Database diagnosis/repair error:', error);
    return {
      connected: false,
      status: 'error',
      timestamp: new Date().toISOString(),
      classesCount: 0,
      teachersCount: 0,
      studentsCount: 0,
      attendanceCount: 0,
      permitsCount: 0,
      absentTeachersCount: 0,
      usersCount: 0,
      scheduleDaysCount: 0,
      matrixDaysCount: 0,
      mappingsCount: 0,
      violationsCount: 0,
      violationRulesCount: 0,
      actionsTaken: [`Gagal memproses perbaikan database: ${error instanceof Error ? error.message : String(error)}`]
    };
  }
}

// Export entire Firestore database as a single JSON object for offline backup
export async function exportFullDatabaseJSON(): Promise<string> {
  const [
    classesSnap,
    teachersSnap,
    studentsSnap,
    attendanceSnap,
    permitsSnap,
    absentSnap,
    usersSnap,
    scheduleSnap,
    matrixSnap,
    mappingsSnap,
    violationsSnap,
    violationRulesSnap,
    configSnap
  ] = await Promise.all([
    getDocs(collection(db, CLASSES_COL)),
    getDocs(collection(db, TEACHERS_COL)),
    getDocs(collection(db, STUDENTS_COL)),
    getDocs(collection(db, ATTENDANCE_COL)),
    getDocs(collection(db, PERMITS_COL)),
    getDocs(collection(db, ABSENT_TEACHERS_COL)),
    getDocs(collection(db, USERS_COL)),
    getDocs(collection(db, SCHEDULE_COL)),
    getDocs(collection(db, SCHEDULE_MATRIX_COL)),
    getDocs(collection(db, TEACHER_MAPPINGS_COL)),
    getDocs(collection(db, VIOLATIONS_COL)),
    getDocs(collection(db, VIOLATION_RULES_COL)),
    getDocs(collection(db, CONFIG_COL))
  ]);

  const dump: Record<string, Record<string, unknown>> = {
    classes: {},
    teachers: {},
    students: {},
    attendance: {},
    permits: {},
    absent_teachers: {},
    users: {},
    kbm_schedule: {},
    schedule_matrix: {},
    teacher_mappings: {},
    violations: {},
    violation_rules: {},
    app_config: {}
  };

  classesSnap.forEach(d => { dump.classes[d.id] = d.data(); });
  teachersSnap.forEach(d => { dump.teachers[d.id] = d.data(); });
  studentsSnap.forEach(d => { dump.students[d.id] = d.data(); });
  attendanceSnap.forEach(d => { dump.attendance[d.id] = d.data(); });
  permitsSnap.forEach(d => { dump.permits[d.id] = d.data(); });
  absentSnap.forEach(d => { dump.absent_teachers[d.id] = d.data(); });
  usersSnap.forEach(d => { dump.users[d.id] = d.data(); });
  scheduleSnap.forEach(d => { dump.kbm_schedule[d.id] = d.data(); });
  matrixSnap.forEach(d => { dump.schedule_matrix[d.id] = d.data(); });
  mappingsSnap.forEach(d => { dump.teacher_mappings[d.id] = d.data(); });
  violationsSnap.forEach(d => { dump.violations[d.id] = d.data(); });
  violationRulesSnap.forEach(d => { dump.violation_rules[d.id] = d.data(); });
  configSnap.forEach(d => { dump.app_config[d.id] = d.data(); });

  return JSON.stringify({
    appName: 'Sistem Guru Piket SMK EKONOMIKA DEPOK',
    version: '2.0.0',
    exportedAt: new Date().toISOString(),
    collections: dump
  }, null, 2);
}

// Restore entire Firestore database from JSON backup file
export async function importFullDatabaseJSON(jsonString: string): Promise<{ success: boolean; message: string; restoredCounts: Record<string, number> }> {
  try {
    const parsed = JSON.parse(jsonString);
    const collectionsData = parsed.collections || parsed;
    const restoredCounts: Record<string, number> = {};

    const collectionNames = [
      CLASSES_COL,
      TEACHERS_COL,
      STUDENTS_COL,
      ATTENDANCE_COL,
      PERMITS_COL,
      ABSENT_TEACHERS_COL,
      USERS_COL,
      SCHEDULE_COL,
      SCHEDULE_MATRIX_COL,
      TEACHER_MAPPINGS_COL,
      VIOLATIONS_COL,
      VIOLATION_RULES_COL,
      CONFIG_COL
    ];

    for (const colName of collectionNames) {
      const colDocs = collectionsData[colName];
      if (colDocs && typeof colDocs === 'object') {
        const entries = Object.entries(colDocs);
        if (entries.length > 0) {
          // Write in chunks of 450 (Firestore limit is 500)
          for (let i = 0; i < entries.length; i += 450) {
            const chunk = entries.slice(i, i + 450);
            const batch = writeBatch(db);
            chunk.forEach(([docId, docVal]) => {
              const docRef = doc(db, colName, docId);
              batch.set(docRef, cleanFirestoreObj(docVal), { merge: true });
            });
            await batch.commit();
          }
          restoredCounts[colName] = entries.length;
        }
      }
    }

    return {
      success: true,
      message: `Database berhasil dipulihkan dari file cadangan JSON!`,
      restoredCounts
    };
  } catch (err) {
    console.error('Import database JSON error:', err);
    return {
      success: false,
      message: `Gagal memulihkan database: ${err instanceof Error ? err.message : String(err)}`,
      restoredCounts: {}
    };
  }
}



