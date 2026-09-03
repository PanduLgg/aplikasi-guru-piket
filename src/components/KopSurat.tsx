import React from 'react';
import logoImage from '../assets/images/logo.png';
import { SchoolProfile, DEFAULT_SCHOOL_PROFILE } from '../types';

interface KopSuratProps {
  schoolProfile?: SchoolProfile;
  title?: string;
  subtitle?: string;
  docNumber?: string;
  showLogo?: boolean;
  className?: string;
  compact?: boolean;
}

export const KopSurat: React.FC<KopSuratProps> = ({
  schoolProfile,
  title,
  subtitle,
  docNumber,
  showLogo = true,
  className = '',
  compact = false
}) => {
  const profile = schoolProfile || DEFAULT_SCHOOL_PROFILE;

  return (
    <div className={`w-full text-center border-b-2 border-slate-900 pb-3 ${className}`}>
      <div className="flex items-center justify-between gap-4">
        {showLogo && (
          <div className={`${compact ? 'w-14 h-14' : 'w-20 h-20'} shrink-0 flex items-center justify-center`}>
            <img
              src={profile.logoUrl || logoImage}
              alt={`Logo ${profile.schoolName}`}
              className="max-h-full max-w-full object-contain"
            />
          </div>
        )}

        <div className="flex-1 text-center leading-snug">
          {profile.letterheadSubHeader && (
            <div className="text-[11px] font-bold tracking-widest uppercase text-slate-700">
              {profile.letterheadSubHeader}
            </div>
          )}
          {profile.branchOfficeName && (
            <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-600">
              {profile.branchOfficeName}
            </div>
          )}
          <div className={`${compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'} font-black tracking-tight text-blue-950 uppercase`}>
            {profile.schoolName}
          </div>
          <div className="text-[10px] text-slate-600 leading-tight mt-0.5">
            {profile.address}
            {profile.postalCode ? ` Kode Pos ${profile.postalCode}` : ''}
            {profile.phone ? ` • Telp: ${profile.phone}` : ''}
            {profile.email ? ` • Email: ${profile.email}` : ''}
          </div>
          {profile.npsn && (
            <div className="text-[9px] font-mono text-slate-500 font-semibold">
              NPSN: {profile.npsn} {profile.website ? `• Website: ${profile.website}` : ''}
            </div>
          )}
        </div>

        {/* Balance spacer if logo is on left */}
        {showLogo && (
          <div className={`${compact ? 'w-14' : 'w-20'} shrink-0 hidden sm:block`} />
        )}
      </div>

      {title && (
        <div className="mt-3 pt-2 border-t border-slate-300">
          <div className={`${compact ? 'text-xs' : 'text-sm'} font-black uppercase tracking-wider text-slate-900 bg-slate-100 py-1 border border-slate-300`}>
            {title}
          </div>
          {docNumber && (
            <div className="text-[11px] font-mono font-medium text-slate-600 mt-1">
              Nomor: {docNumber}
            </div>
          )}
          {subtitle && (
            <div className="text-[11px] text-slate-600 font-medium mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
