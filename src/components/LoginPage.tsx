import React, { useState, useEffect } from 'react';
import { UserAccount, SchoolProfile } from '../types';
import { Logo } from './Logo';
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Building2
} from 'lucide-react';

interface LoginPageProps {
  users: UserAccount[];
  onLogin: (user: UserAccount) => void;
  schoolProfile?: SchoolProfile;
}

export const LoginPage: React.FC<LoginPageProps> = ({ users, onLogin, schoolProfile }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [currentTime, setCurrentTime] = useState<string>('');

  const schoolName = schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK';
  const appTitle = schoolProfile?.appTitle || 'Sistem Guru Piket & Presensi';

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = { 
        weekday: 'long', 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      };
      setCurrentTime(now.toLocaleDateString('id-ID', options));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim() || !password.trim()) {
      setErrorMsg('Username dan password wajib diisi.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      // Find matching user
      const found = users.find(
        (u) =>
          u.username.toLowerCase() === username.trim().toLowerCase() &&
          u.password === password
      );

      if (found) {
        onLogin(found);
      } else {
        setErrorMsg('Username atau password tidak sesuai. Silakan periksa kembali.');
        setIsLoading(false);
      }
    }, 450);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 font-sans antialiased text-slate-100 selection:bg-amber-400 selection:text-slate-950">
      <div className="w-full max-w-md space-y-6">
        
        {/* School Branding Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-7 text-center space-y-4 shadow-sm">
          {/* Logo Frame */}
          <div className="inline-flex items-center justify-center bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-xs mx-auto">
            <Logo size="lg" schoolProfile={schoolProfile} showText={false} />
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono-num font-bold text-amber-400 uppercase tracking-widest block">
              {schoolName}
            </span>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {appTitle}
            </h1>
            <p className="text-xs text-slate-400">
              {schoolProfile?.motto || 'Silakan masukkan kredensial akun untuk mengakses sistem.'}
            </p>
          </div>

          {currentTime && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-800/80 border border-slate-700/80 rounded-lg text-[11px] text-slate-300 font-mono-num">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>{currentTime} WIB</span>
            </div>
          )}
        </div>

        {/* Login Form Card */}
        <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="username" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username..."
                  className="block w-full pl-9 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 font-medium text-slate-900 placeholder-slate-400 transition-all outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password..."
                  className="block w-full pl-9 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 font-medium text-slate-900 placeholder-slate-400 transition-all outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-slate-900 hover:bg-slate-800 active:bg-slate-950 transition-colors disabled:opacity-50 cursor-pointer shadow-xs mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Memeriksa Akun...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Sistem</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
              <span>Otentikasi Terproteksi</span>
            </span>
            <span className="font-mono-num font-medium text-slate-600">SMK Ekonomika</span>
          </div>
        </div>

        {/* School Motto */}
        <div className="text-center space-y-1 text-slate-500">
          <div className="text-[11px] font-medium tracking-wide">
            Disiplin • Gaul • Jujur • Bahagia • Punya Karya
          </div>
        </div>

      </div>
    </div>
  );
};




