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
  onSnapshot, 
  deleteDoc, 
  addDoc, 
  query, 
  orderBy,
  writeBatch
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Student, ClassModel, Teacher, ClassAttendanceDoc, KBMPermit, AbsentTeacher, UserAccount, UserSession, PiketScheduleDay, AcademicYearConfig } from '../types';
import { INITIAL_CLASSES, INITIAL_TEACHERS, INITIAL_STUDENTS, PIKET_SCHEDULE } from '../data/initialData';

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
export const CONFIG_COL = 'app_config';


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

// Seed Initial Data if empty (only performed once on system setup)
export async function seedInitialDataIfEmpty() {
  try {
    const seedRef = doc(db, CONFIG_COL, 'initial_seed');
    const seedSnap = await getDoc(seedRef);
    if (seedSnap.exists()) {
      return; // Already seeded previously
    }

    const classSnap = await getDocs(collection(db, CLASSES_COL));
    if (classSnap.empty) {
      console.log('Seeding initial classes...');
      const batch = writeBatch(db);
      INITIAL_CLASSES.forEach((c) => {
        const ref = doc(db, CLASSES_COL, c.id);
        batch.set(ref, c);
      });
      await batch.commit();
    }

    const teacherSnap = await getDocs(collection(db, TEACHERS_COL));
    if (teacherSnap.empty) {
      console.log('Seeding initial teachers...');
      const batch = writeBatch(db);
      INITIAL_TEACHERS.forEach((t) => {
        const ref = doc(db, TEACHERS_COL, t.id);
        batch.set(ref, t);
      });
      await batch.commit();
    }

    const studentSnap = await getDocs(collection(db, STUDENTS_COL));
    if (studentSnap.empty) {
      console.log('Seeding initial students...');
      const batch = writeBatch(db);
      INITIAL_STUDENTS.forEach((s) => {
        const ref = doc(db, STUDENTS_COL, s.id);
        batch.set(ref, s);
      });
      await batch.commit();
    }

    const userSnap = await getDocs(collection(db, USERS_COL));
    if (userSnap.empty) {
      console.log('Seeding initial users...');
      const batch = writeBatch(db);
      INITIAL_USERS.forEach((u) => {
        const ref = doc(db, USERS_COL, u.id);
        batch.set(ref, u);
      });
      await batch.commit();
    }

    const scheduleSnap = await getDocs(collection(db, SCHEDULE_COL));
    if (scheduleSnap.empty) {
      console.log('Seeding initial KBM schedule and piket teachers...');
      const batch = writeBatch(db);
      Object.entries(PIKET_SCHEDULE).forEach(([dayKey, dayData]) => {
        const ref = doc(db, SCHEDULE_COL, dayKey);
        batch.set(ref, dayData);
      });
      await batch.commit();
    }

    // Mark initial seed as complete
    await setDoc(seedRef, { seeded: true, createdAt: new Date().toISOString() });
  } catch (err) {
    console.warn('Auto-seed check error:', err);
  }
}

// Subscribe helper functions for Real-time Sync across devices
export function subscribeClasses(callback: (classes: ClassModel[]) => void) {
  const q = collection(db, CLASSES_COL);
  return onSnapshot(q, (snapshot) => {
    const data: ClassModel[] = [];
    snapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() } as ClassModel);
    });
    // Sort by name
    data.sort((a, b) => a.name.localeCompare(b.name));
    callback(data);
  }, (error) => {
    console.warn('Error subscribing classes:', error);
    callback([]);
  });
}

export function subscribeTeachers(callback: (teachers: Teacher[]) => void) {
  const q = collection(db, TEACHERS_COL);
  return onSnapshot(q, (snapshot) => {
    const data: Teacher[] = [];
    snapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() } as Teacher);
    });
    data.sort((a, b) => a.name.localeCompare(b.name));
    callback(data);
  }, (error) => {
    console.warn('Error subscribing teachers:', error);
    callback([]);
  });
}

export function subscribeStudents(callback: (students: Student[]) => void) {
  const q = collection(db, STUDENTS_COL);
  return onSnapshot(q, (snapshot) => {
    const data: Student[] = [];
    snapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() } as Student);
    });
    data.sort((a, b) => a.name.localeCompare(b.name));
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
  await addDoc(collection(db, PERMITS_COL), {
    ...permit,
    createdAt: new Date().toISOString()
  });
}

export async function updatePermitStatus(id: string, status: 'aktif' | 'selesai', timeIn?: string) {
  const ref = doc(db, PERMITS_COL, id);
  await setDoc(ref, { status, timeIn: timeIn || new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) }, { merge: true });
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
  const res = await addDoc(collection(db, STUDENTS_COL), student);
  return res.id;
}

export async function updateStudent(id: string, student: Partial<Student>) {
  await setDoc(doc(db, STUDENTS_COL, id), student, { merge: true });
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

export async function addTeacher(teacher: Omit<Teacher, 'id'>) {
  const res = await addDoc(collection(db, TEACHERS_COL), teacher);
  return res.id;
}

export async function updateTeacher(id: string, teacher: Partial<Teacher>) {
  await setDoc(doc(db, TEACHERS_COL, id), teacher, { merge: true });
}

export async function deleteTeacher(id: string) {
  await deleteDoc(doc(db, TEACHERS_COL, id));
}

export async function deleteBulkTeachers(ids: string[]) {
  if (!ids || ids.length === 0) return;
  // Chunk in batches of 500 (Firestore limit)
  for (let i = 0; i < ids.length; i += 500) {
    const chunk = ids.slice(i, i + 500);
    const batch = writeBatch(db);
    chunk.forEach((id) => {
      if (id) {
        batch.delete(doc(db, TEACHERS_COL, id));
      }
    });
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


