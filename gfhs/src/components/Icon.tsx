const PATHS: Record<string, string> = {
  pipe: "M4 10h8v4H4zM12 8h4v8h-4zM16 11h4",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  needle: "M4 20 20 4M14 4h6v6",
  car: "M3 13l2-5h14l2 5v5H3zM7 18v2M17 18v2",
  brush: "M4 20c3 0 5-2 5-5l9-11 2 2-11 9",
  broom: "M12 2v10M6 22l2-10h8l2 10",
  hammer: "M14 4l6 6-3 3-6-6zM11 7 3 15l3 3 8-8",
  leaf: "M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l7-7",
  book: "M4 4h7v16H4zM13 4h7v16h-7",
  phone: "M7 2h10v20H7zM11 18h2",
  snow: "M12 2v20M3 7l18 10M3 17 21 7",
  box: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
  scissors: "M6 6l12 12M6 18 18 6",
  chef: "M6 14h12v6H6zM6 14a4 4 0 1 1 3-7 4 4 0 0 1 6 0 4 4 0 1 1 3 7",
  tool: "M14 7a4 4 0 1 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-3-3z",
};

export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={PATHS[name] ?? PATHS.tool} />
    </svg>
  );
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
