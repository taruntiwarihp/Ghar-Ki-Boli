'use client';

import { shares, total } from '@/lib/classify';
import { lastDays, practicePct, weekTotals } from '@/lib/facts';
import { homeLang } from '@/lib/langs';
import type { PracticeAttempt, Profile, Session } from '@/lib/store';
import { fmtDuration } from '@/lib/voice';
import { LangBar } from './LangBar';

export function Week({
  profile,
  sessions,
  practice,
  isSample,
  setSample,
}: {
  profile: Profile;
  sessions: Session[];
  practice: PracticeAttempt[];
  isSample: boolean;
  setSample: (v: boolean) => void;
}) {
  const lang = homeLang(profile.homeLanguage);
  const sound = profile.sound;
  const days = lastDays(sessions, practice.filter((p) => p.sound === sound));
  const week = weekTotals(days);
  const ws = shares(week.buckets);
  const pPct = practicePct(week.correct, week.wrong);
  const maxP = Math.max(1, ...days.map((d) => d.practice.correct + d.practice.wrong));

  return (
    <div className="screen">
      <div className="titlerow">
        <h1>This week</h1>
        <label className="toggle">
          <input type="checkbox" checked={isSample} onChange={(e) => setSample(e.target.checked)} />
          Sample data
        </label>
      </div>
      {isSample && <div className="sample-banner">SAMPLE DATA — for demo only, not your family&apos;s recordings</div>}

      <div className="card">
        <div className="card-head">
          <b>{lang.name} in recorded samples</b>
          <small>{week.sessions} sessions · {fmtDuration(week.capturedSec)} recorded</small>
        </div>
        <LangBar buckets={week.buckets} homeName={lang.name} goalPct={profile.goalPct} />
        {ws ? (
          <p className="big-stat">
            <b>{ws.home}%</b> {lang.name} · goal {profile.goalPct}%
          </p>
        ) : (
          <p className="hint">No recordings this week yet. Go to Listen and record a family moment.</p>
        )}
      </div>

      <div className="card">
        <b>Day by day</b>
        <div className="days">
          {days.map((d) => {
            const s = shares(d.buckets);
            return (
              <div key={d.date} className="day">
                <div className="col">
                  {s ? (
                    <>
                      <span className="unclear" style={{ height: `${s.unclear}%` }} />
                      <span className="english" style={{ height: `${s.english}%` }} />
                      <span className="home" style={{ height: `${s.home}%` }} />
                    </>
                  ) : (
                    <span className="none" />
                  )}
                  <i className="goal" style={{ bottom: `${profile.goalPct}%` }} />
                </div>
                <small>{d.label}</small>
                <small className="muted">{total(d.buckets) >= 1 ? `${Math.round(d.capturedSec / 60)}m` : '–'}</small>
              </div>
            );
          })}
        </div>
        <small className="hint">Bar = share of recognised speech. Line = goal. Minutes = how long was recorded that day.</small>
      </div>

      <div className="card">
        <div className="card-head">
          <b>{lang.name} words with Boli</b>
          <small>said by {profile.childName || 'your child'}</small>
        </div>
        <p className="big-stat"><b>{week.boliWords}</b> words this week</p>
        <div className="days">
          {(() => {
            const maxW = Math.max(10, ...days.map((d) => d.boliWords));
            return days.map((d) => (
              <div key={d.date} className="day">
                <div className="col">
                  {d.boliWords ? <span className="home" style={{ height: `${(d.boliWords / maxW) * 100}%` }} /> : <span className="none" />}
                </div>
                <small>{d.label}</small>
                <small className="muted">{d.boliWords || '–'}</small>
              </div>
            ));
          })()}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <b>Repeat practice · sound {sound.toUpperCase()}</b>
          <small>{week.correct + week.wrong} attempts</small>
        </div>
        {pPct != null ? <p className="big-stat"><b>{pPct}%</b> matched this week</p> : <p className="hint">No practice yet this week.</p>}
        <div className="days">
          {days.map((d) => {
            const n = d.practice.correct + d.practice.wrong;
            return (
              <div key={d.date} className="day">
                <div className="col">
                  {n ? (
                    <>
                      <span className="wrong" style={{ height: `${(d.practice.wrong / maxP) * 100}%` }} />
                      <span className="correct" style={{ height: `${(d.practice.correct / maxP) * 100}%` }} />
                    </>
                  ) : (
                    <span className="none" />
                  )}
                </div>
                <small>{d.label}</small>
              </div>
            );
          })}
        </div>
        <small className="hint">Green = matched, red = not matched. Practice aid, not a clinical score.</small>
      </div>
    </div>
  );
}
