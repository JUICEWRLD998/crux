export function CruxMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="22"
        height="22"
        rx="5"
        fill="#0c0d11"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1.2"
      />
      <line
        x1="6.5"
        y1="17.5"
        x2="17.5"
        y2="6.5"
        stroke="#38bdf8"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <circle cx="15.75" cy="8.25" r="2.35" fill="#34d399" />
      <circle cx="8.25" cy="15.75" r="2.1" fill="#fb7185" />
    </svg>
  );
}
