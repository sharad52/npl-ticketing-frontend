const STRIPES = Array.from({ length: 17 }, (_, i) => i);

/**
 * Top-down cricket ground: mowing stripes, boundary rope, 30-yard circle and the
 * 22-yard strip running north–south, which is how the stands are arranged.
 */
export function GroundIllustration({ label = "Cricket ground, pitch running north to south" }) {
  return (
    <div className="ground">
      <svg viewBox="0 0 400 344" role="img" aria-label={label}>
        <defs>
          <clipPath id="ground-oval">
            <ellipse cx="200" cy="172" rx="196" ry="168" />
          </clipPath>
          <radialGradient id="ground-light" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
          </radialGradient>
        </defs>

        <g clipPath="url(#ground-oval)">
          {STRIPES.map((i) => (
            <rect
              key={i}
              x={i * 24}
              y="0"
              width="24"
              height="344"
              fill={i % 2 === 0 ? "var(--turf-a)" : "var(--turf-b)"}
            />
          ))}
          <rect width="400" height="344" fill="url(#ground-light)" />
        </g>

        {/* Boundary rope */}
        <ellipse
          cx="200"
          cy="172"
          rx="184"
          ry="156"
          fill="none"
          stroke="var(--rope)"
          strokeWidth="1.5"
        />
        {/* 30-yard circle */}
        <ellipse
          cx="200"
          cy="172"
          rx="104"
          ry="90"
          fill="none"
          stroke="rgb(255 255 255 / 0.28)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />

        {/* 22-yard strip with creases */}
        <rect x="189" y="122" width="22" height="100" rx="2" fill="var(--pitch)" />
        <rect x="189" y="122" width="22" height="100" rx="2" fill="none" stroke="rgb(0 0 0 / 0.12)" />
        {[134, 210].map((y) => (
          <line key={y} x1="185" x2="215" y1={y} y2={y} stroke="#f6f1e6" strokeWidth="1.2" />
        ))}
        {[128, 216].map((y) => (
          <line key={y} x1="193" x2="207" y1={y} y2={y} stroke="#f6f1e6" strokeWidth="1.2" />
        ))}
        {[128, 216].map((y) =>
          [197, 200, 203].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="#3a2b17" />),
        )}

        <text
          x="200"
          y="20"
          textAnchor="middle"
          fontFamily="var(--mono)"
          fontSize="10"
          fill="rgb(255 255 255 / 0.5)"
        >
          N
        </text>
      </svg>
    </div>
  );
}
