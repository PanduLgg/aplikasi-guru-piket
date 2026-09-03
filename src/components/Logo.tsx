import React from 'react';
import logoImage from '../assets/images/logo.png';
import { SchoolProfile, DEFAULT_SCHOOL_PROFILE } from '../types';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  layout?: 'horizontal' | 'vertical';
  className?: string;
  schoolName?: string;
  appTitle?: string;
  schoolProfile?: SchoolProfile;
}

export const Logo: React.FC<LogoProps> = ({ 
  size = 'md', 
  layout = 'horizontal', 
  className = '',
  schoolName,
  appTitle,
  schoolProfile
}) => {
  const displaySchoolName = schoolProfile?.schoolName || schoolName || DEFAULT_SCHOOL_PROFILE.schoolName;
  const displayAppTitle = schoolProfile?.appTitle || appTitle || DEFAULT_SCHOOL_PROFILE.appTitle || 'SISTEM INFORMASI GURU PIKET & PRESENSI';

  const sizeClasses = {
    sm: 'h-8 sm:h-9',
    md: 'h-10 sm:h-12 md:h-14',
    lg: 'h-16 sm:h-20',
  };

  const emblem = (
    <img
      src={logoImage}
      alt={`Logo ${displaySchoolName}`}
      className="h-full w-auto object-contain max-h-full drop-shadow-sm"
    />
  );

  if (layout === 'vertical') {
    return (
      <div className={`flex flex-col items-center justify-center text-center gap-2 select-none w-full ${className}`}>
        <div className={`${sizeClasses[size]} aspect-[2.4/1] flex items-center justify-center shrink-0 mx-auto`}>
          {emblem}
        </div>
        <div className="flex flex-col items-center leading-tight">
          <span className="font-black tracking-tight text-blue-950 text-base sm:text-lg md:text-xl font-sans uppercase">
            {displaySchoolName}
          </span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 tracking-wider uppercase mt-0.5">
            {displayAppTitle}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 sm:gap-3 select-none min-w-0 ${className}`}>
      <div className={`${sizeClasses[size]} aspect-[2.4/1] flex items-center justify-center shrink-0`}>
        {emblem}
      </div>
      <div className="flex flex-col leading-tight min-w-0 flex-1">
        <span className="font-black tracking-tight text-blue-950 text-xs sm:text-lg md:text-[22px] font-sans uppercase truncate sm:whitespace-normal">
          {displaySchoolName}
        </span>
        <span className="text-[9px] sm:text-[11px] font-bold text-slate-600 tracking-wider uppercase">
          {displayAppTitle}
        </span>
      </div>
    </div>
  );
};
