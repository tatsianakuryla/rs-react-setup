import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** Line icons for buttons and labels. Decorative: buttons get their name from aria-label. */
function LineIcon({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </LineIcon>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </LineIcon>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M4 7h16" />
      <path d="M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M9 7V4h6v3" />
    </LineIcon>
  );
}

export function BookmarkIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M6 4h12v16l-6-4-6 4z" />
    </LineIcon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="m5 12 5 5 9-10" />
    </LineIcon>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6M12 16.5v.5" />
    </LineIcon>
  );
}

export function NoConnectionIcon(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M3 3l18 18" />
      <path d="M2 9a15 15 0 0 1 5-2.8M11 5.6A15 15 0 0 1 22 9" />
      <path d="M5.5 12.5a10 10 0 0 1 4-2.2M15 10.8a10 10 0 0 1 3.5 1.7" />
      <path d="M9 16a4.5 4.5 0 0 1 5.5-.4" />
      <circle cx="12" cy="19.5" r="0.6" />
    </LineIcon>
  );
}
