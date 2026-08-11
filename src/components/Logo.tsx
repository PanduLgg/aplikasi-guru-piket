import React, { useState } from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  layout?: 'horizontal' | 'vertical';
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', layout = 'horizontal', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  const sizeClasses = {
    sm: 'h-8 sm:h-9',
    md: 'h-10 sm:h-12 md:h-14',
    lg: 'h-16 sm:h-20'
  };

  if (layout === 'vertical') {
    return (
      <div className={`flex flex-col items-center justify-center text-center gap-2 select-none w-full ${className}`}>
        {/* Logo Image / Emblem at Top */}
        <div className={`${sizeClasses[size]} aspect-[2.4/1] flex items-center justify-center shrink-0 mx-auto`}>
          {!imgError ? (
            <img 
              src="/logo.png" 
              alt="Logo SMK Ekonomika" 
              className="h-full w-auto object-contain max-h-full drop-shadow-sm"
              onError={(e) => {
                if (e.currentTarget.src !== window.location.origin + '/assets/logo.png') {
                  e.currentTarget.src = '/assets/logo.png';
                } else {
                  setImgError(true);
                }
              }}
            />
          ) : (
            <svg viewBox="0 0 280 120" className="w-full h-full drop-shadow-xs" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M 70 20 C 30 20 15 40 15 60 C 15 80 30 100 70 100 C 95 100 110 88 110 70 L 68 70 L 68 52 L 128 52 C 129 60 129 68 129 76 C 129 102 105 118 68 118 C 22 118 0 92 0 60 C 0 28 22 2 68 2 C 98 2 120 13 128 32 L 106 42 C 100 29 88 20 70 20 Z" fill="#2B3A8C" />
              <g>
                <path d="M 125 10 L 142 10 C 160 10 172 20 172 60 C 172 100 160 110 142 110 L 125 110 Z" fill="#800020" />
                <circle cx="145" cy="60" r="38" fill="#800020" stroke="#FFFFFF" strokeWidth="3" />
                <path d="M 132 78 C 132 68 138 60 145 60 C 152 60 158 68 158 78 Z" fill="#FFFFFF" />
                <circle cx="145" cy="50" r="10" fill="#FFFFFF" />
                <path d="M 132 46 C 136 38 145 35 152 38 C 158 41 162 48 156 52" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
                <path d="M 128 85 Q 145 92 162 85" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="2,2" />
              </g>
              <path d="M 180 35 C 180 20 195 10 220 10 C 245 10 260 22 262 38 L 240 44 C 238 35 230 28 220 28 C 208 28 200 33 200 40 C 200 48 210 52 225 56 C 248 62 265 70 265 88 C 265 108 245 118 220 118 C 190 118 175 102 172 82 L 195 77 C 197 90 208 100 220 100 C 232 100 242 93 242 85 C 242 77 232 72 215 67 C 192 61 180 52 180 35 Z" fill="#2B3A8C" />
            </svg>
          )}
        </div>

        {/* Text Branding Stacked Underneath */}
        <div className="flex flex-col items-center leading-tight">
          <span className="font-black tracking-tight text-blue-950 text-base sm:text-lg md:text-xl font-sans uppercase">
            SMK EKONOMIKA DEPOK
          </span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 tracking-wider uppercase mt-0.5">
            SISTEM INFORMASI GURU PIKET
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 sm:gap-3 select-none min-w-0 ${className}`}>
      {/* Custom Image Logo from /assets/logo.png OR Fallback SVG Emblem */}
      <div className={`${sizeClasses[size]} aspect-[2.4/1] flex items-center justify-center shrink-0`}>
        {!imgError ? (
          <img 
            src="/logo.png" 
            alt="Logo SMK Ekonomika" 
            className="h-full w-auto object-contain max-h-full"
            onError={(e) => {
              if (e.currentTarget.src !== window.location.origin + '/assets/logo.png') {
                e.currentTarget.src = '/assets/logo.png';
              } else {
                setImgError(true);
              }
            }}
          />
        ) : (
          <svg viewBox="0 0 280 120" className="w-full h-full drop-shadow-xs" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Letter G - Deep Navy Blue */}
            <path d="M 70 20 C 30 20 15 40 15 60 C 15 80 30 100 70 100 C 95 100 110 88 110 70 L 68 70 L 68 52 L 128 52 C 129 60 129 68 129 76 C 129 102 105 118 68 118 C 22 118 0 92 0 60 C 0 28 22 2 68 2 C 98 2 120 13 128 32 L 106 42 C 100 29 88 20 70 20 Z" fill="#2B3A8C" />
            
            {/* Middle D with Maroon Circle Badge */}
            <g>
              <path d="M 125 10 L 142 10 C 160 10 172 20 172 60 C 172 100 160 110 142 110 L 125 110 Z" fill="#800020" />
              <circle cx="145" cy="60" r="38" fill="#800020" stroke="#FFFFFF" strokeWidth="3" />
              {/* Silhouette Profile inside badge */}
              <path d="M 132 78 C 132 68 138 60 145 60 C 152 60 158 68 158 78 Z" fill="#FFFFFF" />
              <circle cx="145" cy="50" r="10" fill="#FFFFFF" />
              <path d="M 132 46 C 136 38 145 35 152 38 C 158 41 162 48 156 52" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
              {/* Curved Motto text simulation inside maroon badge */}
              <path d="M 128 85 Q 145 92 162 85" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="2,2" />
            </g>

            {/* Letter S - Deep Navy Blue */}
            <path d="M 180 35 C 180 20 195 10 220 10 C 245 10 260 22 262 38 L 240 44 C 238 35 230 28 220 28 C 208 28 200 33 200 40 C 200 48 210 52 225 56 C 248 62 265 70 265 88 C 265 108 245 118 220 118 C 190 118 175 102 172 82 L 195 77 C 197 90 208 100 220 100 C 232 100 242 93 242 85 C 242 77 232 72 215 67 C 192 61 180 52 180 35 Z" fill="#2B3A8C" />
          </svg>
        )}
      </div>

      {/* Text Branding */}
      <div className="flex flex-col leading-tight min-w-0 flex-1">
        <span className="font-black tracking-tight text-blue-950 text-xs sm:text-lg md:text-[22px] font-sans uppercase truncate sm:whitespace-normal">
          SMK EKONOMIKA DEPOK
        </span>
        <span className="text-[9px] sm:text-[11px] font-bold text-slate-600 tracking-tight leading-tight line-clamp-2 sm:line-clamp-none break-words">
          SISTEM INFORMASI GURU PIKET
        </span>
      </div>
    </div>
  );
};
