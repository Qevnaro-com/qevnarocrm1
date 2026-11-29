import React from 'react';

export const Logo = ({ variant = 'dark', size = 'md', className = '', showSubtitle = true }) => {
  const isDark = variant === 'dark';

  const frameSize =
    {
      sm: 'h-8 w-28',
      md: 'h-10 w-36',
      lg: 'h-12 w-44',
    }[size] || 'h-10 w-36';

  return (
    <div className={`inline-flex flex-col select-none ${className}`}>
      <div
        className={`relative rounded-xl overflow-hidden flex items-center justify-center ${frameSize} ${
          isDark
            ? 'bg-white shadow-sm ring-1 ring-white/25 px-2.5'
            : 'bg-[#F5F7FB] border border-slate-200/80 px-2'
        }`}
      >
        <img
          src="/logo.png"
          alt="Qevnaro"
          className="w-full h-full object-cover object-center mix-blend-multiply"
        />
      </div>
      {showSubtitle && (
        <span
          className={`text-[9px] tracking-[0.18em] font-bold uppercase mt-1.5 pl-0.5 ${
            isDark ? 'text-blue-200/75' : 'text-slate-400'
          }`}
        >
          Operations &amp; Telecalling
        </span>
      )}
    </div>
  );
};

export default Logo;
