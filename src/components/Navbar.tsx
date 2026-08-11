import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  CalendarCheck, 
  ClipboardCheck, 
  FileCheck2, 
  BarChart3, 
  Database, 
  HelpCircle,
  Wifi,
  Menu,
  X,
  UserCheck,
  ShieldCheck,
  Users,
  UserX,
  LogOut,
  ChevronDown,
  Settings,
  FileSpreadsheet,
  Check,
  Clock,
  Calendar,
  GraduationCap
} from 'lucide-react';
import { Logo } from './Logo';
import { UserAccount, AcademicYearConfig } from '../types';

export type TabType = 
  | 'dashboard' 
  | 'absensi' 
  | 'izin_kbm' 
  | 'guru_absen'
  | 'rekap_harian' 
  | 'rekap_bulanan' 
  | 'master_data' 
  | 'user_management'
  | 'panduan';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  isOnline: boolean;
  currentUser: UserAccount | null;
  onLogout: () => void;
  academicConfig?: AcademicYearConfig;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  activeTab, 
  setActiveTab, 
  isOnline, 
  currentUser, 
  onLogout,
  academicConfig = { academicYear: '2026/2027', semester: 'Ganjil' }
}) => {

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'absensi' | 'rekap' | 'pengaturan' | null>(null);

  const absensiRef = useRef<HTMLDivElement>(null);
  const rekapRef = useRef<HTMLDivElement>(null);
  const pengaturanRef = useRef<HTMLDivElement>(null);

  const isSuperAdmin = currentUser?.role === 'superadmin';

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        absensiRef.current && !absensiRef.current.contains(event.target as Node) &&
        rekapRef.current && !rekapRef.current.contains(event.target as Node) &&
        pengaturanRef.current && !pengaturanRef.current.contains(event.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelectTab = (tab: TabType) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setOpenDropdown(null);
  };

  const handleLogoutClick = () => {
    setMobileMenuOpen(false);
    onLogout();
  };

  const isAbsensiActive = activeTab === 'absensi' || activeTab === 'izin_kbm';
  const isRekapActive = activeTab === 'rekap_harian' || activeTab === 'rekap_bulanan';
  const isPengaturanActive = activeTab === 'master_data' || activeTab === 'user_management';

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-blue-100/90 sticky top-0 z-40 shadow-sm shadow-slate-200/60 relative">
      {/* Top Colorful Accent Line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-blue-950 via-amber-400 to-indigo-950" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-[68px] sm:h-20 py-2 sm:py-0 gap-3">
          {/* Logo & School Branding Container */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="relative group cursor-pointer transition-transform duration-200 hover:scale-[1.02]">
              <Logo size="md" />
            </div>

            {/* Sub-Header Tagline / School Name Badge */}
            <div className="hidden xl:flex flex-col border-l border-slate-200 pl-3.5 py-0.5">
              <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 tracking-tight">
                <GraduationCap className="w-4 h-4 text-amber-500" />
                <span>SMK EKONOMIKA DEPOK</span>
              </div>
              <span className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase">
                Sistem Informasi Guru Piket & Presensi
              </span>
            </div>
          </div>

          {/* Center/Right Status Indicator & User Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Academic Year & Semester Indicator Badge */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-50 text-amber-950 text-xs font-black border border-amber-200 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="text-[11px]">
                TA {academicConfig.academicYear} • <span className="text-purple-900">{academicConfig.semester}</span>
              </span>
            </div>

            {/* Sync Badge */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-emerald-50 text-emerald-950 text-xs font-extrabold border border-emerald-200/80 shadow-2xs">

              <Wifi className={`w-3.5 h-3.5 ${isOnline ? 'text-emerald-600 animate-pulse' : 'text-amber-500'}`} />
              <span className="text-[11px]">{isOnline ? 'Online / Firestore' : 'Offline'}</span>
            </div>

            {/* Current User Profile Badge & Logout (Desktop) */}
            {currentUser && (
              <div className="hidden sm:flex items-center gap-2.5 bg-gradient-to-r from-slate-50 to-blue-50/50 border border-slate-200 pl-3 pr-1.5 py-1.5 rounded-2xl shadow-xs">
                {/* Role Initials Avatar */}
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs text-white shadow-xs ${
                  currentUser.role === 'superadmin' 
                    ? 'bg-gradient-to-br from-amber-500 to-amber-700' 
                    : 'bg-gradient-to-br from-blue-900 to-indigo-900'
                }`}>
                  {currentUser.name.substring(0, 2).toUpperCase()}
                </div>

                <div className="flex flex-col text-left pr-1">
                  <span className="text-xs font-black text-slate-900 leading-tight">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] font-bold flex items-center gap-1">
                    {currentUser.role === 'superadmin' ? (
                      <span className="text-amber-700 font-extrabold flex items-center gap-0.5">
                        <ShieldCheck className="w-3 h-3 text-amber-600" /> Super Admin
                      </span>
                    ) : (
                      <span className="text-indigo-700 font-extrabold flex items-center gap-0.5">
                        <UserCheck className="w-3 h-3 text-indigo-600" /> Guru Piket
                      </span>
                    )}
                  </span>
                </div>

                <button
                  onClick={handleLogoutClick}
                  className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/90 rounded-xl font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-2xs hover:scale-102 active:scale-95"
                  title="Keluar / Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-800 bg-slate-100 hover:bg-blue-100/80 border border-slate-200 cursor-pointer transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6 text-blue-950" /> : <Menu className="w-6 h-6 text-blue-950" />}
            </button>
          </div>
        </div>

        {/* Desktop Navigation Links - Modern Gradient Active Pills */}
        <nav className="hidden md:flex items-center justify-center gap-1.5 py-2 border-t border-slate-100 text-xs lg:text-sm font-extrabold">
          {/* 1. Dashboard */}
          <button
            onClick={() => handleSelectTab('dashboard')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white shadow-md shadow-blue-950/20 font-black'
                : 'text-slate-700 hover:text-blue-950 hover:bg-blue-50/90'
            }`}
          >
            <LayoutDashboard className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-amber-400' : 'text-slate-500'}`} />
            <span>Dashboard</span>
          </button>

          {/* 2. Absen Guru (Moved right after Dashboard) */}
          <button
            onClick={() => handleSelectTab('guru_absen')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'guru_absen'
                ? 'bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white shadow-md shadow-blue-950/20 font-black'
                : 'text-slate-700 hover:text-blue-950 hover:bg-blue-50/90'
            }`}
          >
            <UserX className={`w-4 h-4 ${activeTab === 'guru_absen' ? 'text-amber-400' : 'text-slate-500'}`} />
            <span>Absen Guru</span>
          </button>

          {/* 3. Absensi Dropdown */}
          <div 
            ref={absensiRef}
            className="relative"
            onMouseEnter={() => setOpenDropdown('absensi')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === 'absensi' ? null : 'absensi')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                isAbsensiActive
                  ? 'bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white shadow-md shadow-blue-950/20 font-black'
                  : openDropdown === 'absensi'
                  ? 'bg-blue-100/70 text-blue-950'
                  : 'text-slate-700 hover:text-blue-950 hover:bg-blue-50/90'
              }`}
            >
              <ClipboardCheck className={`w-4 h-4 ${isAbsensiActive ? 'text-amber-400' : 'text-slate-500'}`} />
              <span>Absensi Siswa</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${openDropdown === 'absensi' ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Card */}
            {openDropdown === 'absensi' && (
              <div className="absolute top-full left-0 pt-1.5 w-56 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="bg-white rounded-2xl shadow-xl border border-blue-100 p-1.5 space-y-1">
                  <button
                    onClick={() => handleSelectTab('absensi')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'absensi'
                        ? 'bg-blue-950 text-white font-extrabold shadow-sm'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <ClipboardCheck className={`w-4 h-4 ${activeTab === 'absensi' ? 'text-amber-400' : 'text-blue-600'}`} />
                      <span>Absensi Siswa</span>
                    </div>
                    {activeTab === 'absensi' && <Check className="w-4 h-4 text-amber-400" />}
                  </button>

                  <button
                    onClick={() => handleSelectTab('izin_kbm')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'izin_kbm'
                        ? 'bg-blue-950 text-white font-extrabold shadow-sm'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <FileCheck2 className={`w-4 h-4 ${activeTab === 'izin_kbm' ? 'text-amber-400' : 'text-indigo-600'}`} />
                      <span>Surat Izin KBM</span>
                    </div>
                    {activeTab === 'izin_kbm' && <Check className="w-4 h-4 text-amber-400" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 4. Rekap Dropdown */}
          <div 
            ref={rekapRef}
            className="relative"
            onMouseEnter={() => setOpenDropdown('rekap')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === 'rekap' ? null : 'rekap')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                isRekapActive
                  ? 'bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white shadow-md shadow-blue-950/20 font-black'
                  : openDropdown === 'rekap'
                  ? 'bg-blue-100/70 text-blue-950'
                  : 'text-slate-700 hover:text-blue-950 hover:bg-blue-50/90'
              }`}
            >
              <FileSpreadsheet className={`w-4 h-4 ${isRekapActive ? 'text-amber-400' : 'text-slate-500'}`} />
              <span>Rekap Laporan</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${openDropdown === 'rekap' ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Card */}
            {openDropdown === 'rekap' && (
              <div className="absolute top-full left-0 pt-1.5 w-56 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="bg-white rounded-2xl shadow-xl border border-blue-100 p-1.5 space-y-1">
                  <button
                    onClick={() => handleSelectTab('rekap_harian')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'rekap_harian'
                        ? 'bg-blue-950 text-white font-extrabold shadow-sm'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <CalendarCheck className={`w-4 h-4 ${activeTab === 'rekap_harian' ? 'text-amber-400' : 'text-blue-600'}`} />
                      <span>Rekap Harian Piket</span>
                    </div>
                    {activeTab === 'rekap_harian' && <Check className="w-4 h-4 text-amber-400" />}
                  </button>

                  <button
                    onClick={() => handleSelectTab('rekap_bulanan')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'rekap_bulanan'
                        ? 'bg-blue-950 text-white font-extrabold shadow-sm'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <BarChart3 className={`w-4 h-4 ${activeTab === 'rekap_bulanan' ? 'text-amber-400' : 'text-indigo-600'}`} />
                      <span>Rekap Bulanan</span>
                    </div>
                    {activeTab === 'rekap_bulanan' && <Check className="w-4 h-4 text-amber-400" />}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 6. Kelola Pengaturan Dropdown (Superadmin only) */}
          {isSuperAdmin && (
            <div 
              ref={pengaturanRef}
              className="relative"
              onMouseEnter={() => setOpenDropdown('pengaturan')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'pengaturan' ? null : 'pengaturan')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  isPengaturanActive
                    ? 'bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white shadow-md shadow-blue-950/20 font-black'
                    : openDropdown === 'pengaturan'
                    ? 'bg-blue-100/70 text-blue-950'
                    : 'text-slate-700 hover:text-blue-950 hover:bg-blue-50/90'
                }`}
              >
                <Settings className={`w-4 h-4 ${isPengaturanActive ? 'text-amber-400' : 'text-slate-500'}`} />
                <span>Kelola Pengaturan</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${openDropdown === 'pengaturan' ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Card */}
              {openDropdown === 'pengaturan' && (
                <div className="absolute top-full right-0 pt-1.5 w-60 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="bg-white rounded-2xl shadow-xl border border-blue-100 p-1.5 space-y-1">
                    <button
                      onClick={() => handleSelectTab('master_data')}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer ${
                        activeTab === 'master_data'
                          ? 'bg-blue-950 text-white font-extrabold shadow-sm'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Database className={`w-4 h-4 ${activeTab === 'master_data' ? 'text-amber-400' : 'text-blue-600'}`} />
                        <span>Kelola Database</span>
                      </div>
                      {activeTab === 'master_data' && <Check className="w-4 h-4 text-amber-400" />}
                    </button>

                    <button
                      onClick={() => handleSelectTab('user_management')}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer ${
                        activeTab === 'user_management'
                          ? 'bg-blue-950 text-white font-extrabold shadow-sm'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Users className={`w-4 h-4 ${activeTab === 'user_management' ? 'text-amber-400' : 'text-indigo-600'}`} />
                        <span>Kelola Pengguna System</span>
                      </div>
                      {activeTab === 'user_management' && <Check className="w-4 h-4 text-amber-400" />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 7. Panduan */}
          <button
            onClick={() => handleSelectTab('panduan')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'panduan'
                ? 'bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white shadow-md shadow-blue-950/20 font-black'
                : 'text-slate-700 hover:text-blue-950 hover:bg-blue-50/90'
            }`}
          >
            <HelpCircle className={`w-4 h-4 ${activeTab === 'panduan' ? 'text-amber-400' : 'text-slate-500'}`} />
            <span>Panduan</span>
          </button>
        </nav>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-gradient-to-b from-blue-950 via-blue-900 to-indigo-950 text-white border-b border-blue-800 px-4 py-4 space-y-3 shadow-2xl animate-in slide-in-from-top-2 duration-200">
          {currentUser && (
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-white/10 rounded-2xl border border-white/15 mb-2">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs text-white ${
                  currentUser.role === 'superadmin' ? 'bg-amber-500' : 'bg-blue-600'
                }`}>
                  {currentUser.name.substring(0, 2).toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold text-white">{currentUser.name}</span>
                  <span className="text-[10px] text-amber-300 font-extrabold uppercase">
                    Role: {currentUser.role === 'superadmin' ? 'Super Admin' : 'Guru Piket'}
                  </span>
                </div>
              </div>

              <button
                onClick={handleLogoutClick}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          )}

          <div className="space-y-1">
            <button
              onClick={() => handleSelectTab('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'dashboard' ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'text-blue-100 hover:bg-blue-900/80 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4.5 h-4.5" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => handleSelectTab('guru_absen')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'guru_absen' ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'text-blue-100 hover:bg-blue-900/80 hover:text-white'
              }`}
            >
              <UserX className="w-4.5 h-4.5" />
              <span>Absen Guru</span>
            </button>

            {/* Absensi Section */}
            <div className="pt-2 pb-1 border-t border-blue-800/60 mt-1">
              <span className="px-3 text-[10px] font-extrabold uppercase text-amber-300 tracking-wider">
                Absensi & Izin KBM
              </span>
              <div className="mt-1 space-y-1">
                <button
                  onClick={() => handleSelectTab('absensi')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeTab === 'absensi' ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'text-blue-100 hover:bg-blue-900/80 hover:text-white'
                  }`}
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>Absensi Siswa</span>
                </button>

                <button
                  onClick={() => handleSelectTab('izin_kbm')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeTab === 'izin_kbm' ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'text-blue-100 hover:bg-blue-900/80 hover:text-white'
                  }`}
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>Surat Izin KBM</span>
                </button>
              </div>
            </div>

            {/* Rekap Section */}
            <div className="pt-2 pb-1 border-t border-blue-800/60 mt-1">
              <span className="px-3 text-[10px] font-extrabold uppercase text-amber-300 tracking-wider">
                Laporan & Rekap
              </span>
              <div className="mt-1 space-y-1">
                <button
                  onClick={() => handleSelectTab('rekap_harian')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeTab === 'rekap_harian' ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'text-blue-100 hover:bg-blue-900/80 hover:text-white'
                  }`}
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>Rekap Harian Piket</span>
                </button>
                <button
                  onClick={() => handleSelectTab('rekap_bulanan')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeTab === 'rekap_bulanan' ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'text-blue-100 hover:bg-blue-900/80 hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Rekap Bulanan</span>
                </button>
              </div>
            </div>

            {/* Pengaturan Section */}
            {isSuperAdmin && (
              <div className="pt-2 pb-1 border-t border-blue-800/60">
                <span className="px-3 text-[10px] font-extrabold uppercase text-amber-300 tracking-wider">
                  Kelola Pengaturan
                </span>
                <div className="mt-1 space-y-1">
                  <button
                    onClick={() => handleSelectTab('master_data')}
                    className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                      activeTab === 'master_data' ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'text-blue-100 hover:bg-blue-900/80 hover:text-white'
                    }`}
                  >
                    <Database className="w-4 h-4" />
                    <span>Kelola Database</span>
                  </button>
                  <button
                    onClick={() => handleSelectTab('user_management')}
                    className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                      activeTab === 'user_management' ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'text-blue-100 hover:bg-blue-900/80 hover:text-white'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Kelola Pengguna</span>
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={() => handleSelectTab('panduan')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all border-t border-blue-800/60 mt-2 ${
                activeTab === 'panduan' ? 'bg-amber-400 text-slate-950 font-black shadow-md' : 'text-blue-100 hover:bg-blue-900/80 hover:text-white'
              }`}
            >
              <HelpCircle className="w-4.5 h-4.5" />
              <span>Panduan System</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

