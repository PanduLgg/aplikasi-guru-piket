import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-slate-300 py-6 border-t border-blue-900 text-center text-xs sm:text-sm mt-auto shadow-inner">
      <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="font-semibold text-blue-100">
          <span className="text-amber-400 font-extrabold">SMK EKONOMIKA DEPOK</span>
        </div>
        <div className="text-blue-200/80 font-medium">
          &copy; 2026 All Rights Reserved. <span className="text-amber-300 font-bold ml-1">Created by Nduy</span>
        </div>
      </div>
    </footer>
  );
};
