export function BrandMark() {
  return (
    <span className="brand-mark">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        aria-hidden="true"
        className="brand-svg"
      >
        <rect width="36" height="36" rx="8" fill="#1F4D3F" />
        <path d="M5 26H31" stroke="#F5F2EC" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M8 26V21C8 14.925 12.477 10 18 10C23.523 10 28 14.925 28 21V26"
          fill="none"
          stroke="#F5F2EC"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M18 10V13.5M12.3 12.3L14.5 14.8M23.7 12.3L21.5 14.8M8.8 18H12M24 18H27.2"
          stroke="#A4532B"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <span className="brand-wordmark">Rumichaca</span>
    </span>
  );
}
