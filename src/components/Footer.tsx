import React from 'react';
import { SchoolProfile } from '../types';

interface FooterProps {
  schoolProfile?: SchoolProfile;
}

export const Footer: React.FC<FooterProps> = ({ schoolProfile }) => {
  const schoolName = schoolProfile?.schoolName || 'SMK EKONOMIKA DEPOK';
  const appTitle = schoolProfile?.appTitle || 'Sistem Informasi Guru Piket & Presensi Realtime';

  return (
    <footer className="bg-slate-900 text-slate-400 py-5 border-t border-slate-800 text-xs mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400"></span>
          <span className="font-bold text-slate-200">{schoolName}</span>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <span className="text-slate-400 hidden sm:inline">{appTitle}</span>
        </div>
        <div className="text-slate-400 text-[11px] font-mono-num">
          &copy; {new Date().getFullYear()} {schoolName} • <span className="text-slate-300 font-medium">Created by Nduy</span>
        </div>
      </div>
    </footer>
  );
};


