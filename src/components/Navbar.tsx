import React, { useState, useEffect, useRef } from 'react';
import { 
  Menu,
  X,
  LogOut,
  ChevronDown
} from 'lucide-react';
import { Logo } from './Logo';
import { UserAccount, AcademicYearConfig, SchoolProfile } from '../types';

export type TabType = 
  | 'dashboard' 
  | 'absensi' 
  | 'izin_kbm' 
  | 'rekap_izin_kbm'
  | 'pelanggaran'
  | 'guru_absen'
  | 'rekap_harian' 
  | 'rekap_mingguan'
  | 'rekap_bulanan' 
  | 'rekap_pelanggaran'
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
  schoolProfile?: SchoolProfile;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  activeTab, 
  setActiveTab, 
  isOnline, 
  currentUser, 
  onLogout,
  academicConfig = { academicYear: '2026/2027', semester: 'Ganjil' },
  schoolProfile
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
  const isRekapActive = activeTab === 'rekap_harian' || activeTab === 'rekap_mingguan' || activeTab === 'rekap_bulanan' || activeTab === 'rekap_pelanggaran' || activeTab === 'rekap_izin_kbm';
  const isPengaturanActive = activeTab === 'master_data' || activeTab === 'user_management';

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 shadow-xs relative">
      {/* Top Accent Stripe */}
      <div className="h-1 w-full bg-blue-950" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-[64px] sm:h-18 py-2 sm:py-0 gap-3">
          {/* Logo & School Branding Container */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div 
              onClick={() => handleSelectTab('dashboard')} 
              className="cursor-pointer transition-opacity duration-150 hover:opacity-90"
            >
              <Logo size="md" schoolProfile={schoolProfile} />
            </div>
          </div>

          {/* Right Status Indicator & User Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Academic Year & Semester Indicator Badge */}
            <div className="hidden md:flex items-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-[11px] font-bold border border-slate-200">
              <span>TA {academicConfig.academicYear} • <span className="text-blue-900 font-extrabold">{academicConfig.semester}</span></span>
            </div>

            {/* Real-time Firestore Sync Badge */}
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-900 text-[11px] font-bold border border-emerald-200">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-600 animate-pulse' : 'bg-amber-500'}`} />
              <span>{isOnline ? 'Realtime Firestore' : 'Offline'}</span>
            </div>

            {/* Current User Profile Badge & Logout */}
            {currentUser && (
              <div className="hidden sm:flex items-center gap-2.5 bg-slate-50 border border-slate-200 pl-2.5 pr-1.5 py-1 rounded-lg">
                {/* Role Initials Avatar */}
                <div className={`w-7 h-7 rounded-md flex items-center justify-center font-black text-xs text-white ${
                  currentUser.role === 'superadmin' 
                    ? 'bg-amber-600' 
                    : 'bg-blue-900'
                }`}>
                  {currentUser.name.substring(0, 2).toUpperCase()}
                </div>

                <div className="flex flex-col text-left pr-1">
                  <span className="text-xs font-black text-slate-900 leading-tight">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {currentUser.role === 'superadmin' ? 'Super Admin' : 'Guru Piket'}
                  </span>
                </div>

                <button
                  onClick={handleLogoutClick}
                  className="px-2.5 py-1 bg-white hover:bg-rose-50 text-rose-700 border border-slate-200 hover:border-rose-200 rounded-md font-bold text-xs flex items-center gap-1 transition-all cursor-pointer"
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
              className="md:hidden p-2 rounded-lg text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-slate-900" /> : <Menu className="w-5 h-5 text-slate-900" />}
            </button>
          </div>
        </div>

        {/* Desktop Navigation Links - Refined Typographic Tabs */}
        <nav className="hidden md:flex items-center justify-center gap-1 py-1.5 border-t border-slate-100 text-xs font-bold uppercase tracking-wider">
          {/* 1. Dashboard */}
          <button
            onClick={() => handleSelectTab('dashboard')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-blue-950 text-white font-black'
                : 'text-slate-600 hover:text-blue-950 hover:bg-slate-100'
            }`}
          >
            Dashboard
          </button>

          {/* 2. Absen Guru */}
          <button
            onClick={() => handleSelectTab('guru_absen')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'guru_absen'
                ? 'bg-blue-950 text-white font-black'
                : 'text-slate-600 hover:text-blue-950 hover:bg-slate-100'
            }`}
          >
            Absen Guru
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
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
                isAbsensiActive
                  ? 'bg-blue-950 text-white font-black'
                  : openDropdown === 'absensi'
                  ? 'bg-slate-100 text-blue-950'
                  : 'text-slate-600 hover:text-blue-950 hover:bg-slate-100'
              }`}
            >
              <span>Absensi Siswa</span>
              <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${openDropdown === 'absensi' ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Card */}
            {openDropdown === 'absensi' && (
              <div className="absolute top-full left-0 pt-1 w-52 z-50 animate-in fade-in duration-100">
                <div className="bg-white rounded-lg shadow-lg border border-slate-200 p-1 space-y-0.5 normal-case tracking-normal">
                  <button
                    onClick={() => handleSelectTab('absensi')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'absensi'
                        ? 'bg-blue-950 text-white font-extrabold'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <span>Input Absensi Pagi</span>
                    {activeTab === 'absensi' && <span className="text-[10px] text-amber-400 font-black">Aktif</span>}
                  </button>

                  <button
                    onClick={() => handleSelectTab('izin_kbm')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'izin_kbm'
                        ? 'bg-blue-950 text-white font-extrabold'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <span>Surat Izin KBM Siswa</span>
                    {activeTab === 'izin_kbm' && <span className="text-[10px] text-amber-400 font-black">Aktif</span>}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 4. Pelanggaran & Poin Siswa (Dedicated Menu) */}
          <button
            onClick={() => handleSelectTab('pelanggaran')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pelanggaran'
                ? 'bg-rose-900 text-white font-black shadow-xs'
                : 'text-slate-700 hover:text-rose-900 hover:bg-rose-50'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
            <span>Pelanggaran Siswa</span>
          </button>

          {/* 5. Rekap Dropdown */}
          <div 
            ref={rekapRef}
            className="relative"
            onMouseEnter={() => setOpenDropdown('rekap')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === 'rekap' ? null : 'rekap')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
                isRekapActive
                  ? 'bg-blue-950 text-white font-black'
                  : openDropdown === 'rekap'
                  ? 'bg-slate-100 text-blue-950'
                  : 'text-slate-600 hover:text-blue-950 hover:bg-slate-100'
              }`}
            >
              <span>Rekap Laporan</span>
              <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${openDropdown === 'rekap' ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Card */}
            {openDropdown === 'rekap' && (
              <div className="absolute top-full left-0 pt-1 w-60 z-50 animate-in fade-in duration-100">
                <div className="bg-white rounded-lg shadow-lg border border-slate-200 p-1 space-y-0.5 normal-case tracking-normal">
                  <button
                    onClick={() => handleSelectTab('rekap_harian')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'rekap_harian'
                        ? 'bg-blue-950 text-white font-extrabold'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <span>Rekap Harian Piket</span>
                    {activeTab === 'rekap_harian' && <span className="text-[10px] text-amber-400 font-black">Aktif</span>}
                  </button>

                  <button
                    onClick={() => handleSelectTab('rekap_mingguan')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'rekap_mingguan'
                        ? 'bg-blue-950 text-white font-extrabold'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <span>Rekap Mingguan Siswa</span>
                    {activeTab === 'rekap_mingguan' && <span className="text-[10px] text-amber-400 font-black">Aktif</span>}
                  </button>

                  <button
                    onClick={() => handleSelectTab('rekap_bulanan')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'rekap_bulanan'
                        ? 'bg-blue-950 text-white font-extrabold'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <span>Rekap Bulanan Siswa</span>
                    {activeTab === 'rekap_bulanan' && <span className="text-[10px] text-amber-400 font-black">Aktif</span>}
                  </button>

                  <button
                    onClick={() => handleSelectTab('rekap_izin_kbm')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'rekap_izin_kbm'
                        ? 'bg-blue-950 text-white font-extrabold'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                    }`}
                  >
                    <span>Rekap Izin KBM & Dispen</span>
                    {activeTab === 'rekap_izin_kbm' && <span className="text-[10px] text-amber-400 font-black">Aktif</span>}
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    onClick={() => handleSelectTab('rekap_pelanggaran')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-bold text-left transition-all cursor-pointer ${
                      activeTab === 'rekap_pelanggaran'
                        ? 'bg-rose-900 text-white font-extrabold'
                        : 'text-rose-800 hover:bg-rose-50 hover:text-rose-950'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      <span>Rekap Pelanggaran & Poin</span>
                    </div>
                    {activeTab === 'rekap_pelanggaran' && <span className="text-[10px] text-amber-300 font-black">Aktif</span>}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 5. Kelola Pengaturan Dropdown (Superadmin only) */}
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
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
                  isPengaturanActive
                    ? 'bg-blue-950 text-white font-black'
                    : openDropdown === 'pengaturan'
                    ? 'bg-slate-100 text-blue-950'
                    : 'text-slate-600 hover:text-blue-950 hover:bg-slate-100'
                }`}
              >
                <span>Pengaturan</span>
                <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${openDropdown === 'pengaturan' ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Card */}
              {openDropdown === 'pengaturan' && (
                <div className="absolute top-full right-0 pt-1 w-56 z-50 animate-in fade-in duration-100">
                  <div className="bg-white rounded-lg shadow-lg border border-slate-200 p-1 space-y-0.5 normal-case tracking-normal">
                    <button
                      onClick={() => handleSelectTab('master_data')}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-bold text-left transition-all cursor-pointer ${
                        activeTab === 'master_data'
                          ? 'bg-blue-950 text-white font-extrabold'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                      }`}
                    >
                      <span>Master Database</span>
                      {activeTab === 'master_data' && <span className="text-[10px] text-amber-400 font-black">Aktif</span>}
                    </button>

                    <button
                      onClick={() => handleSelectTab('user_management')}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-bold text-left transition-all cursor-pointer ${
                        activeTab === 'user_management'
                          ? 'bg-blue-950 text-white font-extrabold'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-blue-950'
                      }`}
                    >
                      <span>Manajemen Akun User</span>
                      {activeTab === 'user_management' && <span className="text-[10px] text-amber-400 font-black">Aktif</span>}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. Panduan */}
          <button
            onClick={() => handleSelectTab('panduan')}
            className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'panduan'
                ? 'bg-blue-950 text-white font-black'
                : 'text-slate-600 hover:text-blue-950 hover:bg-slate-100'
            }`}
          >
            Panduan
          </button>
        </nav>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 text-white border-b border-slate-800 px-4 py-4 space-y-3 shadow-xl animate-in slide-in-from-top-2 duration-150">
          {currentUser && (
            <div className="flex items-center justify-between px-3 py-2 bg-slate-800 rounded-lg border border-slate-700 mb-2">
              <div className="flex items-center gap-2.5">
                <div className={`w-7 h-7 rounded-md flex items-center justify-center font-black text-xs text-white ${
                  currentUser.role === 'superadmin' ? 'bg-amber-600' : 'bg-blue-600'
                }`}>
                  {currentUser.name.substring(0, 2).toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-white">{currentUser.name}</span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">
                    {currentUser.role === 'superadmin' ? 'Super Admin' : 'Guru Piket'}
                  </span>
                </div>
              </div>

              <button
                onClick={handleLogoutClick}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-md flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          )}

          <div className="space-y-1 text-xs font-bold">
            <button
              onClick={() => handleSelectTab('dashboard')}
              className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                activeTab === 'dashboard' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
              }`}
            >
              Dashboard
            </button>

            <button
              onClick={() => handleSelectTab('guru_absen')}
              className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                activeTab === 'guru_absen' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
              }`}
            >
              Absen Guru
            </button>

            <button
              onClick={() => handleSelectTab('pelanggaran')}
              className={`w-full text-left px-3 py-2 rounded-md transition-all flex items-center justify-between ${
                activeTab === 'pelanggaran' ? 'bg-rose-600 text-white font-black' : 'text-rose-300 hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-400" />
                <span>Pelanggaran Siswa</span>
              </div>
              <span className="text-[10px] bg-rose-950 text-rose-300 px-1.5 py-0.5 rounded font-mono">Poin & Sanksi</span>
            </button>

            <div className="pt-2 pb-1 border-t border-slate-800">
              <span className="px-3 text-[10px] uppercase text-slate-400 font-extrabold tracking-wider">
                Absensi & Izin
              </span>
              <div className="mt-1 space-y-1">
                <button
                  onClick={() => handleSelectTab('absensi')}
                  className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                    activeTab === 'absensi' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  Absensi Siswa
                </button>
                <button
                  onClick={() => handleSelectTab('izin_kbm')}
                  className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                    activeTab === 'izin_kbm' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  Surat Izin KBM
                </button>
              </div>
            </div>

            <div className="pt-2 pb-1 border-t border-slate-800">
              <span className="px-3 text-[10px] uppercase text-slate-400 font-extrabold tracking-wider">
                Rekap Laporan
              </span>
              <div className="mt-1 space-y-1">
                <button
                  onClick={() => handleSelectTab('rekap_harian')}
                  className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                    activeTab === 'rekap_harian' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  Rekap Harian Piket
                </button>
                <button
                  onClick={() => handleSelectTab('rekap_mingguan')}
                  className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                    activeTab === 'rekap_mingguan' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  Rekap Mingguan Siswa
                </button>
                <button
                  onClick={() => handleSelectTab('rekap_bulanan')}
                  className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                    activeTab === 'rekap_bulanan' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  Rekap Bulanan Siswa
                </button>
                <button
                  onClick={() => handleSelectTab('rekap_izin_kbm')}
                  className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                    activeTab === 'rekap_izin_kbm' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  Rekap Izin KBM & Dispen
                </button>
                <button
                  onClick={() => handleSelectTab('rekap_pelanggaran')}
                  className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                    activeTab === 'rekap_pelanggaran' ? 'bg-rose-600 text-white font-black' : 'text-rose-300 hover:bg-slate-800'
                  }`}
                >
                  Rekap Pelanggaran & Poin Siswa
                </button>
              </div>
            </div>

            {isSuperAdmin && (
              <div className="pt-2 pb-1 border-t border-slate-800">
                <span className="px-3 text-[10px] uppercase text-slate-400 font-extrabold tracking-wider">
                  Pengaturan
                </span>
                <div className="mt-1 space-y-1">
                  <button
                    onClick={() => handleSelectTab('master_data')}
                    className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                      activeTab === 'master_data' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    Master Database
                  </button>
                  <button
                    onClick={() => handleSelectTab('user_management')}
                    className={`w-full text-left px-3 py-2 rounded-md transition-all ${
                      activeTab === 'user_management' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    Manajemen Akun User
                  </button>
                </div>
              </div>
            )}

            <button
              onClick={() => handleSelectTab('panduan')}
              className={`w-full text-left px-3 py-2 rounded-md transition-all border-t border-slate-800 mt-2 ${
                activeTab === 'panduan' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-200 hover:bg-slate-800'
              }`}
            >
              Panduan System
            </button>
          </div>
        </div>
      )}
    </header>
  );
};


