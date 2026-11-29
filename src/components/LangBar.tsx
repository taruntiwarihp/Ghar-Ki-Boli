import { shares, type Buckets } from '@/lib/classify';

export function LangBar({
  buckets,
  homeName,
  goalPct,
  compact = false,
}: {
  buckets: Buckets;
  homeName: string;
  goalPct?: number;
  compact?: boolean;
}) {
  const s = shares(buckets);
  return (
    <div className={compact ? 'langbar compact' : 'langbar'}>
      <div className="bar" role="img" aria-label={s ? `${homeName} ${s.home}%, English ${s.english}%, unclear ${s.unclear}%` : 'No speech yet'}>
        {s ? (
          <>
            <span className="seg home" style={{ width: `${s.home}%` }} />
            <span className="seg english" style={{ width: `${s.english}%` }} />
            <span className="seg unclear" style={{ width: `${s.unclear}%` }} />
          </>
        ) : (
          <span className="seg empty" style={{ width: '100%' }} />
        )}
        {goalPct ? <span className="goal" style={{ left: `${goalPct}%` }} title={`Goal ${goalPct}%`} /> : null}
      </div>
      {!compact && (
        <div className="legend">
          <span><i className="dot home" />{homeName} {s ? `${s.home}%` : '–'}</span>
          <span><i className="dot english" />English {s ? `${s.english}%` : '–'}</span>
          <span><i className="dot unclear" />Unclear {s ? `${s.unclear}%` : '–'}</span>
        </div>
      )}
    </div>
  );
}
