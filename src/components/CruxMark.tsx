export function CruxMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="5"
        fill="#0d1320"
        stroke="#2563eb"
        strokeWidth="1.5"
      />
      <line x1="6" y1="18" x2="18" y2="6" stroke="#2563eb" strokeWidth="1.75" />
      <circle cx="15.5" cy="8.5" r="2.6" fill="#34d399" />
      <circle cx="8.5" cy="15.5" r="2.2" fill="#fb7185" />
    </svg>
  );
}
