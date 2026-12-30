export function StudioLogo() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Top yellow face */}
        <polygon points="16,3 28,9.5 16,16 4,9.5" fill="#f5b82e" />
        {/* Left warm dark face */}
        <polygon points="4,9.5 16,16 16,29 4,22.5" fill="#2c241d" stroke="#f5b82e" strokeWidth="1.2" />
        {/* Right crimson red face */}
        <polygon points="28,9.5 16,16 16,29 28,22.5" fill="#d93232" />
        {/* Subtle play chevron highlight */}
        <polygon points="19.5,17.5 24,18.2 20,23" fill="#fff3c4" />
      </svg>
      <span className="text-[17px] font-bold tracking-tight text-white whitespace-nowrap shrink-0">
        43Dmaker
      </span>
    </div>
  );
}
