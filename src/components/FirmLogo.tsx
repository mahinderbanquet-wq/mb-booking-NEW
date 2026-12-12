interface FirmLogoProps {
  initials: string;
  logoDataUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  monochrome?: boolean;
}

export function FirmLogo({
  initials,
  logoDataUrl,
  size = 'lg',
  monochrome = false,
}: FirmLogoProps) {
  const sizeClasses =
    size === 'sm'
      ? 'w-10 h-10 text-title-md'
      : size === 'md'
      ? 'w-12 h-12 text-title-lg'
      : 'w-16 h-16 text-headline-lg';

  const borderClass = monochrome ? 'border-print-ink' : 'border-light-primary';
  const textClass = monochrome ? 'text-print-ink' : 'text-light-primary';

  return (
    <div
      className={`${sizeClasses} rounded-full border-2 ${borderClass} flex items-center justify-center shrink-0 overflow-hidden bg-print-paper`}
    >
      {logoDataUrl ? (
        <img
          src={logoDataUrl}
          alt="Firm Logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <span className={`font-headline font-bold tracking-tight ${textClass}`}>
          {initials || 'MB'}
        </span>
      )}
    </div>
  );
}
