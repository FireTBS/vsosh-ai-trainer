// Линейные иконки 24×24, толщина 1.75. Только то, что нужно навигации и строкам меню.
const P: Record<string, string> = {
  today: 'M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z',
  academy: 'M12 4a7 7 0 0 0-4 12.7V19h8v-2.3A7 7 0 0 0 12 4zM9.5 21h5M12 9v3l2 1',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4',
  target: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10zM12 11a1 1 0 1 0 0 2a1 1 0 0 0 0-2z',
  more: 'M5 7h14M5 12h14M5 17h9',
  chevron: 'M9 6l6 6-6 6',
  play: 'M8 5.5v13l10-6.5-10-6.5z',
  stop: 'M7 7h10v10H7z',
  flame: 'M12 3c1 3 4 4.5 4 8.5A4 4 0 0 1 8 11.5c0-1.4.6-2.4 1.3-3.2C9.5 10 10.5 10.5 11 10c-.5-2.5 0-5 1-7zM9 15.5a3 3 0 0 0 6 0',
  book: 'M5 4.5h5.5A2.5 2.5 0 0 1 13 7v13a2 2 0 0 0-2-2H5V4.5zM19 4.5h-3.5A2.5 2.5 0 0 0 13 7v13a2 2 0 0 1 2-2h4V4.5z',
  code: 'M9 8l-4 4 4 4M15 8l4 4-4 4M13.5 5l-3 14',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  cards: 'M7 5h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9 3h10a2 2 0 0 1 2 2v12',
  timer: 'M12 8v5l3 2M9 2h6M12 4a9 9 0 1 0 0 18a9 9 0 0 0 0-18z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  pen: 'M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3',
  puzzle: 'M10 4h4v3a1.5 1.5 0 1 0 3 0V4h3v6h-3a1.5 1.5 0 1 0 0 3h3v7h-6v-3a1.5 1.5 0 1 0-3 0v3H4v-7h3a1.5 1.5 0 1 0 0-3H4V4h6z',
  notebook: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM9 3v18M3 7h3M3 12h3M3 17h3',
  arena: 'M3 20h18M5 20V10l7-5 7 5v10M9 20v-5h6v5',
  repeat: 'M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
  data: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
}

export type IconName = keyof typeof P

export default function Icon({ name, size = 22, className = '' }: { name: IconName | string; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={P[name] ?? P.chevron} />
    </svg>
  )
}

