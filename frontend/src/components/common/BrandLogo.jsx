export const BrandLogo = ({ size = 'md', className = '' }) => {
  const dims = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-10 w-10';
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-lavender-500 to-lavender-600 shadow-soft ${dims} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" fill="none" className="h-[72%] w-[72%]">
        <circle cx="20" cy="20" r="12" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1.5" />
        <ellipse
          cx="20"
          cy="20"
          rx="15.5"
          ry="6.8"
          transform="rotate(-28 20 20)"
          stroke="#7DD9C2"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M13.5 16C13.5 14.8954 14.3954 14 15.5 14H19.2C19.6418 14 20 14.3582 20 14.8V26.2C20 26.2 18.4 25 15.5 25H14.5C13.9477 25 13.5 24.5523 13.5 24V16Z"
          fill="#FFFFFF"
        />
        <path
          d="M26.5 16C26.5 14.8954 25.6046 14 24.5 14H20.8C20.3582 14 20 14.3582 20 14.8V26.2C20 26.2 21.6 25 24.5 25H25.5C26.0523 25 26.5 24.5523 26.5 24V16Z"
          fill="#D9F6EE"
        />
        <circle cx="31.5" cy="11" r="2.2" fill="#FFB86B" />
      </svg>
    </div>
  );
};
