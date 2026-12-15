export function CruxMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {/* Crosshair axis (Reach vs Evidence) */}
      <line
        x1="12"
        y1="3"
        x2="12"
        y2="21"
        stroke="#8a8c92"
        strokeWidth="1.25"
      />
      <line
        x1="3"
        y1="12"
        x2="21"
        y2="12"
        stroke="#8a8c92"
        strokeWidth="1.25"
      />
      {/* Equilibrium diagonal + cobalt evidence fulcrum */}
      <line
        x1="5"
        y1="19"
        x2="19"
        y2="5"
        stroke="#4a8ad6"
        strokeWidth="1.5"
      />
      <circle cx="15.5" cy="8.5" r="2.5" fill="#4a8ad6" />
      <circle cx="8.5" cy="15.5" r="2" stroke="#e5566f" strokeWidth="1.4" fill="#131217" />
    </svg>
  );
}
