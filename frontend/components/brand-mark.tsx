export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-lockup">
      <span className="brand-icon" aria-hidden="true">
        <svg viewBox="0 0 42 38" fill="none">
          <path
            d="M5 30h32M8 28c3-10 8-15 13-15s10 5 13 15M13 29v4m8-18v18m8-4v4"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21 5c-3.5 3.5-4 5.2 0 7.5 4-2.3 3.5-4 0-7.5Z"
            fill="currentColor"
          />
        </svg>
      </span>
      {!compact && (
        <span className="brand-name">
          Jeeva<span>Setu</span>
        </span>
      )}
    </span>
  );
}
