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
        rx="6"
        fill="#0d1424"
        stroke="rgba(59,130,246,0.55)"
        strokeWidth="1.25"
      />
      <line
        x1="6"
        y1="18"
        x2="18"
        y2="6"
        stroke="#3b82f6"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="15.75" cy="8.25" r="2.5" fill="#10b981" />
      <circle cx="8.25" cy="15.75" r="2.2" fill="#f43f5e" />
    </svg>
  );
}
