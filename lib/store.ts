'use client';

import { create } from 'zustand';
import type { MatchState, MatchSnapshot, PlayerIndex } from '@/lib/scoring/types';
import { createMatch, scorePoint, undoPoint, snapshotOf } from '@/lib/scoring/engine';
import type { Sport, Format } from '@/lib/scoring/types';

export type UIMode = 'player' | 'scorekeeper';

interface MatchConfig {
  sport: Sport;
  format: Format;
  sets: number;
  gamesPerSet: number;
  p1Name: string;
  p2Name: string;
  firstServer: PlayerIndex;
  uiMode: UIMode;
}

interface MatchStore {
  match: MatchState | null;
  prevSnapshot: MatchSnapshot | null;
  uiMode: UIMode;
  muted: boolean;

  startMatch: (config: MatchConfig) => void;
  score: (playerIdx: PlayerIndex) => void;
  undo: () => void;
  toggleMute: () => void;
  resetMatch: () => void;
}

export const useMatchStore = create<MatchStore>((set, get) => ({
  match: null,
  prevSnapshot: null,
  uiMode: 'player',
  muted: false,

  startMatch(config) {
    const match = createMatch(
      config.sport,
      config.format,
      config.sets,
      config.gamesPerSet,
      config.p1Name,
      config.p2Name,
      config.firstServer,
    );
    set({ match, prevSnapshot: null, uiMode: config.uiMode });
  },

  score(playerIdx) {
    const { match } = get();
    if (!match || match.matchOver) return;
    const prev = snapshotOf(match);
    const next = scorePoint(match, playerIdx);
    set({ match: next, prevSnapshot: prev });
  },

  undo() {
    const { match } = get();
    if (!match) return;
    const prev = snapshotOf(match);
    const next = undoPoint(match);
    set({ match: next, prevSnapshot: prev });
  },

  toggleMute() {
    set((s) => ({ muted: !s.muted }));
  },

  resetMatch() {
    set({ match: null, prevSnapshot: null });
  },
}));
