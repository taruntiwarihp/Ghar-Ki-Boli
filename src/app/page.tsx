'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Ask } from '@/components/Ask';
import { Boli } from '@/components/Boli';
import { Icon } from '@/components/Icon';
import { Listen } from '@/components/Listen';
import { Practice } from '@/components/Practice';
import { Setup } from '@/components/Setup';
import { Week } from '@/components/Week';
import { samplePractice, sampleSessions } from '@/lib/sample';
import { loadPractice, loadProfile, loadSessions, type PracticeAttempt, type Profile, type Session } from '@/lib/store';

type Tab = 'boli' | 'listen' | 'ask' | 'practice' | 'week' | 'settings';

const TABS: { id: Exclude<Tab, 'settings'>; icon: string; label: string }[] = [
  { id: 'boli', icon: 'face', label: 'Boli' },
  { id: 'listen', icon: 'mic', label: 'Listen' },
  { id: 'ask', icon: 'chat', label: 'Ask' },
  { id: 'practice', icon: 'practice', label: 'Practice' },
  { id: 'week', icon: 'chart', label: 'Week' },
];

export default function Home() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tab, setTab] = useState<Tab>('boli');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [practice, setPractice] = useState<PracticeAttempt[]>([]);
  const [isSample, setSample] = useState(false);

  const refresh = useCallback(() => {
    setSessions(loadSessions());
    setPractice(loadPractice());
  }, []);

  useEffect(() => {
    setProfile(loadProfile());
    refresh();
    setReady(true);
  }, [refresh]);

  useEffect(() => {
    if (tab !== 'settings') refresh();
  }, [tab, refresh]);

  const data = useMemo(() => {
    if (!profile) return { sessions, practice };
    return isSample ? { sessions: sampleSessions(), practice: samplePractice(profile.sound) } : { sessions, practice };
  }, [isSample, sessions, practice, profile]);

  if (!ready) return null;
  if (!profile) return <Setup initial={null} onDone={setProfile} />;

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          Ghar Ki <b>Boli</b>
        </div>
        <button className="iconbtn" onClick={() => setTab('settings')} aria-label="Settings">
          <Icon name="settings" />
        </button>
      </header>

      <main>
        {tab === 'boli' && <Boli profile={profile} onSaved={refresh} />}
        {tab === 'listen' && <Listen profile={profile} />}
        {tab === 'ask' && <Ask profile={profile} sessions={data.sessions} practice={data.practice} isSample={isSample} />}
        {tab === 'practice' && <Practice profile={profile} onSaved={refresh} />}
        {tab === 'week' && (
          <Week profile={profile} sessions={data.sessions} practice={data.practice} isSample={isSample} setSample={setSample} />
        )}
        {tab === 'settings' && (
          <Setup
            initial={profile}
            onDone={(p) => {
              setProfile(p);
              setTab('boli');
            }}
          />
        )}
      </main>

      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span className="pill">
              <Icon name={t.icon} />
            </span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
