/** Streak flame. An SVG so it can be tinted with the level's color (an emoji can't be). */
export function Flame({ color, off = false, size = 22 }: { color: string; off?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity: off ? 0.45 : 1 }}>
      <path
        d="M12 2c.8 3.4 5 5.6 5 10.2A5 5 0 0 1 7 12.2c0-2 .9-3.4 2-4.5.3 1.5 1 2.4 2 2.5C10.8 7.6 10.4 4.6 12 2z"
        fill={off ? '#9ca3af' : color}
      />
    </svg>
  )
}
