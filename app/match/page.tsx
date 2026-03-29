'use client';

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useMatchStore } from '@/lib/store';
import { getPointDisplay, getAnnouncement, isDeuce, isAdvantage, isSocialMatchPoint, socialProgress } from '@/lib/scoring/engine';
import { useAnnouncer } from '@/hooks/useAnnouncer';
import type { PlayerIndex } from '@/lib/scoring/types';

export default function MatchPage() {
  const router = useRouter();
  const { match, prevSnapshot, uiMode, muted, score, undo, toggleMute, resetMatch } =
    useMatchStore();
  const { speak, warmUp, cancel } = useAnnouncer(muted);

  // Redirect if no match is loaded
  useEffect(() => {
    if (!match) router.replace('/');
  }, [match, router]);

  // Cancel speech on unmount
  useEffect(() => () => cancel(), [cancel]);

  // Announce after each point
  useEffect(() => {
    if (!match || !prevSnapshot) return;
    const text = getAnnouncement(match, prevSnapshot);
    if (text) speak(text);
  }, [match, prevSnapshot, speak]);

  const handleScore = useCallback(
    (pi: PlayerIndex) => {
      if (!match || match.matchOver) return;
      warmUp();
      score(pi);
    },
    [match, score, warmUp],
  );

  const handleBack = useCallback(() => {
    cancel();
    resetMatch();
    router.push('/');
  }, [cancel, resetMatch, router]);

  if (!match) return null;

  return (
    <div className="flex flex-col h-full bg-bg select-none" style={{ userSelect: 'none' }}>
      {/* Top bar */}
      <TopBar
        muted={muted}
        canUndo={match.history.length > 0 && !match.matchOver}
        onBack={handleBack}
        onUndo={undo}
        onToggleMute={toggleMute}
        sport={match.sport}
      />

      {/* Main scoring area */}
      {uiMode === 'player' ? (
        <PlayerMode match={match} onScore={handleScore} />
      ) : (
        <ScorekeeperMode match={match} onScore={handleScore} />
      )}

      {/* Match over overlay */}
      {match.matchOver && (
        <MatchOverBanner
          winner={match.winner === 0 ? match.p1Name : match.p2Name}
          sets={match.sets}
          onBack={handleBack}
        />
      )}
    </div>
  );
}

// ─── Top Bar ─────────────────────────────────────────────────────────────────

function TopBar({
  muted,
  canUndo,
  onBack,
  onUndo,
  onToggleMute,
  sport,
}: {
  muted: boolean;
  canUndo: boolean;
  onBack: () => void;
  onUndo: () => void;
  onToggleMute: () => void;
  sport: string;
}) {
  return (
    <div className="flex items-center justify-between px-4 pt-3 pb-2 shrink-0">
      <button
        onClick={onBack}
        className="w-10 h-10 flex items-center justify-center rounded-xl border border-border bg-surface text-text-dim text-lg"
        aria-label="Back"
      >
        ←
      </button>

      <div
        className="text-sm font-medium text-text-dim uppercase tracking-widest"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {sport === 'padel' ? '🏓' : '🎾'} {sport}
      </div>

      <div className="flex gap-2">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="w-10 h-10 flex items-center justify-center rounded-xl border border-border bg-surface text-text-dim text-sm transition-opacity disabled:opacity-30"
          aria-label="Undo last point"
        >
          ↩
        </button>
        <button
          onClick={onToggleMute}
          className="w-10 h-10 flex items-center justify-center rounded-xl border border-border bg-surface text-base"
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>
    </div>
  );
}

// ─── Player Mode ─────────────────────────────────────────────────────────────

function PlayerMode({
  match,
  onScore,
}: {
  match: ReturnType<typeof useMatchStore.getState>['match'] & object;
  onScore: (pi: PlayerIndex) => void;
}) {
  const p1Score = getPointDisplay(match, 0);
  const p2Score = getPointDisplay(match, 1);
  const scoreState = getScoreState(match);

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Player 1 zone */}
      <button
        onClick={() => onScore(0)}
        className="flex-1 flex flex-col items-center justify-center gap-4 active:brightness-110 transition-all relative"
        style={{
          background: `linear-gradient(180deg, rgba(59,130,246,0.08) 0%, transparent 100%)`,
          borderRight: '1px solid #1e2d44',
        }}
        aria-label={`Score point for ${match.p1Name}`}
      >
        <ServingDot serving={match.serving === 0} color="#3b82f6" />

        <ScoreNumber
          score={p1Score}
          state={scoreState}
          playerColor="#3b82f6"
          isServer={match.serving === 0}
        />

        <PlayerLabel name={match.p1Name || 'Player 1'} color="#3b82f6" />

        <GamesRow match={match} pi={0} />

        <TapHint />
      </button>

      {/* Player 2 zone */}
      <button
        onClick={() => onScore(1)}
        className="flex-1 flex flex-col items-center justify-center gap-4 active:brightness-110 transition-all relative"
        style={{
          background: `linear-gradient(180deg, rgba(249,115,22,0.08) 0%, transparent 100%)`,
        }}
        aria-label={`Score point for ${match.p2Name}`}
      >
        <ServingDot serving={match.serving === 1} color="#f97316" />

        <ScoreNumber
          score={p2Score}
          state={scoreState}
          playerColor="#f97316"
          isServer={match.serving === 1}
        />

        <PlayerLabel name={match.p2Name || 'Player 2'} color="#f97316" />

        <GamesRow match={match} pi={1} />

        <TapHint />
      </button>

      {/* Social 21 progress bar */}
      {match.format === 'social21' && (
        <Social21Bar progress={socialProgress(match)} matchPoint={isSocialMatchPoint(match)} />
      )}
    </div>
  );
}

// ─── Scorekeeper Mode ────────────────────────────────────────────────────────

function ScorekeeperMode({
  match,
  onScore,
}: {
  match: ReturnType<typeof useMatchStore.getState>['match'] & object;
  onScore: (pi: PlayerIndex) => void;
}) {
  const p1Score = getPointDisplay(match, 0);
  const p2Score = getPointDisplay(match, 1);
  const scoreState = getScoreState(match);
  const p1Color = '#3b82f6';
  const p2Color = '#f97316';

  return (
    <div className="flex flex-col flex-1 px-4 pb-4 gap-4">
      {/* Scoreboard */}
      <div className="bg-surface rounded-2xl border border-border overflow-hidden">
        {/* Header row */}
        <div className="flex border-b border-border">
          <div className="flex-[2] px-3 py-2" />
          {match.games.map((_, i) => (
            <div
              key={i}
              className="flex-1 text-center py-2 text-[11px] font-medium text-text-muted uppercase tracking-wider"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              S{i + 1}
            </div>
          ))}
          <div
            className="flex-1 text-center py-2 text-[11px] font-medium text-text-muted uppercase tracking-wider"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Pts
          </div>
        </div>

        {/* Player rows */}
        {([0, 1] as PlayerIndex[]).map((pi) => {
          const name = pi === 0 ? match.p1Name || 'Player 1' : match.p2Name || 'Player 2';
          const color = pi === 0 ? p1Color : p2Color;
          const isServing = match.serving === pi;
          return (
            <div
              key={pi}
              className={`flex items-center ${pi === 0 ? 'border-b border-border' : ''}`}
            >
              {/* Name + serving dot */}
              <div className="flex-[2] flex items-center gap-2 px-3 py-3">
                <div
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    background: isServing ? color : 'transparent',
                    border: `1.5px solid ${isServing ? color : '#1e2d44'}`,
                    boxShadow: isServing ? `0 0 5px ${color}` : 'none',
                  }}
                />
                <span
                  className="text-sm font-medium truncate"
                  style={{
                    fontFamily: 'var(--font-display)',
                    color: isServing ? color : '#e8edf5',
                  }}
                >
                  {name}
                </span>
              </div>

              {/* Games per set */}
              {match.games.map((setGames, si) => {
                const isCurrentSet = si === match.currentSet;
                const won = match.sets[pi] > 0 && si < match.currentSet;
                return (
                  <div
                    key={si}
                    className="flex-1 text-center py-3"
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: isCurrentSet ? 18 : 15,
                      fontWeight: isCurrentSet ? 600 : 400,
                      color: won
                        ? color
                        : isCurrentSet
                          ? '#e8edf5'
                          : '#4a5a74',
                    }}
                  >
                    {match.tiebreak && isCurrentSet
                      ? pi === 0
                        ? `${setGames[0]}*`
                        : setGames[1]
                      : setGames[pi]}
                  </div>
                );
              })}

              {/* Current point score */}
              <PointScoreCell
                score={pi === 0 ? p1Score : p2Score}
                state={scoreState}
                color={color}
              />
            </div>
          );
        })}
      </div>

      {/* Set scores summary */}
      <div className="flex justify-center gap-6">
        <SetScore sets={match.sets[0]} color={p1Color} name={match.p1Name || 'P1'} />
        <div className="text-text-muted text-sm flex items-center">sets</div>
        <SetScore sets={match.sets[1]} color={p2Color} name={match.p2Name || 'P2'} />
      </div>

      {/* Social 21 progress bar */}
      {match.format === 'social21' && (
        <div className="px-1">
          <div className="flex justify-between text-xs text-text-muted mb-1.5">
            <span style={{ fontFamily: 'var(--font-display)' }}>
              {match.socialScore[0] + match.socialScore[1]} / {match.socialTarget} points
            </span>
            {isSocialMatchPoint(match) && (
              <span className="text-warning font-medium" style={{ fontFamily: 'var(--font-display)' }}>
                LAST POINT
              </span>
            )}
          </div>
          <div className="h-2 bg-surface-alt rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${socialProgress(match) * 100}%`,
                background: isSocialMatchPoint(match)
                  ? 'linear-gradient(90deg, #c084fc, #a855f7)'
                  : 'linear-gradient(90deg, #c084fc80, #c084fc)',
              }}
            />
          </div>
        </div>
      )}

      <div className="flex-1" />

      {/* Score buttons */}
      <div className="flex gap-3">
        {([0, 1] as PlayerIndex[]).map((pi) => {
          const name = pi === 0 ? match.p1Name || 'Player 1' : match.p2Name || 'Player 2';
          const color = pi === 0 ? p1Color : p2Color;
          const glow = pi === 0 ? 'rgba(59,130,246,0.2)' : 'rgba(249,115,22,0.2)';
          return (
            <button
              key={pi}
              onClick={() => onScore(pi)}
              disabled={match.matchOver}
              className="flex-1 py-5 rounded-2xl text-lg font-semibold transition-transform active:scale-[0.97] disabled:opacity-40"
              style={{
                fontFamily: 'var(--font-display)',
                border: `1.5px solid ${color}`,
                background: glow,
                color,
                letterSpacing: '0.04em',
              }}
              aria-label={`Point for ${name}`}
            >
              + {name.split(' ')[0]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

type ScoreState = 'deuce' | 'advantage' | 'star' | 'matchpoint' | 'normal';

function getScoreState(match: NonNullable<ReturnType<typeof useMatchStore.getState>['match']>): ScoreState {
  if (match.format === 'social21') {
    return isSocialMatchPoint(match) ? 'matchpoint' : 'normal';
  }
  if (match.isStarPoint && match.points[0] >= 3 && match.points[1] >= 3) return 'star';
  if (isDeuce(match)) return 'deuce';
  if (isAdvantage(match)) return 'advantage';
  return 'normal';
}

function ServingDot({ serving, color }: { serving: boolean; color: string }) {
  return (
    <div
      className="w-3 h-3 rounded-full transition-all"
      style={{
        background: serving ? color : 'transparent',
        border: `1.5px solid ${serving ? color : '#1e2d44'}`,
        boxShadow: serving ? `0 0 8px ${color}` : 'none',
      }}
    />
  );
}

function ScoreNumber({
  score,
  state,
  playerColor,
  isServer,
}: {
  score: string;
  state: ScoreState;
  playerColor: string;
  isServer: boolean;
}) {
  const color =
    state === 'star'
      ? '#ffd700'
      : state === 'deuce'
        ? '#ff6b4a'
        : state === 'advantage' && isServer
          ? '#00e87b'
          : state === 'advantage'
            ? '#ff6b4a'
            : state === 'matchpoint'
              ? '#c084fc'
              : playerColor;

  return (
    <div
      className="font-bold leading-none"
      style={{
        fontFamily: 'var(--font-display)',
        fontSize: score.length > 2 ? 56 : 72,
        color,
        textShadow: state !== 'normal' ? `0 0 20px ${color}60` : undefined,
      }}
    >
      {score}
    </div>
  );
}

function PlayerLabel({ name, color }: { name: string; color: string }) {
  return (
    <div
      className="text-sm font-medium uppercase tracking-wider truncate max-w-[80%] text-center"
      style={{ fontFamily: 'var(--font-display)', color }}
    >
      {name}
    </div>
  );
}

function GamesRow({
  match,
  pi,
}: {
  match: NonNullable<ReturnType<typeof useMatchStore.getState>['match']>;
  pi: PlayerIndex;
}) {
  if (match.format === 'social21') return null;
  return (
    <div className="flex gap-1.5 items-center">
      {match.games.map((setGames, si) => {
        const isCurrent = si === match.currentSet;
        return (
          <span
            key={si}
            className="text-base font-semibold"
            style={{
              fontFamily: 'var(--font-display)',
              color: isCurrent ? '#e8edf5' : '#4a5a74',
            }}
          >
            {setGames[pi]}
          </span>
        );
      })}
    </div>
  );
}

function TapHint() {
  return (
    <div
      className="absolute bottom-5 text-xs text-text-muted uppercase tracking-widest"
      style={{ fontFamily: 'var(--font-display)' }}
    >
      tap to score
    </div>
  );
}

function PointScoreCell({
  score,
  state,
  color,
}: {
  score: string;
  state: ScoreState;
  color: string;
}) {
  const textColor =
    state === 'star'
      ? '#ffd700'
      : state === 'deuce' || state === 'advantage'
        ? '#ff6b4a'
        : state === 'matchpoint'
          ? '#c084fc'
          : color;

  return (
    <div
      className="flex-1 text-center py-3 text-xl font-semibold"
      style={{ fontFamily: 'var(--font-display)', color: textColor }}
    >
      {score}
    </div>
  );
}

function SetScore({ sets, color, name }: { sets: number; color: string; name: string }) {
  return (
    <div className="flex flex-col items-center">
      <div
        className="text-3xl font-bold"
        style={{ fontFamily: 'var(--font-display)', color }}
      >
        {sets}
      </div>
      <div className="text-xs text-text-muted uppercase tracking-wider mt-0.5"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {name}
      </div>
    </div>
  );
}

function Social21Bar({ progress, matchPoint }: { progress: number; matchPoint: boolean }) {
  return (
    <div
      className="absolute bottom-0 left-0 right-0 h-1"
      style={{
        background: '#1a2235',
      }}
    >
      <div
        className="h-full transition-all duration-300"
        style={{
          width: `${progress * 100}%`,
          background: matchPoint
            ? 'linear-gradient(90deg, #c084fc, #a855f7)'
            : '#c084fc60',
        }}
      />
    </div>
  );
}

function MatchOverBanner({
  winner,
  sets,
  onBack,
}: {
  winner: string;
  sets: [number, number];
  onBack: () => void;
}) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-6"
      style={{ background: 'rgba(10,14,23,0.92)' }}
    >
      <div
        className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Match Over
      </div>
      <div
        className="text-4xl font-bold text-accent text-center leading-tight"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {winner}
      </div>
      <div
        className="text-xl text-text-dim"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {sets[0]} – {sets[1]}
      </div>
      <button
        onClick={onBack}
        className="mt-4 px-8 py-3.5 rounded-xl text-bg font-semibold text-base transition-transform active:scale-[0.97]"
        style={{
          fontFamily: 'var(--font-display)',
          background: 'linear-gradient(135deg, #00e87b, #00c066)',
          letterSpacing: '0.06em',
        }}
      >
        NEW MATCH
      </button>
    </div>
  );
}
