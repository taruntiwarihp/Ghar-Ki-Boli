'use client';

import { useState } from 'react';
import { HOME_LANGS } from '@/lib/langs';
import { SOUNDS } from '@/lib/practice';
import { clearHistory, resetAll, saveProfile, type Profile } from '@/lib/store';

export function Setup({ initial, onDone }: { initial: Profile | null; onDone: (p: Profile) => void }) {
  const [p, setP] = useState<Profile>(
    initial ?? { homeLanguage: 'tamil', childName: '', goalPct: 30, sound: 'r' },
  );
  const [msg, setMsg] = useState('');

  return (
    <div className="screen">
      <h1>{initial ? 'Settings' : 'Welcome to Ghar Ki Boli'}</h1>
      {!initial && (
        <p className="lead">Keep your family language alive at home.</p>
      )}

      <label className="field">
        <span>Child&apos;s name (optional)</span>
        <input value={p.childName} placeholder="e.g. Aarav" onChange={(e) => setP({ ...p, childName: e.target.value })} />
      </label>

      <div className="field">
        <span>Home language</span>
        <div className="chips">
          {HOME_LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={p.homeLanguage === l.id ? 'chip on' : 'chip'}
              onClick={() => setP({ ...p, homeLanguage: l.id })}
            >
              {l.native} <small>{l.name}</small>
            </button>
          ))}
        </div>
        <small className="hint">Tested first with Tamil + English.</small>
      </div>

      <label className="field">
        <span>Goal: home language in recorded samples — <b>{p.goalPct}%</b></span>
        <input type="range" min={10} max={70} step={5} value={p.goalPct} onChange={(e) => setP({ ...p, goalPct: Number(e.target.value) })} />
      </label>

      <div className="field">
        <span>Practice sound (from your speech therapist, if any)</span>
        <div className="chips">
          {SOUNDS.map((s) => (
            <button key={s.id} type="button" className={p.sound === s.id ? 'chip on' : 'chip'} onClick={() => setP({ ...p, sound: s.id })}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="notice">
        <b>Privacy</b>
        <ul>
          <li>Recording starts only when you tap Start, and you can stop or cancel any time.</li>
          <li>Short clips are sent to Sarvam AI to turn speech into text. Sarvam may keep data according to its own settings.</li>
          <li>This phone keeps only totals (minutes per language, practice scores). No audio, no transcripts.</li>
          <li>Numbers are estimates and can be wrong. This is not a medical or speech test.</li>
        </ul>
      </div>

      <button
        className="primary big full"
        onClick={() => {
          saveProfile(p);
          onDone(p);
        }}
      >
        {initial ? 'Save' : 'I agree — start'}
      </button>

      {initial && (
        <div className="danger">
          <button
            onClick={() => {
              if (confirm('Delete all recorded totals and practice scores on this phone?')) {
                clearHistory();
                setMsg('History deleted.');
              }
            }}
          >
            Delete history
          </button>
          <button
            onClick={() => {
              if (confirm('Reset the app completely?')) {
                resetAll();
                location.reload();
              }
            }}
          >
            Reset app
          </button>
          {msg && <p className="hint">{msg}</p>}
        </div>
      )}
    </div>
  );
}
