import React, { useState, useEffect } from 'react';
import { UserAccount } from '../types';
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight,
  AlertCircle,
  Loader2,
  Sparkles,
  ShieldCheck,
  Clock,
  CheckCircle2,
  GraduationCap
} from 'lucide-react';

interface LoginPageProps {
  users: UserAccount[];
  onLogin: (user: UserAccount) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ users, onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loginStepText, setLoginStepText] = useState('Memeriksa Kredensial...');

  // Live time display for a dynamic & lively UI
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = { 
        weekday: 'long', 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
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
    setLoginStepText('Memeriksa Kredensial Akun...');

    setTimeout(() => {
      // Find matching user
      const found = users.find(
        (u) =>
          u.username.toLowerCase() === username.trim().toLowerCase() &&
          u.password === password
      );

      if (found) {
        setLoginStepText(`Otentikasi Berhasil! Selamat Datang, ${found.name}...`);
        setTimeout(() => {
          onLogin(found);
        }, 900);
      } else {
        setErrorMsg('Username atau password salah. Silakan periksa kembali.');
        setIsLoading(false);
      }
    }, 600);
  };

  return (
    <div className="min-h-screen relative bg-slate-900 flex flex-col justify-center items-center py-10 px-4 sm:px-6 lg:px-8 font-sans antialiased overflow-hidden selection:bg-blue-900 selection:text-white">
      {/* Rich Multi-Layer Dynamic Background Blurs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-blue-600/25 via-indigo-500/20 to-amber-500/15 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-blue-700/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 right-10 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

      {/* Modern Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#33415525_1px,transparent_1px),linear-gradient(to_bottom,#33415525_1px,transparent_1px)] bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Floating Decorative Badges for Visual Depth */}
      <div className="hidden lg:flex absolute top-12 left-12 bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2.5 rounded-2xl items-center gap-3 text-white text-xs font-bold shadow-xl animate-bounce [animation-duration:6s]">
        <div className="w-8 h-8 rounded-xl bg-amber-400/20 flex items-center justify-center text-amber-300">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <div className="text-[11px] text-blue-200">Aplikasi Terintegrasi</div>
          <div className="font-extrabold text-amber-300">Piket & Presensi KBM</div>
        </div>
      </div>

      <div className="hidden lg:flex absolute bottom-12 right-12 bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2.5 rounded-2xl items-center gap-3 text-white text-xs font-bold shadow-xl animate-bounce [animation-duration:8s]">
        <div className="w-8 h-8 rounded-xl bg-emerald-400/20 flex items-center justify-center text-emerald-300">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div>
          <div className="text-[11px] text-blue-200">SMK EKONOMIKA DEPOK</div>
          <div className="font-extrabold text-emerald-300">Sistem Resmi Sekolah</div>
        </div>
      </div>

      <div className="w-full max-w-md space-y-5 relative z-10">
        {/* Header Section with Prominent Logo.png */}
        <div className="bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-950 text-white p-7 sm:p-8 rounded-3xl border border-blue-700/60 shadow-2xl text-center space-y-4 relative overflow-hidden">
          {/* Background Radial Glow */}
          <div className="absolute -top-16 -right-16 w-56 h-56 bg-blue-500/15 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

          {/* Logo Container with Glowing Card */}
          <div className="flex justify-center pt-1">
            <div className="relative group cursor-pointer">
              {/* Outer Glow Ring */}
              <div className="absolute -inset-1.5 bg-gradient-to-r from-blue-400 via-amber-300 to-indigo-400 rounded-2xl blur-md opacity-75 group-hover:opacity-100 transition duration-500 animate-pulse"></div>
              
              {/* White Card framing logo.png */}
              <div className="relative bg-white p-3.5 sm:p-4 rounded-2xl shadow-xl flex items-center justify-center border border-white">
                <img 
                  src="/logo.png" 
                  onError={(e) => { 
                    // Fallback to /assets/logo.png if /logo.png has any issue
                    if (e.currentTarget.src !== window.location.origin + '/assets/logo.png') {
                      e.currentTarget.src = '/assets/logo.png';
                    }
                  }}
                  alt="Logo SMK Ekonomika Depok" 
                  className="h-14 sm:h-18 w-auto object-contain max-w-[180px] sm:max-w-[220px] drop-shadow-md transition-transform duration-300 group-hover:scale-105" 
                />
              </div>
            </div>
          </div>

          {/* Title Branding */}
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-amber-200 tracking-wider uppercase drop-shadow-xs">
                SISTEM INFORMASI GURU PIKET
              </h1>
            </div>

            <div className="h-0.5 w-28 mx-auto bg-gradient-to-r from-transparent via-amber-400/80 to-transparent my-1.5" />

            <div className="flex items-center justify-center gap-1.5 text-xs font-black text-blue-200 tracking-widest uppercase">
              <span>SMK EKONOMIKA DEPOK</span>
            </div>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white py-8 px-6 sm:px-9 shadow-2xl shadow-slate-950/50 rounded-3xl border border-slate-200 relative overflow-hidden">
          {/* Top Decorative Line */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-blue-950 via-amber-400 to-indigo-950" />

          {/* Loading Overlay */}
          {isLoading && (
            <div className="absolute inset-0 bg-white/95 backdrop-blur-md z-20 flex flex-col items-center justify-center p-6 text-center animate-fadeIn space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-950 to-indigo-900 flex items-center justify-center shadow-lg shadow-blue-950/20 animate-pulse">
                <Loader2 className="w-8 h-8 text-amber-300 animate-spin" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-black text-slate-900">Memproses Otentikasi</h4>
                <p className="text-xs font-bold text-blue-900 animate-pulse">{loginStepText}</p>
              </div>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="username" className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2">
                Username
              </label>
              <div className="relative rounded-2xl group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-900 transition-colors">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username Anda..."
                  className="block w-full pl-10 pr-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 font-semibold text-slate-900 placeholder-slate-400 transition-all outline-hidden"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative rounded-2xl group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-900 transition-colors">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password Anda..."
                  className="block w-full pl-10 pr-11 py-3 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900 font-semibold text-slate-900 placeholder-slate-400 transition-all outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-blue-900 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-2xl text-xs font-bold flex items-start gap-2.5 animate-fadeIn shadow-xs">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center gap-2 py-3.5 px-4 rounded-2xl shadow-xl shadow-blue-950/20 text-xs sm:text-sm font-black text-white bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 hover:from-blue-900 hover:to-indigo-900 active:scale-[0.99] focus:outline-hidden disabled:opacity-50 transition-all cursor-pointer tracking-wider uppercase mt-2 group"
            >
              {isLoading ? (
                <span>Memproses Masuk...</span>
              ) : (
                <>
                  <span>LOGIn</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer Credit & Tagline */}
        <div className="text-center space-y-1">
          <div className="text-xs text-slate-300 font-bold tracking-wider">
            SMK EKONOMIKA DEPOK
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            Disiplin • Gaul • Jujur • Bahagia • Punya Karya
          </div>
        </div>
      </div>
    </div>
  );
};



