/** Flat cricket-ball glyph plus the product name. */
export function Wordmark() {
  return (
    <span className="wordmark">
      <svg className="wordmark-mark" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="9" fill="currentColor" />
        <path
          d="M6.2 2.4c2.3 2.1 3.3 4.7 3.3 7.6s-1 5.5-3.3 7.6M13.8 2.4c-2.3 2.1-3.3 4.7-3.3 7.6s1 5.5 3.3 7.6"
          fill="none"
          stroke="#0b0d14"
          strokeWidth="1.1"
          strokeDasharray="1.4 1.2"
        />
      </svg>
      NPL <span>Tickets</span>
    </span>
  );
}
