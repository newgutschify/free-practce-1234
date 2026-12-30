export function DealyxLogo({
  dark = true,
  size = 'md',
}: {
  dark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconPx = size === 'sm' ? 26 : size === 'lg' ? 34 : 30;
  const textClass =
    size === 'sm' ? 'text-[19px]' : size === 'lg' ? 'text-[26px]' : 'text-[23px]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={iconPx}
        height={iconPx}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill={dark ? '#FF6600' : '#0A3761'} />
        <path
          d="M9.5 11.5C9.5 10.3954 10.3954 9.5 11.5 9.5H16.6716C17.202 9.5 17.7107 9.71071 18.0858 10.0858L22.9142 14.9142C23.6953 15.6953 23.6953 16.9616 22.9142 17.7426L17.7426 22.9142C16.9616 23.6953 15.6953 23.6953 14.9142 22.9142L10.0858 18.0858C9.71071 17.7107 9.5 17.202 9.5 16.6716V11.5Z"
          fill={dark ? '#FFFFFF' : '#FF6600'}
        />
        <circle cx="13.75" cy="13.75" r="1.75" fill={dark ? '#0A3761' : '#FFFFFF'} />
      </svg>
      <span
        className={`${textClass} font-extrabold tracking-tight leading-none ${
          dark ? 'text-white' : 'text-[#0A3761]'
        }`}
      >
        Dealyx
      </span>
    </span>
  );
}
