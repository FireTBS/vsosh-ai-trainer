// Нейри — маскот приложения: круглый нейрон с тремя дендритами. Настроение меняет глаза, рот и цвет свечения.
export type Mood = 'happy' | 'think' | 'sad' | 'fire' | 'sleep'

const GLOW: Record<Mood, string> = { happy: '#8b7cff', think: '#8b7cff', sad: '#7c8db5', fire: '#c6f432', sleep: '#6b6f9b' }

export default function Neiry({ mood = 'happy', size = 56, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  const g = GLOW[mood]
  const id = `neiry-${mood}`
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`neiry-bob shrink-0 ${className}`} role="img" aria-label="Нейри">
      <defs>
        <radialGradient id={`${id}-b`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="0.35" stopColor={g} />
          <stop offset="1" stopColor={mood === 'fire' ? '#65a30d' : '#3d3290'} />
        </radialGradient>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      {/* дендриты с синапсами */}
      <g stroke={g} strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M22 18 Q16 9 9 8" />
        <path d="M42 18 Q48 9 55 8" />
        <path d="M32 50 Q32 57 27 61" />
      </g>
      <g fill={mood === 'fire' ? '#c6f432' : g}>
        <circle cx="9" cy="8" r="3" /><circle cx="55" cy="8" r="3" /><circle cx="27" cy="61" r="2.6" />
      </g>
      <circle cx="32" cy="33" r="19" fill={g} opacity="0.45" filter={`url(#${id}-glow)`} />
      <circle cx="32" cy="33" r="18" fill={`url(#${id}-b)`} />
      {/* глаза */}
      {mood === 'sleep' ? (
        <g stroke="#14161c" strokeWidth="2.2" strokeLinecap="round" fill="none"><path d="M23 32 q3 3 6 0" /><path d="M35 32 q3 3 6 0" /></g>
      ) : mood === 'happy' || mood === 'fire' ? (
        <g stroke="#14161c" strokeWidth="2.4" strokeLinecap="round" fill="none"><path d="M23 33 q3 -4 6 0" /><path d="M35 33 q3 -4 6 0" /></g>
      ) : (
        <g fill="#14161c">
          <ellipse className="neiry-eye" cx={mood === 'think' ? 27 : 26} cy={mood === 'think' ? 30 : 32} rx="2.6" ry="3.2" />
          <ellipse className="neiry-eye" cx={mood === 'think' ? 39 : 38} cy={mood === 'think' ? 30 : 32} rx="2.6" ry="3.2" />
          <circle cx={mood === 'think' ? 28 : 27} cy={mood === 'think' ? 29 : 31} r="0.9" fill="#fff" />
          <circle cx={mood === 'think' ? 40 : 39} cy={mood === 'think' ? 29 : 31} r="0.9" fill="#fff" />
        </g>
      )}
      {/* рот */}
      <g stroke="#14161c" strokeWidth="2" strokeLinecap="round" fill="none">
        {mood === 'happy' && <path d="M28 40 q4 4 8 0" />}
        {mood === 'fire' && <path d="M27 39 q5 6 10 0 z" fill="#14161c" />}
        {mood === 'think' && <path d="M29 41 h6" />}
        {mood === 'sad' && <path d="M28 42 q4 -3 8 0" />}
        {mood === 'sleep' && <circle cx="32" cy="41" r="1.6" />}
      </g>
      {/* щёки */}
      {(mood === 'happy' || mood === 'fire') && <g fill="#ff8fa3" opacity="0.55"><circle cx="21" cy="38" r="2.4" /><circle cx="43" cy="38" r="2.4" /></g>}
      {mood === 'sleep' && <text x="46" y="22" fontSize="9" fontWeight="700" fill={g}>z</text>}
      {mood === 'think' && <circle cx="50" cy="24" r="2" fill={g} />}
    </svg>
  )
}

/** Нейри с репликой — для шапок, пустых состояний и итогов */
export function NeiryLine({ mood = 'happy', title, text, size = 52 }: { mood?: Mood; title: string; text?: string; size?: number }) {
  return (
    <div className="flex items-center gap-3">
      <Neiry mood={mood} size={size} />
      <div className="min-w-0">
        <p className="font-display text-[1.05rem] font-semibold leading-tight">{title}</p>
        {text && <p className="mt-0.5 text-[0.8125rem] text-slate-500 dark:text-slate-400">{text}</p>}
      </div>
    </div>
  )
}
