import { useState } from 'react';

interface DeawLogoProps {
  size?: 'sm' | 'md';
}

export function DeawLogo({ size = 'md' }: DeawLogoProps) {
  const isSmall = size === 'sm';
  const [imageFailed, setImageFailed] = useState(false);

  if (imageFailed) {
    return (
      <span className="inline-flex flex-col items-center shrink-0 select-none">
        <span
          className={`inline-flex items-baseline whitespace-nowrap shrink-0 font-display font-bold leading-none tracking-[-0.02em] text-ink ${
            isSmall ? 'text-[17px]' : 'text-[23px]'
          }`}
        >
          <span>DEA</span>
          <span className="font-extrabold text-crimson">W</span>
        </span>
        <span
          className={`font-display font-semibold uppercase leading-none text-ink ${
            isSmall
              ? 'mt-[2px] text-[6.5px] tracking-[0.52em] pl-[0.52em]'
              : 'mt-[3px] text-[8.5px] tracking-[0.62em] pl-[0.62em]'
          }`}
        >
          Digital
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex flex-col items-center shrink-0 select-none">
      <span
        className={`inline-flex shrink-0 items-center ${
          isSmall ? 'h-[32px]' : 'h-[44px]'
        }`}
      >
        <img
          src="/assets/deaw-logo-white.png"
          alt="DEAW"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="h-full w-auto object-contain mix-blend-multiply select-none"
        />
      </span>
      <span
        className={`relative font-display font-semibold uppercase leading-none text-ink ${
          isSmall
            ? '-mt-[6px] text-[7px] tracking-[0.54em] pl-[0.54em]'
            : '-mt-[8px] text-[9px] tracking-[0.62em] pl-[0.62em]'
        }`}
      >
        Digital
      </span>
    </span>
  );
}
