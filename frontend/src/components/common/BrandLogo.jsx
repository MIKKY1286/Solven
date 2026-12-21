export default function BrandLogo({ variant = 'dark', showTagline = false, size = 'md' }) {
  const isLightText = variant === 'light';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';
  const boxSize = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-11 w-11' : 'h-10 w-10';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`relative flex shrink-0 items-center justify-center rounded-xl ${boxSize} ${
          isLightText
            ? 'bg-white/15 ring-1 ring-white/20'
            : 'bg-[#2B44CC] shadow-sm shadow-[#2B44CC]/25'
        }`}
      >
        {/* Bespoke Geometric SOLVENN Monogram */}
        <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M8.5 11.5C8.5 9.84315 9.84315 8.5 11.5 8.5H26C26.8284 8.5 27.5 9.17157 27.5 10V12C27.5 12.8284 26.8284 13.5 26 13.5H14.5C13.9477 13.5 13.5 13.9477 13.5 14.5C13.5 15.0523 13.9477 15.5 14.5 15.5H24.5C26.7091 15.5 28.5 17.2909 28.5 19.5V24.5C28.5 26.1569 27.1569 27.5 25.5 27.5H10C9.17157 27.5 8.5 26.8284 8.5 26V24C8.5 23.1716 9.17157 22.5 10 22.5H21.5C22.0523 22.5 22.5 22.0523 22.5 21.5C22.5 20.9477 22.0523 20.5 21.5 20.5H11.5C9.84315 20.5 8.5 19.1569 8.5 17.5V11.5Z"
            fill="#FFFFFF"
          />
          <rect x="23.5" y="7.5" width="5" height="5" rx="2.5" fill="#F05A1F" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        {showTagline && (
          <span
            className={`mb-0.5 text-[9px] font-extrabold uppercase tracking-[0.16em] ${
              isLightText ? 'text-[#C7CEFC]' : 'text-[#2B44CC]'
            }`}
          >
            Learn. Build. Become.
          </span>
        )}
        <span
          className={`font-heading font-extrabold tracking-[0.06em] ${textSize} ${
            isLightText ? 'text-white' : 'text-[#18246A]'
          }`}
        >
          SOLVENN
        </span>
      </div>
    </div>
  );
}
