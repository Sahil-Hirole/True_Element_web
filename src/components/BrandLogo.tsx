interface BrandLogoProps {
  color?: string;
  className?: string;
  compact?: boolean;
}

export function BrandLogo({
  color = 'currentColor',
  className = '',
  compact = false,
}: BrandLogoProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 select-none ${className}`}
      style={{ color }}
    >
      <svg
        width={compact ? 22 : 26}
        height={compact ? 20 : 24}
        viewBox="0 0 28 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0 -mt-1"
      >
        <path d="M14 2v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M8.5 3.6l2.4 4.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M19.5 3.6l-2.4 4.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M4.2 7.8l4.1 2.7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M23.8 7.8l-4.1 2.7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M2 13.5h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M21 13.5h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        <path
          d="M8.5 16.5a5.5 5.5 0 0 1 11 0"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-script leading-none tracking-[0.01em] ${
          compact ? 'text-[19px]' : 'text-[23px] md:text-[26px]'
        }`}
      >
        True Elements
      </span>
    </span>
  );
}
