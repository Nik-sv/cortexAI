export default function CairnLogo({ className = "w-6 h-6 text-deep-teal shrink-0" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="15" width="16" height="4" rx="2" fill="currentColor" opacity="0.28" />
      <rect x="6" y="10" width="12" height="4" rx="2" fill="currentColor" opacity="0.62" />
      <rect x="8.5" y="5" width="7" height="4" rx="2" fill="currentColor" />
    </svg>
  );
}
