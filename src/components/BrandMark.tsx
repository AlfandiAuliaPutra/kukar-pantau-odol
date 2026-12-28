export function BrandMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#0C244A" />
      <path
        d="M18 6.5L27.5 10.2V17.4C27.5 23.1 23.4 27.9 18 29.5C12.6 27.9 8.5 23.1 8.5 17.4V10.2L18 6.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 23.5L16.3 13H19.7L22.5 23.5"
        stroke="#60A5FA"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18 14V16.2M18 18.8V21.2"
        stroke="#FBBF24"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
