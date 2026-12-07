/** Logo GFHS : le « repère maison » (maison en forme de repère de localisation). */
export function LogoMark({ size = 34, inverted = false }: { size?: number; inverted?: boolean }) {
  const body = inverted ? "#fff" : "#008751";
  const roof = inverted ? "#008751" : "#fff";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 8 88 40v20c0 12-14 24-38 34C26 84 12 72 12 60V40z" fill={body} />
      <rect x="69" y="16" width="9" height="16" rx="2" fill="#E8112D" />
      <path d="M38 76V56a12 12 0 0 1 24 0v20z" fill="#FCD116" />
      <path d="M26 42 50 22l24 20" fill="none" stroke={roof} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
