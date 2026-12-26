import React, { useState } from 'react';

interface BrandMarkProps {
  logoUrl?: string;
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ logoUrl, size = 36, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  if (logoUrl && !imgError) {
    return (
      <img
        src={logoUrl}
        alt="MS LASANI VOCATIONAL, TRAINING, TECHNICAL AND GENERAL EDUCATION INSTITUTE"
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`rounded-lg object-cover border border-[#B58218]/35 dark:border-[#D4AF37]/30 shrink-0 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="44" height="44" rx="10" fill="#111217" stroke="#D4AF37" strokeWidth="1.5" />
      <path
        d="M24 10L34 15.5V24.5C34 30.8 29.7 36.2 24 38C18.3 36.2 14 30.8 14 24.5V15.5L24 10Z"
        stroke="#D4AF37"
        strokeWidth="1.5"
        fill="#D4AF37"
        fillOpacity="0.08"
      />
      <path
        d="M19 20.5C21 19.5 23 20 24 21.2C25 20 27 19.5 29 20.5V29C27 28 25 28.5 24 29.7C23 28.5 21 28 19 29V20.5Z"
        stroke="#E8C766"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M24 21.2V29.7" stroke="#E8C766" strokeWidth="1.2" />
    </svg>
  );
};
