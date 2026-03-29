'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMatchStore } from '@/lib/store';
import type { Sport, Format, PlayerIndex } from '@/lib/scoring/types';
import type { UIMode } from '@/lib/store';

const SPORT_OPTIONS: { value: Sport; label: string; emoji: string }[] = [
  { value: 'padel', label: 'Padel', emoji: '🏓' },
  { value: 'tennis', label: 'Tennis', emoji: '🎾' },
];

const FORMAT_OPTIONS: { value: Format; label: string; sub: string }[] = [
  { value: 'classic', label: 'Classic', sub: 'Sets & games' },
  { value: 'social21', label: 'Social 21', sub: '21-point format' },
];

const MODE_OPTIONS: { value: UIMode; label: string; sub: string }[] = [
  { value: 'player', label: 'Player', sub: 'Hold the phone' },
  { value: 'scorekeeper', label: 'Scorekeeper', sub: 'Sideline view' },
];

export default function HomePage() {
  const router = useRouter();
  const startMatch = useMatchStore((s) => s.startMatch);

  const [sport, setSport] = useState<Sport>('padel');
  const [format, setFormat] = useState<Format>('classic');
  const [uiMode, setUiMode] = useState<UIMode>('player');
  const [p1Name, setP1Name] = useState('');
  const [p2Name, setP2Name] = useState('');
  const [sets, setSets] = useState(3);
  const [gamesPerSet, setGamesPerSet] = useState(6);
  const [firstServer, setFirstServer] = useState<PlayerIndex>(0);

  function handleStart() {
    startMatch({ sport, format, sets, gamesPerSet, p1Name, p2Name, firstServer, uiMode });
    router.push('/match');
  }

  return (
    <div className="flex flex-col min-h-full bg-bg overflow-y-auto px-5 py-6">
      {/* Logo */}
      <div className="text-center mb-8">
        <h1
          className="text-[32px] font-bold tracking-tight text-text"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          MATCH<span className="text-accent">POINT</span>
        </h1>
        <p className="text-text-dim text-sm font-light mt-1">Padel & Tennis Score Tracker</p>
      </div>

      {/* Sport */}
      <Section label="Sport">
        <div className="flex gap-2">
          {SPORT_OPTIONS.map((o) => (
            <ToggleBtn
              key={o.value}
              active={sport === o.value}
              onClick={() => setSport(o.value)}
              color="accent"
            >
              {o.emoji} {o.label}
            </ToggleBtn>
          ))}
        </div>
      </Section>

      {/* Format */}
      <Section label="Format">
        <div className="flex gap-2">
          {FORMAT_OPTIONS.map((o) => (
            <ToggleBtn
              key={o.value}
              active={format === o.value}
              onClick={() => setFormat(o.value)}
              color={o.value === 'social21' ? 'social' : 'accent'}
              sub={o.sub}
            >
              {o.label}
            </ToggleBtn>
          ))}
        </div>
      </Section>

      {/* Mode */}
      <Section label="Mode">
        <div className="flex gap-2">
          {MODE_OPTIONS.map((o) => (
            <ToggleBtn
              key={o.value}
              active={uiMode === o.value}
              onClick={() => setUiMode(o.value)}
              color="accent"
              sub={o.sub}
            >
              {o.label}
            </ToggleBtn>
          ))}
        </div>
      </Section>

      {/* Player names */}
      <Section label="Players">
        <div className="flex gap-2">
          <PlayerInput
            value={p1Name}
            onChange={setP1Name}
            placeholder="Player 1"
            color="#3b82f6"
            serving={firstServer === 0}
            onServingClick={() => setFirstServer(0)}
          />
          <PlayerInput
            value={p2Name}
            onChange={setP2Name}
            placeholder="Player 2"
            color="#f97316"
            serving={firstServer === 1}
            onServingClick={() => setFirstServer(1)}
          />
        </div>
        <p className="text-text-muted text-xs mt-2 text-center">
          Tap the dot to set first server
        </p>
      </Section>

      {/* Classic config */}
      {format === 'classic' && (
        <Section label="Match Format">
          <Counter label="Sets" value={sets} min={1} max={5} step={2} onChange={setSets} />
          <div className="mt-2">
            <Counter
              label="Games per set"
              value={gamesPerSet}
              min={4}
              max={8}
              onChange={setGamesPerSet}
            />
          </div>
        </Section>
      )}

      <div className="flex-1" />

      {/* Start */}
      <button
        onClick={handleStart}
        className="w-full py-4 rounded-[14px] text-lg font-semibold tracking-wide text-bg transition-transform active:scale-[0.97] mt-6"
        style={{
          fontFamily: 'var(--font-display)',
          background: 'linear-gradient(135deg, #00e87b, #00c066)',
          letterSpacing: '0.06em',
        }}
      >
        START MATCH
      </button>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <span
        className="block text-[11px] font-medium uppercase tracking-[0.12em] text-text-dim mb-2"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

function ToggleBtn({
  active,
  onClick,
  color,
  children,
  sub,
}: {
  active: boolean;
  onClick: () => void;
  color: 'accent' | 'social';
  children: React.ReactNode;
  sub?: string;
}) {
  const borderColor = color === 'social' ? '#c084fc' : '#00e87b';
  const bgColor = color === 'social' ? 'rgba(192,132,252,0.15)' : 'rgba(0,232,123,0.15)';
  const textColor = color === 'social' ? '#c084fc' : '#00e87b';

  return (
    <button
      onClick={onClick}
      className="flex-1 py-3 px-3 rounded-xl text-sm font-medium transition-all text-center"
      style={{
        fontFamily: 'var(--font-display)',
        border: `1.5px solid ${active ? borderColor : '#1e2d44'}`,
        background: active ? bgColor : '#111827',
        color: active ? textColor : '#7a8ba8',
      }}
    >
      <div>{children}</div>
      {sub && <div className="text-[11px] font-light opacity-80 mt-0.5">{sub}</div>}
    </button>
  );
}

function PlayerInput({
  value,
  onChange,
  placeholder,
  color,
  serving,
  onServingClick,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  color: string;
  serving: boolean;
  onServingClick: () => void;
}) {
  return (
    <div className="flex-1 flex items-center gap-2 bg-surface rounded-xl border border-border px-3 py-2.5">
      <button
        onClick={onServingClick}
        className="w-3 h-3 rounded-full shrink-0 transition-all"
        style={{
          background: serving ? color : '#1e2d44',
          boxShadow: serving ? `0 0 6px ${color}` : 'none',
        }}
        aria-label="Set as first server"
      />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={20}
        className="flex-1 bg-transparent text-text text-sm outline-none placeholder:text-text-muted min-w-0"
        style={{ fontFamily: 'var(--font-body)' }}
      />
    </div>
  );
}

function Counter({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-3 bg-surface rounded-xl border border-border px-3.5 py-2.5">
      <span className="flex-1 text-sm text-text-dim" style={{ fontFamily: 'var(--font-body)' }}>
        {label}
      </span>
      <button
        onClick={() => onChange(Math.max(min, value - step))}
        disabled={value <= min}
        className="w-9 h-9 rounded-lg border border-border bg-surface-alt text-text text-lg flex items-center justify-center transition-opacity disabled:opacity-30"
        style={{ fontFamily: 'var(--font-display)' }}
        aria-label={`Decrease ${label}`}
      >
        −
      </button>
      <span
        className="w-8 text-center text-xl font-semibold text-accent"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {value}
      </span>
      <button
        onClick={() => onChange(Math.min(max, value + step))}
        disabled={value >= max}
        className="w-9 h-9 rounded-lg border border-border bg-surface-alt text-text text-lg flex items-center justify-center transition-opacity disabled:opacity-30"
        style={{ fontFamily: 'var(--font-display)' }}
        aria-label={`Increase ${label}`}
      >
        +
      </button>
    </div>
  );
}
