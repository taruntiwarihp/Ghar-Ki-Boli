// Boli's face: a friendly round character. mood changes the animation.
export function BoliFace({ mood }: { mood: 'idle' | 'talking' | 'listening' | 'thinking' | 'happy' }) {
  return (
    <div className={`boli-face ${mood}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" width="150" height="150">
        <circle cx="60" cy="60" r="56" fill="#fbbc04" />
        <circle cx="60" cy="60" r="56" fill="url(#shine)" />
        <defs>
          <radialGradient id="shine" cx="0.35" cy="0.3" r="0.7">
            <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* cheeks */}
        <circle cx="32" cy="72" r="8" fill="#f28b82" opacity="0.6" />
        <circle cx="88" cy="72" r="8" fill="#f28b82" opacity="0.6" />
        {/* eyes */}
        {mood === 'happy' ? (
          <>
            <path d="M36 54 q8 -9 16 0" stroke="#202124" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M68 54 q8 -9 16 0" stroke="#202124" strokeWidth="5" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse className="eye" cx="44" cy="52" rx="6" ry="8" fill="#202124" />
            <ellipse className="eye" cx="76" cy="52" rx="6" ry="8" fill="#202124" />
          </>
        )}
        {/* mouth */}
        {mood === 'talking' ? (
          <ellipse className="mouth-talk" cx="60" cy="82" rx="11" ry="8" fill="#202124" />
        ) : mood === 'listening' ? (
          <circle cx="60" cy="82" r="5" fill="#202124" />
        ) : (
          <path d="M44 78 q16 16 32 0" stroke="#202124" strokeWidth="5" fill="none" strokeLinecap="round" />
        )}
      </svg>
    </div>
  );
}
