/** CRUX mark: crowd reach (ring) vs. verified evidence (dot), the product's core comparison. */
export function CruxMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect width="24" height="24" rx="6.5" fill="#6e8eff" />
      <path d="M7.2 16.8 15.6 8.4" stroke="#070a12" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.55" />
      <circle cx="16.4" cy="7.6" r="2.9" stroke="#fff" strokeWidth="1.6" />
      <circle cx="7.4" cy="16.6" r="2.6" fill="#fff" />
    </svg>
  );
}
