export default function ArcGraphic({ accentClass, cx, cy }) {
  return (
    <svg className={`w-28 h-28 ${accentClass}`} viewBox="0 0 112 112" fill="none" aria-hidden="true">
      <path className="opacity-30" d="M12 100 A 88 88 0 0 1 100 12" stroke="currentColor" strokeWidth="1.25" />
      <path className="opacity-30" d="M32 100 A 68 68 0 0 1 100 32" stroke="currentColor" strokeWidth="1.25" />
      <path className="opacity-30" d="M52 100 A 48 48 0 0 1 100 52" stroke="currentColor" strokeWidth="1.25" />
      <circle className="animate-node-ping" cx={cx} cy={cy} r="11" fill="currentColor" />
      <circle cx={cx} cy={cy} r="6" fill="currentColor" />
    </svg>
  );
}
