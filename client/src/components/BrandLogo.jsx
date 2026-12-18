import { useId } from 'react';

export default function BrandLogo({ size = 28, rectFill = '#060608', className = '' }) {
  const gradientId = `dt-logo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradientId} x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#B4F74E" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="24" height="24" rx="7" stroke={`url(#${gradientId})`} strokeWidth="1.75" fill={rectFill} />
      <path
        d="M8 18L13 13L16 15.5L20 10"
        stroke={`url(#${gradientId})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="18" r="2" fill="#22D3EE" />
      <circle cx="20" cy="10" r="2" fill="#B4F74E" />
    </svg>
  );
}
