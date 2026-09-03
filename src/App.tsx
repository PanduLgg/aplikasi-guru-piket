import React, { useState, useEffect, useRef } from 'react';
import { Navbar, TabType } from './components/Navbar';
import { Footer } from './components/Footer';
import { DashboardView } from './components/DashboardView';
import { RekapHarianView } from './components/RekapHarianView';
import { AbsensiView } from './components/AbsensiView';
import { IzinKBMView } from './components/IzinKBMView';
import { GuruAbsenView } from './components/GuruAbsenView';
import { RekapMingguanView } from './components/RekapMingguanView';
import { RekapBulananView } from './components/RekapBulananView';
import { PelanggaranView } from './components/PelanggaranView';
import { RekapPelanggaranView } from './components/RekapPelanggaranView';
import { MasterDataView } from './components/MasterDataView';
import { UserManagementView } from './components/UserManagementView';
import { PanduanView } from './components/PanduanView';
import { LoginPage } from './components/LoginPage';
import { Loader2, LogOut, Clock } from 'lucide-react';

import { 
  Student, 
  ClassModel, 
  Teacher, 
  ClassAttendanceDoc, 
  KBMPermit, 
  AbsentTeacher, 
  UserAccount, 
  PiketScheduleDay, 
  AcademicYearConfig, 
  TeacherMapping,
  StudentViolationRecord,
  ViolationRule,
  SchoolProfile,
  DEFAULT_SCHOOL_PROFILE
} from './types';
import { PIKET_SCHEDULE } from './data/initialData';
import { INITIAL_TEACHER_MAPPINGS, INITIAL_SCHEDULE_MATRIX } from './data/scheduleInitialData';
import { 
  seedInitialDataIfEmpty,
  subscribeClasses,
  subscribeTeachers,
  subscribeStudents,
  subscribeAttendance,
  subscribePermits,
  subscribeAbsentTeachers,
  subscribeUsers,
  subscribeSchedule,
  subscribeAcademicConfig,
  subscribeScheduleMatrix,
  subscribeTeacherMappings,
  subscribeViolations,
  subscribeViolationRules,
  subscribeSchoolProfile,
  getOrCreateDeviceId,
  registerUserDeviceSession,
  unregisterUserDeviceSession
} from './lib/firebase';


const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 Menit batas tidak ada aktivitas (Session Timeout)

export function App() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [targetClassForAbsensi, setTargetClassForAbsensi] = useState<string | undefined>(undefined);
  const [targetDateForAbsensi, setTargetDateForAbsensi] = useState<string | undefined>(undefined);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // Authentication & Session State
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [sessionExpiredMsg, setSessionExpiredMsg] = useState<string>('');
  
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const saved = localStorage.getItem('piket_user');
      const lastActive = localStorage.getItem('piket_session_last_active');
      
      if (saved && lastActive) {
        const timeDiff = Date.now() - parseInt(lastActive, 10);
        if (timeDiff > INACTIVITY_TIMEOUT_MS) {
          // Session expired on initial load
          localStorage.removeItem('piket_user');
          localStorage.removeItem('piket_session_last_active');
          return null;
        }
      }
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Track active user in ref to prevent closure race conditions
  const currentUserRef = useRef<UserAccount | null>(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  // Track last active timestamp
  const lastActiveRef = useRef<number>(Date.now());

  // Firestore collections state
  const [classes, setClasses] = useState<ClassModel[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<ClassAttendanceDoc[]>([]);
  const [permits, setPermits] = useState<KBMPermit[]>([]);
  const [absentTeachers, setAbsentTeachers] = useState<AbsentTeacher[]>([]);
  const [piketSchedule, setPiketSchedule] = useState<Record<string, PiketScheduleDay>>(PIKET_SCHEDULE);
  const [academicConfig, setAcademicConfig] = useState<AcademicYearConfig>({ academicYear: '2026/2027', semester: 'Ganjil' });
  const [scheduleMatrix, setScheduleMatrix] = useState<Record<string, Record<string, string>>>(INITIAL_SCHEDULE_MATRIX);
  const [teacherMappings, setTeacherMappings] = useState<TeacherMapping[]>(INITIAL_TEACHER_MAPPINGS);
  const [violations, setViolations] = useState<StudentViolationRecord[]>([]);
  const [violationRules, setViolationRules] = useState<ViolationRule[]>([]);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile>(DEFAULT_SCHOOL_PROFILE);


  // Update session active time
  const refreshUserActivity = () => {
    lastActiveRef.current = Date.now();
    if (currentUserRef.current) {
      localStorage.setItem('piket_session_last_active', Date.now().toString());
    }
  };

  useEffect(() => {
    // Check network status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Track user activity for session timeout
    const activityEvents = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    const handleUserActivity = () => refreshUserActivity();
    
    activityEvents.forEach((evt) => {
      window.addEventListener(evt, handleUserActivity);
    });

    // Inactivity Session Check Timer (every 15 seconds)
    const sessionInterval = setInterval(() => {
      const activeUser = currentUserRef.current;
      if (activeUser) {
        const inactiveDuration = Date.now() - lastActiveRef.current;
        if (inactiveDuration >= INACTIVITY_TIMEOUT_MS) {
          // Session Expired due to Inactivity
          currentUserRef.current = null;
          setCurrentUser(null);
          localStorage.removeItem('piket_user');
          localStorage.removeItem('piket_session_last_active');
          setSessionExpiredMsg('Sesi Anda telah berakhir otomatis demi keamanan karena tidak ada aktivitas selama 30 menit.');
        }
      }
    }, 15000);

    // Seed database if empty
    seedInitialDataIfEmpty();

    // Ensure session registration for currently logged in device
    if (currentUserRef.current) {
      const devId = getOrCreateDeviceId();
      registerUserDeviceSession(currentUserRef.current.id, devId);
    }

    // Subscribe to real-time Firestore updates
    const unsubUsers = subscribeUsers((data) => {
      setUsers(data);
      // Sync currentUser if updated in DB (only if user is actively logged in)
      const activeUser = currentUserRef.current;
      if (activeUser) {
        const match = data.find((u) => u.id === activeUser.id);
        if (match) {
          // Check multi-device session limit (Max 2 Devices)
          const devId = getOrCreateDeviceId();
          if (match.activeSessions && Array.isArray(match.activeSessions)) {
            const isDeviceActive = match.activeSessions.some((s) => s.deviceId === devId);
            if (!isDeviceActive) {
              // This device was evicted because another device logged in exceeding the 2-device limit!
              currentUserRef.current = null;
              setCurrentUser(null);
              localStorage.removeItem('piket_user');
              localStorage.removeItem('piket_session_last_active');
              setSessionExpiredMsg('Sesi Anda telah terkeluar (logout) otomatis karena batas maksimum 2 perangkat terlampaui. Perangkat dengan sesi paling lama telah dikeluarkan.');
              return;
            }
          }

          currentUserRef.current = match;
          setCurrentUser(match);
          localStorage.setItem('piket_user', JSON.stringify(match));
        }
      }
    });
    const unsubClasses = subscribeClasses((data) => setClasses(data));
    const unsubTeachers = subscribeTeachers((data) => setTeachers(data));
    const unsubStudents = subscribeStudents((data) => setStudents(data));
    const unsubAttendance = subscribeAttendance((data) => setAttendance(data));
    const unsubPermits = subscribePermits((data) => setPermits(data));
    const unsubAbsentTeachers = subscribeAbsentTeachers((data) => setAbsentTeachers(data));
    const unsubSchedule = subscribeSchedule((data) => setPiketSchedule(data));
    const unsubAcademic = subscribeAcademicConfig((config) => setAcademicConfig(config));
    const unsubScheduleMatrix = subscribeScheduleMatrix((data) => setScheduleMatrix(data));
    const unsubTeacherMappings = subscribeTeacherMappings((data) => setTeacherMappings(data));
    const unsubViolations = subscribeViolations((data) => setViolations(data));
    const unsubViolationRules = subscribeViolationRules((data) => setViolationRules(data));
    const unsubSchoolProfile = subscribeSchoolProfile((profile) => setSchoolProfile(profile));

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity);
      });
      clearInterval(sessionInterval);
      unsubUsers();
      unsubClasses();
      unsubTeachers();
      unsubStudents();
      unsubAttendance();
      unsubPermits();
      unsubAbsentTeachers();
      unsubSchedule();
      unsubAcademic();
      unsubScheduleMatrix();
      unsubTeacherMappings();
      unsubViolations();
      unsubViolationRules();
      unsubSchoolProfile();
    };

  }, []);

  // Prevent browser history navigation back/forward out of auth boundary
  useEffect(() => {
    if (currentUser) {
      window.history.pushState({ auth: true }, '', window.location.href);
    } else {
      window.history.replaceState({ auth: false }, '', window.location.href);
    }
  }, [currentUser]);

  useEffect(() => {
    const handlePopState = () => {
      if (currentUserRef.current) {
        // If logged in, block browser back button to login page
        window.history.pushState({ auth: true }, '', window.location.href);
      } else {
        // If logged out, block browser forward/back button to dashboard
        window.history.pushState({ auth: false }, '', window.location.href);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const handleLogin = async (user: UserAccount) => {
    const now = Date.now();
    const devId = getOrCreateDeviceId();

    // Register current device session & enforce MAX 2 devices limit
    await registerUserDeviceSession(user.id, devId);

    currentUserRef.current = user;
    setCurrentUser(user);
    setSessionExpiredMsg('');
    lastActiveRef.current = now;
    localStorage.setItem('piket_user', JSON.stringify(user));
    localStorage.setItem('piket_session_last_active', now.toString());
    setActiveTab('dashboard');
    window.history.pushState({ auth: true }, '', window.location.href);
  };

  const handleLogout = () => {
    const activeUser = currentUserRef.current;
    const devId = getOrCreateDeviceId();
    if (activeUser) {
      unregisterUserDeviceSession(activeUser.id, devId);
    }

    // Immediately invalidate localStorage and ref so sync listeners cannot restore session
    localStorage.removeItem('piket_user');
    localStorage.removeItem('piket_session_last_active');
    currentUserRef.current = null;
    setIsLoggingOut(true);
    window.history.replaceState({ auth: false }, '', window.location.href);

    // Show processing animation then redirect to login screen
    setTimeout(() => {
      setCurrentUser(null);
      setIsLoggingOut(false);
      setActiveTab('dashboard');
    }, 800);
  };

  const handleNavigateToAbsensi = (tab: TabType, targetClassId?: string, targetDate?: string) => {
    setActiveTab(tab);
    if (targetClassId) {
      setTargetClassForAbsensi(targetClassId);
    }
    if (targetDate) {
      setTargetDateForAbsensi(targetDate);
    }
  };

  // If not logged in, render LoginPage landing
  if (!currentUser) {
    return (
      <>
        {sessionExpiredMsg && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4">
            <div className="bg-amber-50 border border-amber-300 text-amber-950 p-3.5 rounded-xl shadow-lg text-xs font-bold flex items-center justify-between gap-3 animate-bounce">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                <span>{sessionExpiredMsg}</span>
              </div>
              <button 
                onClick={() => setSessionExpiredMsg('')}
                className="text-amber-800 hover:text-amber-950 underline shrink-0 cursor-pointer text-[11px]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
        <LoginPage users={users} onLogin={handleLogin} schoolProfile={schoolProfile} />
      </>
    );
  }

  // Role Restriction Guard: if guru_piket attempts to view superadmin tabs, fallback to dashboard
  const isSuperAdmin = currentUser.role === 'superadmin';
  const effectiveTab = (!isSuperAdmin && (activeTab === 'master_data' || activeTab === 'user_management')) 
    ? 'dashboard' 
    : activeTab;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900 antialiased selection:bg-purple-900 selection:text-white relative">
      {/* Logout Processing Modal / Screen Overlay */}
      {isLoggingOut && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
          <div className="bg-white p-8 rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full space-y-4">
            <div className="mx-auto w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center border border-rose-200 animate-pulse">
              <LogOut className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-900">Mengakhiri Sesi</h3>
              <p className="text-xs font-bold text-slate-600 flex items-center justify-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-900" />
                <span>Kembali ke Halaman Login...</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top Header Navbar */}
      <Navbar 
        activeTab={effectiveTab} 
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setTargetClassForAbsensi(undefined);
        }} 
        isOnline={isOnline}
        currentUser={currentUser}
        onLogout={handleLogout}
        academicConfig={academicConfig}
        schoolProfile={schoolProfile}
      />


      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {effectiveTab === 'dashboard' && (
          <DashboardView
            students={students}
            classes={classes}
            attendance={attendance}
            permits={permits}
            absentTeachers={absentTeachers}
            piketSchedule={piketSchedule}
            setActiveTab={(tab) => setActiveTab(tab)}
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'rekap_harian' && (
          <RekapHarianView
            students={students}
            classes={classes}
            teachers={teachers}
            attendance={attendance}
            permits={permits}
            absentTeachers={absentTeachers}
            piketSchedule={piketSchedule}
            currentUser={currentUser}
            setActiveTab={handleNavigateToAbsensi}
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'absensi' && (
          <AbsensiView
            students={students}
            classes={classes}
            teachers={teachers}
            attendance={attendance}
            absentTeachers={absentTeachers}
            initialSelectedClassId={targetClassForAbsensi}
            initialSelectedDate={targetDateForAbsensi}
            currentUser={currentUser}
            piketSchedule={piketSchedule}
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'izin_kbm' && (
          <IzinKBMView
            students={students}
            classes={classes}
            permits={permits}
            currentUser={currentUser}
            initialSubTab="surat_izin"
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'rekap_izin_kbm' && (
          <IzinKBMView
            students={students}
            classes={classes}
            permits={permits}
            currentUser={currentUser}
            initialSubTab="rekap_izin"
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'guru_absen' && (
          <GuruAbsenView
            teachers={teachers}
            classes={classes}
            absentTeachers={absentTeachers}
            currentUser={currentUser}
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'rekap_mingguan' && (
          <RekapMingguanView
            students={students}
            classes={classes}
            teachers={teachers}
            attendance={attendance}
            permits={permits}
            absentTeachers={absentTeachers}
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'rekap_bulanan' && (
          <RekapBulananView
            students={students}
            classes={classes}
            teachers={teachers}
            attendance={attendance}
            permits={permits}
            absentTeachers={absentTeachers}
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'pelanggaran' && (
          <PelanggaranView
            students={students}
            classes={classes}
            violationRules={violationRules}
            violations={violations}
            currentUser={currentUser}
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'rekap_pelanggaran' && (
          <RekapPelanggaranView
            students={students}
            classes={classes}
            violationRules={violationRules}
            violations={violations}
            academicConfig={academicConfig}
            schoolProfile={schoolProfile}
          />
        )}

        {effectiveTab === 'master_data' && isSuperAdmin && (
          <MasterDataView
            students={students}
            classes={classes}
            teachers={teachers}
            violationRules={violationRules}
            piketSchedule={piketSchedule}
            academicConfig={academicConfig}
            teacherMappings={teacherMappings}
            schoolProfile={schoolProfile}
          />
        )}


        {effectiveTab === 'user_management' && isSuperAdmin && (
          <UserManagementView
            users={users}
            currentUser={currentUser}
          />
        )}

        {effectiveTab === 'panduan' && <PanduanView />}
      </main>

      {/* Footer */}
      <Footer schoolProfile={schoolProfile} />
    </div>
  );
}

export default App;
